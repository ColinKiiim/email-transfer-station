/** @vitest-environment jsdom */

import { describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'

import { useDismissable } from '../dismissable'

const layer = (scope) => {
    const open = ref(false)
    const el = document.createElement('div')
    document.body.appendChild(el)
    scope.run(() => useDismissable(() => open.value, {
        contains: (target) => el.contains(target),
        close: () => { open.value = false },
    }))
    return { open, el }
}

describe('dismissable layers', () => {
    it('keeps one layer open, closes the top one on Escape and stops the key there', async () => {
        const scope = effectScope()
        const a = layer(scope)
        const b = layer(scope)
        const pageHandler = vi.fn()
        window.addEventListener('keydown', pageHandler)

        a.open.value = true
        await nextTick()
        b.open.value = true
        await nextTick()
        expect(a.open.value).toBe(false)

        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
        expect(b.open.value).toBe(false)
        expect(pageHandler).not.toHaveBeenCalled()

        await nextTick()
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
        expect(pageHandler).toHaveBeenCalledTimes(1)

        window.removeEventListener('keydown', pageHandler)
        scope.stop()
    })

    it('closes on a press outside but not inside', async () => {
        const scope = effectScope()
        const a = layer(scope)
        a.open.value = true
        await nextTick()
        a.el.dispatchEvent(new Event('pointerdown', { bubbles: true }))
        expect(a.open.value).toBe(true)
        document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
        expect(a.open.value).toBe(false)
        scope.stop()
    })
})
