import { afterEach, describe, expect, it } from 'vitest'

import i18n from '../../i18n'
import { ApiRequestError, errorMessage, userErrorMessage } from '../api-error'

describe('user-facing API errors', () => {
    afterEach(() => {
        i18n.global.locale.value = 'zh'
    })

    it('keeps readable server sentences without the status prefix', () => {
        i18n.global.locale.value = 'zh'
        const error = new ApiRequestError(401, '无效的邮箱地址凭据')
        expect(error.message).toBe('无效的邮箱地址凭据')
        expect(error.detail).toBe('[401]: 无效的邮箱地址凭据')
    })

    it('drops a technical suffix after a localized sentence', () => {
        i18n.global.locale.value = 'zh'
        expect(userErrorMessage(400, '创建地址失败: Name too long')).toBe('创建地址失败')
    })

    it('maps error codes and raw English text to plain language', () => {
        i18n.global.locale.value = 'zh'
        expect(userErrorMessage(409, { error: 'credential_version_conflict' })).toBe('内容有变化，请刷新后再试')
        expect(userErrorMessage(429, 'IP=1.2.3.4 Rate limit exceeded for /api/x')).toBe('操作太频繁，过一会儿再试')
        expect(userErrorMessage(401, 'Unauthorized')).toBe('登录已过期，请重新登录')
        expect(userErrorMessage(500, 'Internal server error')).toBe('服务暂时不可用，过一会儿再试')
    })

    it('falls back to a generic message', () => {
        i18n.global.locale.value = 'zh'
        expect(errorMessage(null)).toBe('没有成功，请再试一次')
        expect(errorMessage('已有文字')).toBe('已有文字')
    })
})
