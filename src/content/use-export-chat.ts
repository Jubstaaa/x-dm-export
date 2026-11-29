import { useCallback, useEffect, useRef, useState } from 'react'

import type { ExportStatus } from '@/chat-export/chat.types'

import { getErrorMessage } from '@/lib/chrome-messaging'

import { getCurrentChatId, getVisibleMessageIds } from './x-chat-page'

const STATUS_RESET_MS = 2500

export function useExportChat(onStart: () => void) {
    const [status, setStatus] = useState<ExportStatus>('idle')
    const [resultTitle, setResultTitle] = useState<string>()
    const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

    const exportChat = useCallback(
        async (includeMedia: boolean) => {
            const chatId = getCurrentChatId()
            onStart()
            if (!chatId) return
            clearTimeout(resetTimer.current)
            setResultTitle(undefined)
            setStatus('exporting')
            try {
                const { exportChats } =
                    await import('@/chat-export/chat-archive')
                const fileName = await exportChats([chatId], includeMedia, {
                    requiredMessageIds: getVisibleMessageIds(),
                })
                setResultTitle(
                    `Downloaded ${fileName}. Press Ctrl+J (⌘⇧J on Mac) to find it.`
                )
                setStatus('done')
            } catch (error) {
                setResultTitle(getErrorMessage(error))
                setStatus('error')
            } finally {
                resetTimer.current = setTimeout(() => {
                    setStatus('idle')
                }, STATUS_RESET_MS)
            }
        },
        [onStart]
    )

    useEffect(
        () => () => {
            clearTimeout(resetTimer.current)
        },
        []
    )

    return { exportChat, resultTitle, status }
}
