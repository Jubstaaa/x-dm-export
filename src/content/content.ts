import {
    broadcastProgress,
    type ContentMessage,
    contentMessageSchema,
    type ExportChatsResponse,
    getErrorMessage,
} from '@/lib/chrome-messaging'

import { watchChatHeader } from './x-chat-page'

async function handleMessage(message: ContentMessage): Promise<unknown> {
    const { exportChats, loadChatDatabase } =
        await import('@/chat-export/chat-archive')

    if (message.type === 'LIST_CHATS') {
        return loadChatDatabase().then(db => {
            const chats = db.listChats()

            db.close()

            return { chats, owner: db.owner }
        })
    }

    return exportChats(message.chatIds, message.includeMedia, {
        onProgress: broadcastProgress,
    }).then(({ fileName }) => ({ fileName }) satisfies ExportChatsResponse)
}

chrome.runtime.onMessage.addListener(
    (message: unknown, _sender, sendResponse) => {
        const parsed = contentMessageSchema.safeParse(message)

        if (!parsed.success) {
            return false
        }

        handleMessage(parsed.data)
            .then(sendResponse)
            .catch((error: unknown) => {
                sendResponse({ error: getErrorMessage(error) })
            })

        return true
    }
)

watchChatHeader(button => {
    void import('./export-overlay').then(({ mountExportMenu }) => {
        mountExportMenu(button)
    })
})
