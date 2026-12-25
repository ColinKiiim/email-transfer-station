// The on-screen keyboard. Browsers push the whole page up to show the focused
// field, which carries the top bar away. Instead the page gives up the height
// of the keyboard (--ets-keyboard, read by --ets-app-height in tokens.css) and
// is put back at the top. Same approach as Pebble's keyboard.js.
const FIELD = 'textarea, [contenteditable="true"], input:not([type=checkbox], [type=radio], [type=file], [type=button], [type=submit])'

export const watchKeyboard = (viewport = window.visualViewport) => {
    if (!viewport) return
    const root = document.documentElement
    const typing = () => (document.activeElement?.matches(FIELD) ? document.activeElement : null)
    const setHeight = (height) => {
        root.style.setProperty('--ets-keyboard', `${height}px`)
        root.toggleAttribute('data-keyboard', height > 0)
    }

    // Not innerHeight: iOS shrinks that too once it has pushed the page.
    let full = viewport.height
    let width = viewport.width
    const measure = () => {
        if (viewport.scale > 1.01) return // zoomed in with two fingers
        const field = typing()
        if (!field || viewport.width !== width) full = Math.max(viewport.height, field ? root.clientHeight : 0)
        width = viewport.width
        const gap = full - viewport.height
        const open = Boolean(field) && gap > 100
        setHeight(open ? gap : 0)
        if (!open) return
        window.scrollTo(0, 0)
        if (field.clientHeight < viewport.height / 2) field.scrollIntoView({ block: 'nearest' })
    }
    viewport.addEventListener('resize', measure)
    viewport.addEventListener('scroll', measure)
    window.addEventListener('focusin', measure)
    window.addEventListener('focusout', () => setHeight(0))

    let start = null
    window.addEventListener('touchstart', (event) => {
        start = { x: event.touches[0].clientX, y: event.touches[0].clientY }
    }, { passive: true })
    // Dragging up or down outside a one-line field means reading: the keyboard goes, the text stays.
    window.addEventListener('touchmove', (event) => {
        const field = typing()
        if (!start || !field?.matches('input') || field.contains(event.target)) return
        const x = Math.abs(event.touches[0].clientX - start.x)
        const y = Math.abs(event.touches[0].clientY - start.y)
        if (y > 8 && y > x) field.blur()
    }, { passive: true })
    // The search field at the bottom is always under the keyboard: focus it without the push.
    window.addEventListener('touchend', (event) => {
        const field = event.target.closest?.('[data-keyboard-dock] label')?.querySelector('input')
        const touch = event.changedTouches[0]
        if (!start || !field || field === typing() || !event.cancelable) return
        if (Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > 10) return
        event.preventDefault()
        field.focus({ preventScroll: true })
    }, { passive: false })
}
