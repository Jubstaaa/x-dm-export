import { describe, expect, it } from 'vitest'

import { cn } from './utils'

describe('cn', () => {
    it('joins truthy class values and drops falsy ones', () => {
        expect(cn('a', false, undefined, { b: true, c: false }, ['d'])).toBe(
            'a b d'
        )
    })

    it('lets the last conflicting Tailwind class win', () => {
        expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4')
    })
})
