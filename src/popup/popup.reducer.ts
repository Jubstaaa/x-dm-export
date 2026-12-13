import type { ChatSummary } from '@/chat-export/chat.types'

import type { ExportState } from './popup.types'

export type PopupAction =
    | { chatId: string; type: 'toggle-chat' }
    | { exportState: ExportState; type: 'export-state' }
    | { includeMedia: boolean; type: 'set-include-media' }
    | { query: string; type: 'set-query' }
    | { type: 'toggle-all'; visibleChats: ChatSummary[] }

export interface PopupState {
    exportState: ExportState
    includeMedia: boolean
    query: string
    selectedIds: ReadonlySet<string>
}

export const initialPopupState: PopupState = {
    exportState: { type: 'idle' },
    includeMedia: true,
    query: '',
    selectedIds: new Set(),
}

export function filterChats(chats: ChatSummary[], query: string) {
    const needle = query.trim().toLowerCase()

    if (!needle) {
        return chats
    }

    return chats.filter(
        chat =>
            chat.name.toLowerCase().includes(needle) ||
            chat.participants.some(user =>
                user.handle.toLowerCase().includes(needle)
            )
    )
}

export function isEverySelected(
    chats: ChatSummary[],
    selectedIds: ReadonlySet<string>
) {
    return chats.length > 0 && chats.every(chat => selectedIds.has(chat.id))
}

export function popupReducer(
    state: PopupState,
    action: PopupAction
): PopupState {
    switch (action.type) {
        case 'export-state':
            return { ...state, exportState: action.exportState }
        case 'set-include-media':
            return { ...state, includeMedia: action.includeMedia }
        case 'set-query':
            return { ...state, query: action.query }

        case 'toggle-all': {
            const next = new Set(state.selectedIds)
            const shouldDeselect = isEverySelected(
                action.visibleChats,
                state.selectedIds
            )

            for (const chat of action.visibleChats) {
                if (shouldDeselect) {
                    next.delete(chat.id)
                } else {
                    next.add(chat.id)
                }
            }

            return { ...state, selectedIds: next }
        }

        case 'toggle-chat': {
            const next = new Set(state.selectedIds)

            if (next.has(action.chatId)) {
                next.delete(action.chatId)
            } else {
                next.add(action.chatId)
            }

            return { ...state, selectedIds: next }
        }
    }
}
