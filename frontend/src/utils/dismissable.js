import { getCurrentInstance, onBeforeUnmount, watch } from 'vue'

/*
 * One stack for every menu and popover the app draws itself.
 *
 * - A press outside a layer closes it.
 * - Escape closes only the topmost layer and stops there, so a page-level
 *   Escape handler (closing a reader pane, a drawer) does not also fire.
 * - Opening a layer closes the others, so only one menu is open at a time.
 * - Layers drawn with fixed positioning close when the page scrolls under them.
 */
const layers = []
let listening = false

const handlePointerDown = (event) => {
    for (const layer of [...layers].reverse()) {
        if (!layer.contains(event.target)) layer.close()
    }
}

const handleKeyDown = (event) => {
    if (event.key !== 'Escape' && event.key !== 'Esc') return
    const top = layers[layers.length - 1]
    if (!top) return
    event.preventDefault()
    event.stopImmediatePropagation()
    top.close()
}

const handleScroll = (event) => {
    for (const layer of [...layers]) {
        if (layer.closeOnScroll && !layer.contains(event.target)) layer.close()
    }
}

const handleResize = () => {
    for (const layer of [...layers]) {
        if (layer.closeOnScroll) layer.close()
    }
}

const listen = () => {
    if (listening || typeof window === 'undefined') return
    listening = true
    window.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', handleResize)
}

const unlisten = () => {
    if (!listening || layers.length) return
    listening = false
    window.removeEventListener('pointerdown', handlePointerDown, true)
    window.removeEventListener('keydown', handleKeyDown, true)
    window.removeEventListener('scroll', handleScroll, true)
    window.removeEventListener('resize', handleResize)
}

const remove = (layer) => {
    const index = layers.indexOf(layer)
    if (index >= 0) layers.splice(index, 1)
    unlisten()
}

/**
 * @param {() => boolean} isOpen   reactive getter for the open state
 * @param {object} options
 * @param {(target: EventTarget) => boolean} options.contains  true when the target is inside the menu or its trigger
 * @param {() => void} options.close
 * @param {boolean} [options.closeOnScroll]
 */
export const useDismissable = (isOpen, { contains, close, closeOnScroll = false }) => {
    const layer = {
        contains: (target) => Boolean(target && contains(target)),
        close,
        closeOnScroll,
    }
    watch(() => Boolean(isOpen()), (open) => {
        remove(layer)
        if (!open) return
        for (const other of [...layers]) other.close()
        layers.push(layer)
        listen()
    }, { immediate: true })
    if (getCurrentInstance()) onBeforeUnmount(() => remove(layer))
}

/** Fixed-position coordinates for a menu below (or above) its trigger, aligned to the trigger's right edge. */
export const menuPositionFor = (trigger, menuHeight = 220) => {
    if (!trigger?.getBoundingClientRect) return {}
    const rect = trigger.getBoundingClientRect()
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight
    const right = Math.max(8, (window.innerWidth || document.documentElement.clientWidth) - rect.right)
    const opensUp = rect.bottom + menuHeight > viewportHeight - 8 && rect.top > menuHeight
    return opensUp
        ? { position: 'fixed', right: `${right}px`, bottom: `${viewportHeight - rect.top + 4}px`, top: 'auto', left: 'auto' }
        : { position: 'fixed', right: `${right}px`, top: `${rect.bottom + 4}px`, bottom: 'auto', left: 'auto' }
}
