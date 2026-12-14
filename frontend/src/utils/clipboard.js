import i18n from '../i18n'
import { useToast } from './toast'

const t = (key) => i18n.global.t(`utils.clipboard.${key}`)

// The one copy action: writes the text and says whether it worked.
export const useCopyText = () => {
    const toast = useToast()
    return async (text) => {
        if (!text) return
        try {
            await navigator.clipboard.writeText(String(text))
            toast.success(t('copied'))
        } catch {
            toast.error(t('copyFailed'))
        }
    }
}
