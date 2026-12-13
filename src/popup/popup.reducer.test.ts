import { describe, expect, it } from 'vitest'

import type { ChatSummary, ChatUser } from '@/chat-export/chat.types'

import {
    filterChats,
    initialPopupState,
    isEverySelected,
    popupReducer,
} from './popup.reducer'

const user = (handle: string): ChatUser => ({
    avatarUrl: null,
    handle,
    id: handle,
    name: handle,
})

const chat = (id: string, name: string, handles: string[]): ChatSummary => ({
    firstAt: 0,
    id,
    isGroup: false,
    lastAt: 0,
    messageCount: 1,
    name,
    participants: handles.map(user),
})

const chats = [
    chat('a', 'Alice Smith', ['alice']),
    chat('b', 'Team', ['bob', 'carol']),
]

describe('filterChats', () => {
    it('returns every chat for a blank query', () => {
        expect(filterChats(chats, '  ')).toBe(chats)
    })

    it('matches the chat name or a participant handle, ignoring case', () => {
        expect(filterChats(chats, 'SMITH').map(c => c.id)).toEqual(['a'])
        expect(filterChats(chats, 'carol').map(c => c.id)).toEqual(['b'])
        expect(filterChats(chats, 'nobody')).toEqual([])
    })
})

describe('popupReducer', () => {
    it('toggles a single chat on and off', () => {
        const on = popupReducer(initialPopupState, {
            chatId: 'a',
            type: 'toggle-chat',
        })

        expect([...on.selectedIds]).toEqual(['a'])
        const off = popupReducer(on, { chatId: 'a', type: 'toggle-chat' })

        expect(off.selectedIds.size).toBe(0)
    })

    it('selects every visible chat, then deselects them, keeping others', () => {
        const withOther = popupReducer(initialPopupState, {
            chatId: 'z',
            type: 'toggle-chat',
        })
        const all = popupReducer(withOther, {
            type: 'toggle-all',
            visibleChats: chats,
        })

        expect([...all.selectedIds].sort()).toEqual(['a', 'b', 'z'])
        expect(isEverySelected(chats, all.selectedIds)).toBe(true)
        const none = popupReducer(all, {
            type: 'toggle-all',
            visibleChats: chats,
        })

        expect([...none.selectedIds]).toEqual(['z'])
    })

    it('reports nothing selected for an empty list', () => {
        expect(isEverySelected([], new Set(['a']))).toBe(false)
    })

    it('stores the query, media flag and export state', () => {
        let state = popupReducer(initialPopupState, {
            query: 'x',
            type: 'set-query',
        })

        state = popupReducer(state, {
            includeMedia: false,
            type: 'set-include-media',
        })
        state = popupReducer(state, {
            exportState: { message: 'no', type: 'error' },
            type: 'export-state',
        })
        expect(state).toMatchObject({
            exportState: { type: 'error' },
            includeMedia: false,
            query: 'x',
        })
    })
})
