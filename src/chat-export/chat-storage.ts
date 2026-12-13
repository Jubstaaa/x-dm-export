import type { ChatDatabaseFile, ChatMediaFile } from './chat.types'

const CHAT_DATABASE_FILE = /^chat_(\d+)\.db$/
const MISSING_DATABASE_MESSAGE =
    "X hasn't saved chats for the signed-in account on this device yet. Open a chat on x.com and try again."

const singleOwner = (ownerIds: string[]) =>
    ownerIds.length === 1 ? ownerIds[0] : undefined

export async function findChatDatabaseFile(): Promise<ChatDatabaseFile> {
    const backups = await getDirectory(['backups'])
    const ownerIds: string[] = []

    for await (const [name, handle] of backups.entries()) {
        const ownerId = CHAT_DATABASE_FILE.exec(name)?.[1]

        if (handle.kind === 'file' && ownerId) {
            ownerIds.push(ownerId)
        }
    }

    const ownerId = getSignedInUserId() ?? singleOwner(ownerIds)

    if (!ownerId || !ownerIds.includes(ownerId)) {
        throw new Error(MISSING_DATABASE_MESSAGE)
    }

    const handle = await backups.getFileHandle(`chat_${ownerId}.db`)

    return { file: await handle.getFile(), ownerId }
}

export async function listChatMediaFiles(
    ownerId: string,
    chatId: string
): Promise<ChatMediaFile[]> {
    let root: FileSystemDirectoryHandle

    try {
        root = await getDirectory([
            `dm-files-${ownerId}`,
            'decrypted-media-v2',
            chatId.replaceAll(':', '-'),
        ])
    } catch (error) {
        if (error instanceof DOMException && error.name === 'NotFoundError') {
            return []
        }

        throw error
    }

    const media: ChatMediaFile[] = []

    for await (const [messageId, directory] of root.entries()) {
        if (directory.kind !== 'directory') {
            continue
        }

        let largest: File | null = null

        for await (const handle of directory.values()) {
            if (handle.kind !== 'file') {
                continue
            }

            const file = await handle.getFile()

            if (!largest || file.size > largest.size) {
                largest = file
            }
        }

        if (largest) {
            media.push({ file: largest, messageId })
        }
    }

    return media
}

async function getDirectory(
    path: string[]
): Promise<FileSystemDirectoryHandle> {
    let directory = await navigator.storage.getDirectory()

    for (const name of path) {
        directory = await directory.getDirectoryHandle(name)
    }

    return directory
}

function getSignedInUserId(): null | string {
    const twid = document.cookie
        .split('; ')
        .find(cookie => cookie.startsWith('twid='))
        ?.slice('twid='.length)

    if (!twid) {
        return null
    }

    return /u=(\d+)/.exec(decodeURIComponent(twid))?.[1] ?? null
}
