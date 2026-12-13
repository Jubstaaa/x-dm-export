// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'

import { getCurrentChatId, isDarkPage, watchChatHeader } from './x-chat-page'

function visit(path: string) {
    history.replaceState(null, '', path)
}

afterEach(() => {
    visit('/')
    document.body.removeAttribute('style')
    document.body.replaceChildren()
})

describe('getCurrentChatId', () => {
    it('returns null outside a chat', () => {
        visit('/home')
        expect(getCurrentChatId()).toBeNull()
    })

    it('turns a direct chat URL into the database conversation id', () => {
        visit('/i/chat/100-200')
        expect(getCurrentChatId()).toBe('100:200')
    })

    it('keeps group ids and ignores trailing segments', () => {
        visit('/i/chat/g1234567890/info')
        expect(getCurrentChatId()).toBe('g1234567890')
    })

    it('decodes percent-encoded ids', () => {
        visit('/i/chat/100%3A200')
        expect(getCurrentChatId()).toBe('100:200')
    })
})

describe('isDarkPage', () => {
    it('detects a dark body background', () => {
        document.body.style.backgroundColor = 'rgb(0, 0, 0)'
        expect(isDarkPage()).toBe(true)
    })

    it('treats a light background as light', () => {
        document.body.style.backgroundColor = 'rgb(255, 255, 255)'
        expect(isDarkPage()).toBe(false)
    })
})

function renderHeader(root: ShadowRoot) {
    const actions = document.createElement('div')
    const moreWrapper = document.createElement('div')
    const moreButton = document.createElement('button')

    moreButton.dataset.testid = 'dm-conversation-more-button'
    moreWrapper.append(moreButton)
    actions.append(moreWrapper)
    root.replaceChildren(actions)
}

describe('watchChatHeader', () => {
    it('adds the button again when the header re-renders inside the chat shadow root', async () => {
        visit('/i/chat/100-200')
        const main = document.createElement('main')
        const host = document.createElement('div')

        main.append(host)
        const root = host.attachShadow({ mode: 'open' })
        const onHeaderButton = vi.fn()

        watchChatHeader(onHeaderButton)

        document.body.append(main)
        renderHeader(root)
        await vi.waitFor(() => {
            expect(onHeaderButton).toHaveBeenCalledTimes(1)
        })

        renderHeader(root)
        await vi.waitFor(() => {
            expect(onHeaderButton).toHaveBeenCalledTimes(2)
        })
        expect(root.querySelector('[data-x-dm-export] button')).toBe(
            onHeaderButton.mock.calls[1]?.[0]
        )
    })
})
