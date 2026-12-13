import { useCallback, useEffect, useRef, useState } from 'react'

import type { ExportResult, ExportStatus } from '@/chat-export/chat.types'

import { getErrorMessage } from '@/lib/chrome-messaging'

import { getCurrentChatId, getVisibleMessageIds } from './x-chat-page'

const STATUS_RESET_MS = 2500
const DOWNLOADS_HINT = 'Press Ctrl+J (⌘⇧J on Mac) to find it.'

export interface ExportNotice {
    text: string
    tone: Exclude<ExportStatus, 'exporting' | 'idle'>
}

export function useExportChat(onStart: () => void) {
    const [status, setStatus] = useState<ExportStatus>('idle')
    const [notice, setNotice] = useState<ExportNotice | null>(null)
    const resetTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

    const exportChat = useCallback(
        async (includeMedia: boolean) => {
            const chatId = getCurrentChatId()

            onStart()

            if (!chatId) {
                return
            }

            clearTimeout(resetTimer.current)
            setNotice(null)
            setStatus('exporting')
            let next: ExportNotice

            try {
                const { exportChats } =
                    await import('@/chat-export/chat-archive')

                next = resultNotice(
                    await exportChats([chatId], includeMedia, {
                        requiredMessageIds: getVisibleMessageIds(),
                    })
                )
            } catch (error) {
                next = { text: getErrorMessage(error), tone: 'error' }
            }

            setNotice(next)
            setStatus(next.tone)
            resetTimer.current = setTimeout(() => {
                setStatus('idle')
            }, STATUS_RESET_MS)
        },
        [onStart]
    )

    const dismissNotice = useCallback(() => {
        setNotice(null)
    }, [])

    useEffect(
        () => () => {
            clearTimeout(resetTimer.current)
        },
        []
    )

    return { dismissNotice, exportChat, notice, status }
}

function resultNotice({
    fileName,
    missingMessages,
}: ExportResult): ExportNotice {
    if (!missingMessages) {
        return {
            text: `Downloaded ${fileName}. ${DOWNLOADS_HINT}`,
            tone: 'done',
        }
    }

    const [count, verb, pronoun] =
        missingMessages === 1
            ? ['1 message', "wasn't", 'it']
            : [`${missingMessages} messages`, "weren't", 'them']

    return {
        text: `Downloaded ${fileName}, but ${count} on screen ${verb} saved by X yet. Wait a minute and export again to include ${pronoun}.`,
        tone: 'warning',
    }
}
