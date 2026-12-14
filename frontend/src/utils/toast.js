import { useMessage } from 'naive-ui'

// The app's one floating toast (Naive's message, styled as a pill in naive-theme.js).
// Errors stay longer so there is time to read what to fix.
const ERROR_DURATION = 6000

export const useToast = () => {
    const message = useMessage()
    return {
        success: (text) => message.success(text),
        info: (text) => message.info(text),
        warning: (text) => message.warning(text),
        error: (text) => message.error(text, { duration: ERROR_DURATION }),
    }
}
