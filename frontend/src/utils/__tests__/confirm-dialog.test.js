/** @vitest-environment jsdom */

import { describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'

import { confirmAction, confirmState, settleConfirm, useConfirmTap } from '../confirm-dialog'

describe('confirmations', () => {
    it('asks one question and resolves with the answer', async () => {
        const pending = confirmAction({ message: '删除这封邮件？', confirmText: '删除' })
        expect(confirmState.open).toBe(true)
        expect(confirmState.confirmText).toBe('删除')
        settleConfirm(true)
        await expect(pending).resolves.toBe(true)
        expect(confirmState.open).toBe(false)
    })

    it('runs an in-place action on the second press and resets on Escape', async () => {
        const scope = effectScope()
        const tapper = scope.run(() => useConfirmTap())
        const run = vi.fn()

        tapper.tap('a', run)
        expect(tapper.isArmed('a')).toBe(true)
        expect(run).not.toHaveBeenCalled()
        tapper.tap('a', run)
        expect(run).toHaveBeenCalledTimes(1)
        expect(tapper.isArmed('a')).toBe(false)

        tapper.tap('a', run)
        await nextTick()
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
        expect(tapper.isArmed('a')).toBe(false)
        tapper.tap('a', run)
        expect(run).toHaveBeenCalledTimes(1)
        scope.stop()
    })
})
