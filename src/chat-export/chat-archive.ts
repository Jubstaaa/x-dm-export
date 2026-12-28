import { downloadZip } from 'client-zip'
import { fileTypeFromBlob } from 'file-type'
import pWaitFor from 'p-wait-for'
import slugify from 'slugify'

import type {
    ChatArchive,
    ChatDatabase,
    ChatDatabaseFile,
    ChatMediaByMessage,
    ChatSummary,
    ExportOptions,
    ExportProgressHandler,
    ExportResult,
} from './chat.types'

import { openChatDatabase } from './chat-database'
import { renderChatHtml, renderChatJson, renderChatText } from './chat-render'
import { findChatDatabaseFile, listChatMediaFiles } from './chat-storage'

interface ZipEntry {
    compress?: boolean
    input: File | string
    name: string
}

const UNKNOWN_FILE_TYPE = { ext: 'bin', mime: 'application/octet-stream' }

const toSlug = (value: string) =>
    slugify(value, { lower: true, strict: true }).slice(0, 40) || 'chat'

const X_SAVE_EVENT = 'xchat_database_backup_event'
const SAVE_WAIT_TIMEOUT_MS = 10_000
const SAVE_POLL_INTERVAL_MS = 500

const STALE_BACKUP_MESSAGE =
    "X hasn't saved this chat on this device yet. Keep the chat open for a few seconds and try again."

const today = () => new Date().toLocaleDateString('sv-SE')

export async function buildArchive(
    db: ChatDatabase,
    chatIds: string[],
    includeMedia: boolean,
    onProgress?: ExportProgressHandler
): Promise<ChatArchive> {
    const chats = db.listChats().filter(chat => chatIds.includes(chat.id))

    if (!chats.length) {
        throw new Error(STALE_BACKUP_MESSAGE)
    }

    const isSingle = chats.length === 1

    async function* entries(): AsyncGenerator<ZipEntry> {
        for (const [index, chat] of chats.entries()) {
            onProgress?.({ current: index + 1, total: chats.length })
            const folder = isSingle
                ? ''
                : `${toSlug(chat.name)}-${chat.id.replaceAll(/\D/g, '').slice(-6)}/`

            yield* chatEntries({ chat, db, folder, includeMedia })
        }
    }

    const archive = await downloadZip(entries()).blob()

    const name = isSingle
        ? `x-chat-${toSlug(chats[0]?.name ?? '')}-${today()}.zip`
        : `x-chats-${today()}.zip`

    return { archive, name }
}

export async function exportChats(
    chatIds: string[],
    includeMedia: boolean,
    { onProgress, requiredMessageIds = [] }: ExportOptions = {}
): Promise<ExportResult> {
    const db = await loadSavedChatDatabase(requiredMessageIds)
    const missingMessages = db.countMissingMessages(requiredMessageIds)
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

    return { fileName: result.name, missingMessages }
}

export async function loadChatDatabase(): Promise<ChatDatabase> {
    return openChatDatabaseFile(await findChatDatabaseFile())
}

async function* chatEntries({
    chat,
    db,
    folder,
    includeMedia,
}: {
    chat: ChatSummary
    db: ChatDatabase
    folder: string
    includeMedia: boolean
}): AsyncGenerator<ZipEntry> {
    const media: ChatMediaByMessage = new Map()

    if (includeMedia) {
        for (const { file, messageId } of await listChatMediaFiles(
            db.owner.id,
            chat.id
        )) {
            const { ext, mime } =
                (await fileTypeFromBlob(file)) ?? UNKNOWN_FILE_TYPE
            const attachments = media.get(messageId) ?? []
            const suffix = attachments.length
                ? `-${attachments.length + 1}`
                : ''
            const path = `media/${messageId}${suffix}.${ext}`

            yield { input: file, name: `${folder}${path}` }
            media.set(messageId, [...attachments, { mime, path }])
        }
    }

    const messages = db.getMessages(chat.id)
    const text = (path: string, input: string): ZipEntry => ({
        compress: true,
        input,
        name: `${folder}${path}`,
    })

    yield text('chat.html', renderChatHtml(chat, messages, media))
    yield text('chat.json', renderChatJson(chat, messages, media))
    yield text('_chat.txt', renderChatText(messages, media))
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
            const canHaveMessages =
                messageIds.length > 0 && modifiedAt !== checkedModifiedAt

            if (!isNewer && !isTimedOut && !canHaveMessages) {
                return false
            }

            checkedModifiedAt = modifiedAt

            const db = await openChatDatabaseFile(latest)
            const hasVisibleMessages =
                messageIds.length > 0 &&
                db.countMissingMessages(messageIds) === 0

            if (isNewer || hasVisibleMessages || isTimedOut) {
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
