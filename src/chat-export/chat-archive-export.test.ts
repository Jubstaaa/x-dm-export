// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { exportChats } from './chat-archive'
import { buildChatDatabaseBytes } from './chat-fixture.test-utils'
import { findChatDatabaseFile } from './chat-storage'

vi.mock('./chat-storage', () => ({
    listChatMediaFiles: vi.fn(),
    findChatDatabaseFile: vi.fn(),
}))

const NOW = new Date(2026, 10, 19, 23, 30)

const bytesPromise = buildChatDatabaseBytes({
    entries: [
        { chatId: '100:200', id: 'm1', sender: '200', seq: 1, timestamp: 1 },
    ],
    users: [
        { id: '100', screenName: 'owner' },
        { id: '200', screenName: 'alice' },
    ],
})

const databaseFile = (bytes: Uint8Array, lastModified: number) => ({
    file: new File([new Uint8Array(bytes)], 'chat_100.db', { lastModified }),
    ownerId: '100',
})

const stubDownload = () => {
    vi.stubGlobal('URL', {
        createObjectURL: vi.fn(() => 'blob:x'),
        revokeObjectURL: vi.fn(),
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
        return
    })
}

beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
    stubDownload()
})

afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.mocked(findChatDatabaseFile).mockReset()
})

describe('exportChats', () => {
    it('names the zip after the local calendar day', async () => {
        const bytes = await bytesPromise
        vi.mocked(findChatDatabaseFile).mockResolvedValue(
            databaseFile(bytes, NOW.getTime() + 1)
        )
        const name = await exportChats(['100:200'], false)
        expect(name).toBe('x-chat-alice-2026-11-19.zip')
    })

    it('polls until X has saved a newer database and reads only that one', async () => {
        const bytes = await bytesPromise
        const read = vi.mocked(findChatDatabaseFile)
        read.mockResolvedValueOnce(databaseFile(bytes, 1))
        read.mockResolvedValueOnce(databaseFile(bytes, 1))
        read.mockResolvedValue(databaseFile(bytes, NOW.getTime() + 5000))
        const readBytes = vi.spyOn(Blob.prototype, 'arrayBuffer')
        const pending = exportChats(['100:200'], false)
        await vi.advanceTimersByTimeAsync(1500)
        await pending
        expect(read).toHaveBeenCalledTimes(3)
        expect(readBytes).toHaveBeenCalledTimes(1)
    })

    it('re-reads an unchanged database only at the timeout while looking for the visible messages', async () => {
        const bytes = await bytesPromise
        vi.mocked(findChatDatabaseFile).mockResolvedValue(
            databaseFile(bytes, 1)
        )
        const readBytes = vi.spyOn(Blob.prototype, 'arrayBuffer')
        const pending = exportChats(['100:200'], false, {
            requiredMessageIds: ['not-yet-saved'],
        })
        const assertion = expect(pending).rejects.toThrow(
            "not in X's local backup"
        )
        await vi.advanceTimersByTimeAsync(11_000)
        await assertion
        expect(readBytes).toHaveBeenCalledTimes(2)
    })

    it('exports the last database it saw once the wait times out', async () => {
        const bytes = await bytesPromise
        const read = vi.mocked(findChatDatabaseFile)
        read.mockResolvedValue(databaseFile(bytes, 1))
        const pending = exportChats(['100:200'], false)
        await vi.advanceTimersByTimeAsync(11_000)
        await expect(pending).resolves.toBe('x-chat-alice-2026-11-19.zip')
    })

    it('fails instead of exporting a stale database that lacks the visible messages', async () => {
        const bytes = await bytesPromise
        vi.mocked(findChatDatabaseFile).mockResolvedValue(
            databaseFile(bytes, 1)
        )
        const pending = exportChats(['100:200'], false, {
            requiredMessageIds: ['not-yet-saved'],
        })
        const assertion = expect(pending).rejects.toThrow(
            "not in X's local backup"
        )
        await vi.advanceTimersByTimeAsync(11_000)
        await assertion
    })
})
