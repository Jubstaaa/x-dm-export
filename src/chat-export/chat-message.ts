import type { ChatMessage } from './chat.types'

export const isMediaMissing = (message: ChatMessage) =>
    message.hasAttachment && message.links.length === 0
