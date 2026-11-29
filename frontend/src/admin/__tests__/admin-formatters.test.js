import { describe, expect, it } from 'vitest'

import { formatDate, formatShortDate } from '../admin-formatters'

const NBSP = ' '

const local = (date) => {
    const pad = (n) => String(n).padStart(2, '0')
    return {
        full: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}${NBSP}${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
        short: `${pad(date.getMonth() + 1)}-${pad(date.getDate())}${NBSP}${pad(date.getHours())}:${pad(date.getMinutes())}`,
    }
}

describe('admin time formatting', () => {
    it('shows stored UTC times in local time on one line', () => {
        const expected = local(new Date(Date.UTC(2026, 10, 29, 23, 5, 9)))
        expect(formatDate('2026-11-29 23:05:09')).toBe(expected.full)
        expect(formatDate('2026-11-29T23:05:09.000Z')).toBe(expected.full)
        expect(formatShortDate('2026-11-29 23:05:09')).toBe(expected.short)
        expect(formatDate('')).toBe('-')
    })
})
