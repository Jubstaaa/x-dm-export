import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'

import type { ChatSummary, ChatUser } from '@/chat-export/chat.types'

import {
    type ExportChatsResponse,
    type ExportProgressMessage,
    isErrorResponse,
    type ListChatsResponse,
    sendToTab,
} from '@/lib/chrome-messaging'

import type { PopupStatus } from './popup.types'

import {
    filterChats,
    initialPopupState,
    isEverySelected,
    type PopupAction,
    popupReducer,
} from './popup.reducer'

const X_CHAT_URL = 'https://x.com/i/chat'

interface ChatLoad {
    chats: ChatSummary[]
    owner: ChatUser | null
    status: PopupStatus
    tabId: null | number
}

export function useChatExporter() {
    const { chats, owner, status, tabId } = useChatLoad()
    const [state, dispatch] = useReducer(popupReducer, initialPopupState)
    const { exportState, includeMedia, query, selectedIds } = state
    useExportProgress(dispatch)

    const filteredChats = useMemo(
        () => filterChats(chats, query),
        [chats, query]
    )
    const isAllSelected = isEverySelected(filteredChats, selectedIds)

    const handleToggleChat = useCallback((chatId: string) => {
        dispatch({ chatId, type: 'toggle-chat' })
    }, [])

    const handleToggleAll = useCallback(() => {
        dispatch({ type: 'toggle-all', visibleChats: filteredChats })
    }, [filteredChats])

    const setQuery = useCallback((value: string) => {
        dispatch({ query: value, type: 'set-query' })
    }, [])

    const setIncludeMedia = useCallback((value: boolean) => {
        dispatch({ includeMedia: value, type: 'set-include-media' })
    }, [])

    const handleOpenX = useCallback(() => {
        void chrome.tabs.create({ url: X_CHAT_URL })
        window.close()
    }, [])

    const handleReloadTab = useCallback(() => {
        if (tabId === null) return
        void chrome.tabs.reload(tabId)
        window.close()
    }, [tabId])

    const handleExport = useCallback(async () => {
        if (tabId === null || !selectedIds.size) return
        dispatch({
            exportState: {
                current: 0,
                total: selectedIds.size,
                type: 'exporting',
            },
            type: 'export-state',
        })
        const response = await sendToTab<ExportChatsResponse>(tabId, {
            chatIds: [...selectedIds],
            includeMedia,
            type: 'EXPORT_CHATS',
        })
        if (!response) {
            dispatch({
                exportState: {
                    message:
                        'The X tab did not respond. Reload it and try again.',
                    type: 'error',
                },
                type: 'export-state',
            })
            return
        }
        if (isErrorResponse(response)) {
            dispatch({
                exportState: { message: response.error, type: 'error' },
                type: 'export-state',
            })
            return
        }
        dispatch({
            exportState: { fileName: response.fileName, type: 'done' },
            type: 'export-state',
        })
    }, [includeMedia, selectedIds, tabId])

    return {
        chats,
        exportState,
        filteredChats,
        handleExport,
        handleOpenX,
        handleReloadTab,
        handleToggleAll,
        handleToggleChat,
        includeMedia,
        isAllSelected,
        owner,
        query,
        selectedIds,
        setIncludeMedia,
        setQuery,
        status,
    }
}

function useChatLoad(): ChatLoad {
    const [load, setLoad] = useState<ChatLoad>({
        chats: [],
        owner: null,
        status: 'loading',
        tabId: null,
    })

    useEffect(() => {
        const loadChats = async () => {
            const [tab] = await chrome.tabs.query({
                active: true,
                currentWindow: true,
            })
            if (!tab?.id || !tab.url?.startsWith('https://x.com/')) {
                setLoad(previous => ({ ...previous, status: 'not-on-x' }))
                return
            }
            const tabId = tab.id
            setLoad(previous => ({ ...previous, tabId }))
            const response = await sendToTab<ListChatsResponse>(tabId, {
                type: 'LIST_CHATS',
            })
            if (!response) {
                setLoad(previous => ({ ...previous, status: 'reload-needed' }))
                return
            }
            if (isErrorResponse(response)) {
                setLoad(previous => ({ ...previous, status: 'no-database' }))
                return
            }
            setLoad({
                chats: response.chats,
                owner: response.owner,
                status: 'ready',
                tabId,
            })
        }
        void loadChats()
    }, [])

    return load
}

function useExportProgress(dispatch: (action: PopupAction) => void) {
    useEffect(() => {
        const handleProgress = (message: unknown) => {
            if (
                typeof message !== 'object' ||
                message === null ||
                !('type' in message) ||
                message.type !== 'EXPORT_PROGRESS'
            )
                return
            const { progress } = message as ExportProgressMessage
            dispatch({
                exportState: { ...progress, type: 'exporting' },
                type: 'export-state',
            })
        }
        chrome.runtime.onMessage.addListener(handleProgress)
        return () => {
            chrome.runtime.onMessage.removeListener(handleProgress)
        }
    }, [dispatch])
}
