import * as z from 'zod/mini'

import type {
    ChatSummary,
    ChatUser,
    ExportProgress,
} from '@/chat-export/chat.types'

export const contentMessageSchema = z.discriminatedUnion('type', [
    z.object({
        chatIds: z.array(z.string()),
        includeMedia: z.boolean(),
        type: z.literal('EXPORT_CHATS'),
    }),
    z.object({ type: z.literal('LIST_CHATS') }),
])

export type ContentMessage = z.infer<typeof contentMessageSchema>

export interface ContentResponseMap {
    EXPORT_CHATS: ExportChatsResponse
    LIST_CHATS: ListChatsResponse
}

export interface ErrorResponse {
    error: string
}

export interface ExportChatsResponse {
    fileName: string
}

export interface ExportProgressMessage {
    progress: ExportProgress
    type: 'EXPORT_PROGRESS'
}

export interface ListChatsResponse {
    chats: ChatSummary[]
    owner: ChatUser
}

export function broadcastProgress(progress: ExportProgress): void {
    const message: ExportProgressMessage = { progress, type: 'EXPORT_PROGRESS' }

    chrome.runtime.sendMessage(message).catch(() => undefined)
}

export function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error)
}

export function isErrorResponse(response: unknown): response is ErrorResponse {
    return (
        typeof response === 'object' && response !== null && 'error' in response
    )
}

export async function sendToTab<TMessage extends ContentMessage>(
    tabId: number,
    message: TMessage
): Promise<ContentResponseMap[TMessage['type']] | ErrorResponse | undefined> {
    try {
        return await chrome.tabs.sendMessage(tabId, message)
    } catch {
        return undefined
    }
}
