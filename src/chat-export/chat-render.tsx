import { renderToStaticMarkup } from 'react-dom/server'

import type { ChatMediaByMessage, ChatMessage, ChatSummary } from './chat.types'

import { isMediaMissing } from './chat-message'
import { ChatPage } from './chat-page'

const MEDIA_OMITTED_LABEL = '<Media omitted>'

const textTimestamp = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
    month: '2-digit',
    second: '2-digit',
    year: 'numeric',
})

export function renderChatHtml(
    chat: ChatSummary,
    messages: ChatMessage[],
    media: ChatMediaByMessage
): string {
    return `<!doctype html>${renderToStaticMarkup(
        <ChatPage
            chat={chat}
            exportedAt={Date.now()}
            media={media}
            messages={messages}
        />
    )}`
}

export function renderChatJson(
    chat: ChatSummary,
    messages: ChatMessage[],
    media: ChatMediaByMessage
): string {
    return JSON.stringify(
        {
            exportedAt: new Date().toISOString(),
            id: chat.id,
            messages: messages.map(message => ({
                ...message,
                media: media.get(message.id) ?? [],
                sentAt: new Date(message.sentAt).toISOString(),
            })),
            name: chat.name,
            participants: chat.participants,
        },
        null,
        2
    )
}

export function renderChatText(
    messages: ChatMessage[],
    media: ChatMediaByMessage
): string {
    const lines: string[] = []

    for (const message of messages) {
        if (message.type !== 'message') {
            continue
        }

        const prefix = `[${textTimestamp.format(message.sentAt)}] ${message.sender.name}:`
        const attachments = media.get(message.id) ?? []

        for (const attachment of attachments) {
            lines.push(`${prefix} <attached: ${attachment.path}>`)
        }

        if (!attachments.length && isMediaMissing(message)) {
            lines.push(`${prefix} ${MEDIA_OMITTED_LABEL}`)
        }

        for (const link of message.links) {
            lines.push(`${prefix} ${link.url}`)
        }

        if (message.text) {
            lines.push(`${prefix} ${message.text}`)
        }
    }

    return `${lines.join('\n')}\n`
}
