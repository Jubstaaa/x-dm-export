import { afterEach, describe, expect, it, vi } from 'vitest'

import { findChatDatabaseFile, listChatMediaFiles } from './chat-storage'

function stubStorageRoot(getDirectoryHandle: () => Promise<unknown>) {
    vi.stubGlobal('navigator', {
        storage: { getDirectory: async () => ({ getDirectoryHandle }) },
    })
}

const originalNavigator = globalThis.navigator

afterEach(() => {
    vi.stubGlobal('navigator', originalNavigator)
    vi.unstubAllGlobals()
})

function stubBackups(names: string[], cookie: string) {
    vi.stubGlobal('document', { cookie })
    const backups = {
        async *entries() {
            for (const name of names) {
                yield [name, { kind: 'file' }]
            }
        },
        getFileHandle: async (name: string) => ({
            getFile: async () => new File([], name),
        }),
    }

    stubStorageRoot(async () => backups)
}

describe('findChatDatabaseFile', () => {
    it('opens the database of the signed-in account', async () => {
        stubBackups(['chat_1.db', 'chat_2.db'], 'lang=en; twid=u%3D2; ct0=x')
        const { file, ownerId } = await findChatDatabaseFile()

        expect(ownerId).toBe('2')
        expect(file.name).toBe('chat_2.db')
    })

    it('refuses another account database when the signed-in one is missing', async () => {
        stubBackups(['chat_1.db'], 'twid=u%3D2')
        await expect(findChatDatabaseFile()).rejects.toThrow(
            'signed-in account'
        )
    })

    it('uses the only database when the account cookie is unreadable', async () => {
        stubBackups(['chat_1.db', 'notes.txt'], '')
        await expect(findChatDatabaseFile()).resolves.toMatchObject({
            ownerId: '1',
        })
    })

    it('refuses to guess between several accounts', async () => {
        stubBackups(['chat_1.db', 'chat_2.db'], '')
        await expect(findChatDatabaseFile()).rejects.toThrow(
            'signed-in account'
        )
    })
})

function directory(name: string, children: { name: string }[]) {
    return {
        kind: 'directory',
        name,
        async *entries() {
            for (const child of children) {
                yield [child.name, child]
            }
        },
        async *values() {
            yield* children
        },
    }
}

const stored = (name: string, size: number) => ({
    getFile: async () => new File([new Uint8Array(size)], name),
    kind: 'file',
    name,
})

function stubMediaFolder(messages: { name: string }[]) {
    const root: { getDirectoryHandle: () => Promise<unknown> } = {
        ...directory('chat', messages),
        getDirectoryHandle: async () => root,
    }

    stubStorageRoot(async () => root)
}

const listNames = async () => {
    const media = await listChatMediaFiles('1', '1:2')

    return media.map(({ file, messageId }) => `${messageId}/${file.name}`)
}

describe('listChatMediaFiles', () => {
    it('returns every attachment of a message', async () => {
        stubMediaFolder([
            directory('m1', [stored('a.jpg', 2), stored('b.mp4', 9)]),
            directory('m2', [stored('c.gif', 1)]),
            directory('m3', []),
        ])

        await expect(listNames()).resolves.toEqual([
            'm1/a.jpg',
            'm1/b.mp4',
            'm2/c.gif',
        ])
    })

    it('keeps only the banner of a link card', async () => {
        stubMediaFolder([
            directory('m1', [
                stored('icon.bin', 1),
                stored('card.json', 3),
                stored('banner.bin', 9),
            ]),
        ])

        await expect(listNames()).resolves.toEqual(['m1/banner.bin'])
    })

    it('skips link card files next to real attachments', async () => {
        stubMediaFolder([
            directory('m1', [
                stored('banner.bin', 9),
                stored('card.json', 3),
                stored('a.jpg', 2),
            ]),
        ])

        await expect(listNames()).resolves.toEqual(['m1/a.jpg'])
    })

    it('returns no media when X has no media folder for the chat', async () => {
        stubStorageRoot(() =>
            Promise.reject(new DOMException('missing', 'NotFoundError'))
        )
        await expect(listChatMediaFiles('1', '1:2')).resolves.toEqual([])
    })

    it('surfaces storage failures other than a missing folder', async () => {
        stubStorageRoot(() =>
            Promise.reject(new DOMException('denied', 'SecurityError'))
        )
        await expect(listChatMediaFiles('1', '1:2')).rejects.toThrow('denied')
    })
})
