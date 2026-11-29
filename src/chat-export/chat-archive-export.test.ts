// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { exportChats } from './chat-archive'
import { buildChatDatabaseBytes } from './chat-fixture.test-utils'
import { readChatDatabaseFile } from './chat-storage'

vi.mock('./chat-storage', () => ({
    listChatMediaFiles: vi.fn(),
    readChatDatabaseFile: vi.fn(),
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
    vi.mocked(readChatDatabaseFile).mockReset()
})

describe('exportChats', () => {
    it('names the zip after the local calendar day', async () => {
        const bytes = await bytesPromise
        vi.mocked(readChatDatabaseFile).mockResolvedValue({
            bytes,
            modifiedAt: NOW.getTime() + 1,
            ownerId: '100',
        })
        const name = await exportChats(['100:200'], false)
        expect(name).toBe('x-chat-alice-2026-11-19.zip')
    })

    it('polls until X has saved a newer database', async () => {
        const bytes = await bytesPromise
        const read = vi.mocked(readChatDatabaseFile)
        read.mockResolvedValueOnce({ bytes, modifiedAt: 0, ownerId: '100' })
        read.mockResolvedValueOnce({ bytes, modifiedAt: 0, ownerId: '100' })
        read.mockResolvedValue({
            bytes,
            modifiedAt: NOW.getTime() + 5000,
            ownerId: '100',
        })
        const pending = exportChats(['100:200'], false)
        await vi.advanceTimersByTimeAsync(1500)
        await pending
        expect(read).toHaveBeenCalledTimes(3)
    })

    it('exports the last database it saw once the wait times out', async () => {
        const bytes = await bytesPromise
        const read = vi.mocked(readChatDatabaseFile)
        read.mockResolvedValue({ bytes, modifiedAt: 0, ownerId: '100' })
        const pending = exportChats(['100:200'], false)
        await vi.advanceTimersByTimeAsync(11_000)
        await expect(pending).resolves.toBe('x-chat-alice-2026-11-19.zip')
    })

    it('fails instead of exporting a stale database that lacks the visible messages', async () => {
        const bytes = await bytesPromise
        vi.mocked(readChatDatabaseFile).mockResolvedValue({
            bytes,
            modifiedAt: 0,
            ownerId: '100',
        })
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
