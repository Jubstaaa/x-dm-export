import { strToU8, Zip, ZipDeflate, ZipPassThrough } from 'fflate'
import { fileTypeFromBuffer } from 'file-type'
import pWaitFor from 'p-wait-for'
import slugify from 'slugify'

import type {
    ChatArchive,
    ChatDatabase,
    ChatDatabaseFile,
    ChatMediaRef,
    ChatSummary,
    ExportOptions,
    ExportProgressHandler,
} from './chat.types'

import { openChatDatabase } from './chat-database'
import { renderChatHtml, renderChatJson, renderChatText } from './chat-render'
import { findChatDatabaseFile, listChatMediaFiles } from './chat-storage'

const UNKNOWN_FILE_TYPE = { ext: 'bin', mime: 'application/octet-stream' }

const toSlug = (value: string) =>
    slugify(value, { lower: true, strict: true }).slice(0, 40) || 'chat'

const X_SAVE_EVENT = 'xchat_database_backup_event'
const SAVE_WAIT_TIMEOUT_MS = 10_000
const SAVE_POLL_INTERVAL_MS = 500

const STALE_BACKUP_MESSAGE =
    "This chat is not in X's local backup yet. Open the chat, scroll up through it, wait a few seconds and try again."

const today = () => new Date().toLocaleDateString('sv-SE')

export async function buildArchive(
    db: ChatDatabase,
    chatIds: string[],
    includeMedia: boolean,
    onProgress?: ExportProgressHandler
): Promise<ChatArchive> {
    const chats = db.listChats().filter(chat => chatIds.includes(chat.id))
    if (!chats.length) throw new Error(STALE_BACKUP_MESSAGE)

    const isSingle = chats.length === 1
    const archive = await zipToBlob(async zip => {
        for (const [index, chat] of chats.entries()) {
            onProgress?.({ current: index + 1, total: chats.length })
            const folder = isSingle
                ? ''
                : `${toSlug(chat.name)}-${chat.id.replaceAll(/\D/g, '').slice(-6)}/`
            await addChatFiles({ chat, db, folder, includeMedia, zip })
        }
    })

    const name = isSingle
        ? `x-chat-${toSlug(chats[0]?.name ?? '')}-${today()}.zip`
        : `x-chats-${today()}.zip`
    return { archive, name }
}

export async function exportChats(
    chatIds: string[],
    includeMedia: boolean,
    { onProgress, requiredMessageIds = [] }: ExportOptions = {}
): Promise<string> {
    const db = await loadSavedChatDatabase(requiredMessageIds)
    let result: ChatArchive
    try {
        result = await buildArchive(db, chatIds, includeMedia, onProgress)
    } finally {
        db.close()
    }

    const url = URL.createObjectURL(result.archive)
    const link = Object.assign(document.createElement('a'), {
        download: result.name,
        href: url,
    })
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => {
        URL.revokeObjectURL(url)
    }, 60_000)
    return result.name
}

export async function loadChatDatabase(): Promise<ChatDatabase> {
    return openChatDatabaseFile(await findChatDatabaseFile())
}

async function addChatFiles({
    chat,
    db,
    folder,
    includeMedia,
    zip,
}: {
    chat: ChatSummary
    db: ChatDatabase
    folder: string
    includeMedia: boolean
    zip: Zip
}): Promise<void> {
    const media = new Map<string, ChatMediaRef>()
    if (includeMedia) {
        for (const { file, messageId } of await listChatMediaFiles(
            db.owner.id,
            chat.id
        )) {
            const bytes = new Uint8Array(await file.arrayBuffer())
            const { ext, mime } =
                (await fileTypeFromBuffer(bytes)) ?? UNKNOWN_FILE_TYPE
            const path = `media/${messageId}.${ext}`
            // Photos and videos are already compressed: store them as they are.
            addZipEntry(zip, new ZipPassThrough(`${folder}${path}`), bytes)
            media.set(messageId, { mime, path })
        }
    }

    const messages = db.getMessages(chat.id)
    const addText = (path: string, text: string) => {
        addZipEntry(zip, new ZipDeflate(`${folder}${path}`), strToU8(text))
    }
    addText('chat.html', renderChatHtml(chat, messages, media))
    addText('chat.json', renderChatJson(chat, messages, media))
    addText('_chat.txt', renderChatText(messages, media))
}

function addZipEntry(
    zip: Zip,
    entry: ZipDeflate | ZipPassThrough,
    bytes: Uint8Array
): void {
    zip.add(entry)
    entry.push(bytes, true)
}

async function loadSavedChatDatabase(
    messageIds: string[]
): Promise<ChatDatabase> {
    const requestedAt = Date.now()
    let checkedModifiedAt: number | undefined
    window.dispatchEvent(new CustomEvent(X_SAVE_EVENT))
    return pWaitFor(
        async () => {
            const latest = await findChatDatabaseFile()
            const modifiedAt = latest.file.lastModified
            const isNewer = modifiedAt >= requestedAt
            const isTimedOut = Date.now() - requestedAt >= SAVE_WAIT_TIMEOUT_MS
            // Opening the database copies the whole file, so only do it when the answer can change.
            const canHaveMessages =
                messageIds.length > 0 && modifiedAt !== checkedModifiedAt
            if (!isNewer && !isTimedOut && !canHaveMessages) return false
            checkedModifiedAt = modifiedAt

            const db = await openChatDatabaseFile(latest)
            if (
                isNewer ||
                (messageIds.length > 0 && db.hasMessages(messageIds))
            )
                return pWaitFor.resolveWith(db)
            if (isTimedOut) {
                if (messageIds.length > 0) {
                    db.close()
                    throw new Error(STALE_BACKUP_MESSAGE)
                }
                return pWaitFor.resolveWith(db)
            }
            db.close()
            return false
        },
        { interval: SAVE_POLL_INTERVAL_MS }
    )
}

async function openChatDatabaseFile({
    file,
    ownerId,
}: ChatDatabaseFile): Promise<ChatDatabase> {
    return openChatDatabase(new Uint8Array(await file.arrayBuffer()), ownerId)
}

/**
 * Builds the zip with fflate's streaming Zip, so each file is written as soon as it is read
 * instead of holding every input and one contiguous output buffer at once. The chunks go into
 * a Blob, which the browser can keep out of the page's heap.
 */
async function zipToBlob(addFiles: (zip: Zip) => Promise<void>): Promise<Blob> {
    const zip = new Zip()
    const parts: Blob[] = []
    const archive = new Promise<Blob>((resolve, reject) => {
        zip.ondata = (error, chunk, final) => {
            if (error) {
                reject(error)
                return
            }
            parts.push(new Blob([chunk]))
            if (final) resolve(new Blob(parts, { type: 'application/zip' }))
        }
    })
    await addFiles(zip)
    zip.end()
    return archive
}
