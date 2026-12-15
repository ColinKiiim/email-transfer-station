import { onBeforeUnmount, reactive, ref } from 'vue'

import i18n from '../i18n'
import { useDismissable } from './dismissable'

const t = (key, params) => i18n.global.t(`utils.confirm.${key}`, params || {})
const tCommon = (key) => i18n.global.t(`common.${key}`)

/*
 * Irreversible actions ask one question in an in-app dialog
 * (ConfirmDialogHost renders it). The button says the action itself; it is
 * red only for tone 'danger', the default. tone 'normal' is for actions the
 * user meant to take (rotate, set up, replace), where red would cry wolf.
 */
export const confirmState = reactive({
    open: false,
    message: '',
    confirmText: '',
    tone: 'danger',
    resolve: null,
})

export const settleConfirm = (confirmed) => {
    const resolve = confirmState.resolve
    confirmState.open = false
    confirmState.resolve = null
    if (typeof resolve === 'function') resolve(Boolean(confirmed))
}

export const confirmAction = ({ message, confirmText, tone = 'danger' } = {}) => new Promise((resolve) => {
    if (confirmState.resolve) settleConfirm(false)
    confirmState.message = message || ''
    confirmState.confirmText = confirmText || tCommon('delete')
    confirmState.tone = tone
    confirmState.resolve = resolve
    confirmState.open = true
})

export const confirmDeleteMail = (count = 1) => confirmAction({
    message: count > 1 ? t('deleteMails', { count }) : t('deleteMail'),
    confirmText: tCommon('delete'),
})

/*
 * Reversible or low-impact actions confirm in place: the first press arms the
 * button (it fills red and names the action), the second press runs it.
 * It resets after a few seconds, on a press elsewhere, or on Escape.
 */
export const useConfirmTap = (timeout = 4000) => {
    const armed = ref(null)
    let timer = null
    const reset = () => {
        armed.value = null
        if (timer) window.clearTimeout(timer)
        timer = null
    }
    const tap = (key, action) => {
        if (armed.value === key) {
            reset()
            return action()
        }
        armed.value = key
        if (timer) window.clearTimeout(timer)
        timer = window.setTimeout(reset, timeout)
        return undefined
    }
    useDismissable(() => armed.value !== null, {
        contains: (target) => Boolean(target.closest?.('[data-confirm-armed="true"]')),
        close: reset,
    })
    onBeforeUnmount(reset)
    return { armed, tap, reset, isArmed: (key) => armed.value === key }
}

export const deleteMailAfterConfirm = async (run, count = 1) => {
    if (await confirmDeleteMail(count)) return run()
    return undefined
}
