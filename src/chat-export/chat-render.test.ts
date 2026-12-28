// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import type {
    ChatMediaRef,
    ChatMessage,
    ChatSummary,
    ChatUser,
} from './chat.types'

import { renderChatHtml, renderChatJson, renderChatText } from './chat-render'

const owner: ChatUser = {
    avatarUrl: null,
    handle: 'owner',
    id: '1',
    name: 'Owner',
}
const alice: ChatUser = {
    avatarUrl: 'https://pbs.twimg.com/a_bigger.jpg',
    handle: 'alice',
    id: '2',
    name: 'Alice',
}

const chat: ChatSummary = {
    firstAt: Date.UTC(2026, 0, 2, 9, 5, 7),
    id: '1:2',
    isGroup: false,
    lastAt: Date.UTC(2026, 0, 3, 18, 0, 0),
    messageCount: 3,
    name: 'Alice',
    participants: [owner, alice],
}

function message(overrides: Partial<ChatMessage>): ChatMessage {
    return {
        hasAttachment: false,
        id: 'm',
        isOwn: false,
        links: [],
        reactions: [],
        sender: alice,
        sentAt: Date.UTC(2026, 0, 2, 9, 5, 7),
        text: 'hello',
        type: 'message',
        ...overrides,
    }
}

const messages: ChatMessage[] = [
    message({ id: 'm1', reactions: [{ by: 'Owner', emoji: '❤️' }] }),
    message({
        hasAttachment: true,
        id: 'm2',
        isOwn: true,
        sender: owner,
        sentAt: Date.UTC(2026, 0, 3, 18, 0, 0),
        text: 'look',
    }),
    message({
        hasAttachment: true,
        id: 'm3',
        sentAt: Date.UTC(2026, 0, 3, 18, 0, 0),
        text: null,
    }),
    message({
        id: 'i1',
        sentAt: Date.UTC(2026, 0, 3, 18, 1, 0),
        text: 'Alice joined',
        type: 'join_conversation',
    }),
]

const shared = message({
    hasAttachment: true,
    id: 's1',
    links: [
        { title: null, url: 'https://x.com/alice/status/1' },
        { title: 'Example', url: 'https://example.com/a' },
    ],
    text: null,
})

const media = new Map<string, ChatMediaRef[]>([
    ['m2', [{ mime: 'image/jpeg', path: 'media/m2.jpg' }]],
])

describe('renderChatText', () => {
    it('writes one WhatsApp-style line per message part', () => {
        expect(renderChatText(messages, media)).toBe(
            [
                '[02/01/2026, 09:05:07] Alice: hello',
                '[03/01/2026, 18:00:00] Owner: <attached: media/m2.jpg>',
                '[03/01/2026, 18:00:00] Owner: look',
                '[03/01/2026, 18:00:00] Alice: <Media omitted>',
                '',
            ].join('\n')
        )
    })
})

describe('renderChatText with shared links', () => {
    it('writes each shared post or link as its URL instead of omitted media', () => {
        expect(renderChatText([shared], new Map())).toBe(
            [
                '[02/01/2026, 09:05:07] Alice: https://x.com/alice/status/1',
                '[02/01/2026, 09:05:07] Alice: https://example.com/a',
                '',
            ].join('\n')
        )
    })
})

describe('renderChatJson', () => {
    it('serialises messages with ISO dates and media references', () => {
        const json = JSON.parse(renderChatJson(chat, messages, media)) as {
            messages: { media: unknown }[]
        }

        expect(json).toMatchObject({
            id: '1:2',
            name: 'Alice',
            participants: [owner, alice],
        })
        expect(json.messages).toHaveLength(4)
        expect(json.messages[0]).toMatchObject({
            id: 'm1',
            media: [],
            reactions: [{ by: 'Owner', emoji: '❤️' }],
            sentAt: '2026-01-02T09:05:07.000Z',
        })
        expect(json.messages[1]?.media).toEqual([
            { mime: 'image/jpeg', path: 'media/m2.jpg' },
        ])
    })
})

describe('renderChatHtml', () => {
    const html = renderChatHtml(chat, messages, media)
    const page = new DOMParser().parseFromString(html, 'text/html')

    it('declares the language of its English interface', () => {
        expect(page.documentElement.lang).toBe('en')
    })

    it('titles the page and header after the chat', () => {
        expect(page.title).toBe('Alice')
        expect(page.querySelector('h1')?.textContent).toBe('Alice')
        expect(page.querySelector('header img')?.getAttribute('src')).toBe(
            alice.avatarUrl
        )
    })

    it('renders own and other bubbles, day separators and info rows', () => {
        expect(page.querySelectorAll('.msg.own')).toHaveLength(1)
        expect(page.querySelectorAll('.msg.other')).toHaveLength(2)
        expect(page.querySelectorAll('.day')).toHaveLength(2)
        expect(page.querySelector('.info')?.textContent).toBe('Alice joined')
    })

    it('embeds available media and marks missing media', () => {
        expect(page.querySelector('.own img')?.getAttribute('src')).toBe(
            'media/m2.jpg'
        )
        expect(page.querySelector('.missing')?.textContent).toBe(
            'Media not available on this device'
        )
        expect(page.querySelector('.reactions')?.textContent).toBe('❤️')
    })

    it('links shared posts and link cards instead of marking missing media', () => {
        const doc = new DOMParser().parseFromString(
            renderChatHtml(chat, [shared], new Map()),
            'text/html'
        )
        const links = [...doc.querySelectorAll('a.link')]

        expect(links.map(link => link.getAttribute('href'))).toEqual([
            'https://x.com/alice/status/1',
            'https://example.com/a',
        ])
        expect(links[1]?.querySelector('strong')?.textContent).toBe('Example')
        expect(doc.querySelector('.missing')).toBeNull()
    })

    it('embeds every attachment of a message', () => {
        const doc = new DOMParser().parseFromString(
            renderChatHtml(
                chat,
                [message({ hasAttachment: true, id: 'a' })],
                new Map([
                    [
                        'a',
                        [
                            { mime: 'image/jpeg', path: 'media/a.jpg' },
                            { mime: 'video/mp4', path: 'media/a-2.mp4' },
                        ],
                    ],
                ])
            ),
            'text/html'
        )

        expect(
            [...doc.querySelectorAll('.bubble [src]')].map(element =>
                element.getAttribute('src')
            )
        ).toEqual(['media/a.jpg', 'media/a-2.mp4'])
    })

    it('escapes message text', () => {
        const hostile = renderChatHtml(
            chat,
            [message({ text: '<script>alert(1)</script>' })],
            new Map()
        )
        const doc = new DOMParser().parseFromString(hostile, 'text/html')

        expect(doc.querySelector('script')).toBeNull()
        expect(doc.querySelector('.bubble')?.textContent).toContain(
            '<script>alert(1)</script>'
        )
    })

    it('escapes the avatar URL and media paths inside attributes', () => {
        const hostileUser = {
            ...alice,
            avatarUrl: 'https://pbs.twimg.com/a.jpg" onerror="alert(1)',
        }
        const hostile = renderChatHtml(
            chat,
            [message({ hasAttachment: true, id: 'x', sender: hostileUser })],
            new Map([
                [
                    'x',
                    [
                        {
                            mime: 'video/mp4',
                            path: 'media/x" autoplay onplay="alert(2)',
                        },
                    ],
                ],
            ])
        )
        const doc = new DOMParser().parseFromString(hostile, 'text/html')

        expect(doc.querySelector('[onerror], [onplay]')).toBeNull()
        expect(doc.querySelector('header img')?.getAttribute('src')).toBe(
            hostileUser.avatarUrl
        )
        expect(doc.querySelector('video')?.getAttribute('src')).toBe(
            'media/x" autoplay onplay="alert(2)'
        )
    })

    it('loads photos eagerly and video metadata so the chat prints in full', () => {
        const html = renderChatHtml(
            chat,
            [
                message({ hasAttachment: true, id: 'p' }),
                message({ hasAttachment: true, id: 'v' }),
            ],
            new Map([
                ['p', [{ mime: 'image/jpeg', path: 'media/p.jpg' }]],
                ['v', [{ mime: 'video/mp4', path: 'media/v.mp4' }]],
            ])
        )
        const doc = new DOMParser().parseFromString(html, 'text/html')

        expect(
            doc.querySelector('main img')?.getAttribute('loading')
        ).toBeNull()
        expect(doc.querySelector('video')?.getAttribute('preload')).toBe(
            'metadata'
        )
    })

    it('ships a print stylesheet that keeps text dark and bubbles coloured', () => {
        const style = readFileSync('src/chat-export/chat-html.css', 'utf8')
        const print = style.slice(style.indexOf('@media print'))

        expect(style).toContain('@media print')
        expect(print).toContain('--fg: #0f1419')
        expect(print).toContain('print-color-adjust: exact')
        expect(print).toContain('position: static')
    })
})
