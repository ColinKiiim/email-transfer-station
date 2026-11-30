// Swipe-down-to-close for bottom sheets on phones. Bind it to the sheet's grab
// area (grabber and header); the sheet itself is the closest [data-sheet].
// The sheet follows the finger downwards only; releasing past the threshold, or
// with a quick flick, slides it away and then calls close().
const PHONE_QUERY = '(max-width: 760px)'
const CLOSE_DISTANCE = 96
const FLICK_SPEED = 0.6 // px per ms

const prefersReducedMotion = () =>
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function dragSheetToClose(event, close) {
    if (!window.matchMedia?.(PHONE_QUERY).matches) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (event.target.closest?.('button, a, input, select, textarea, [role="tab"]')) return
    const handle = event.currentTarget
    const sheet = handle.closest?.('[data-sheet]')
    if (!sheet) return

    const startY = event.clientY
    let lastY = startY
    let lastTime = performance.now()
    let speed = 0
    let offset = 0

    handle.setPointerCapture?.(event.pointerId)
    sheet.style.transition = 'none'

    const move = (moveEvent) => {
        const now = performance.now()
        speed = (moveEvent.clientY - lastY) / Math.max(1, now - lastTime)
        lastY = moveEvent.clientY
        lastTime = now
        offset = Math.max(0, moveEvent.clientY - startY)
        sheet.style.transform = offset ? `translateY(${offset}px)` : ''
    }

    const finish = (endEvent) => {
        handle.removeEventListener('pointermove', move)
        handle.removeEventListener('pointerup', finish)
        handle.removeEventListener('pointercancel', finish)
        sheet.style.transition = ''
        const dismiss = endEvent.type === 'pointerup'
            && (offset > CLOSE_DISTANCE || (offset > 16 && speed > FLICK_SPEED))
        if (!dismiss) {
            sheet.style.transform = ''
            return
        }
        if (prefersReducedMotion()) {
            close()
            return
        }
        let closed = false
        const done = () => {
            if (closed) return
            closed = true
            close()
        }
        sheet.addEventListener('transitionend', done, { once: true })
        window.setTimeout(done, 260)
        sheet.style.transform = 'translateY(100%)'
    }

    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', finish)
    handle.addEventListener('pointercancel', finish)
}
