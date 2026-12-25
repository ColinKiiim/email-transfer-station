<script setup>
import { useToast } from '@/utils/toast'
import { errorMessage } from '../../utils/api-error'
import '@wangeditor/editor/dist/css/style.css'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import { useScopedI18n } from '@/i18n/app'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import AdminContact from '../common/AdminContact.vue'
import ShadowHtmlComponent from '../../components/ShadowHtmlComponent.vue'

import { useGlobalState } from '../../store'
import { api } from '../../api'
import { sanitizeMailHtml } from '../../security/safe-html'
import { useMailbox } from '../../utils/mailbox'

const emit = defineEmits(['sent'])
const message = useToast()
const isPreview = ref(false)
const editorRef = shallowRef()
const sending = ref(false)
const validationErrors = ref({
    toMail: false,
    subject: false,
    content: false,
})

const { sendMailModel } = useGlobalState()
const { addresses, box, jwtFor } = useMailbox()

const { t } = useScopedI18n('views.index.SendMail')

// The sender has its own credential here, so another tab opening another address cannot change it.
const sender = computed({
    get: () => [sendMailModel.value.from, box.value, addresses.value[0]?.address]
        .find((address) => addresses.value.some((row) => row.address === address)) || '',
    set: (address) => { sendMailModel.value.from = address },
})
const senderJwt = ref('')
// null while the sender's allowance is being asked for.
const balance = ref(null)
const loadSender = async () => {
    const address = sender.value
    balance.value = null
    if (!address) return
    try {
        const credential = await jwtFor(address)
        const res = await api.fetch('/api/settings', { jwt: credential })
        if (sender.value !== address) return
        senderJwt.value = credential
        balance.value = Number(res.send_balance) || 0
    } catch (error) {
        message.error(errorMessage(error))
    }
}
watch(sender, loadSender, { immediate: true })

const contentTypes = [
    { label: t('text'), value: 'text' },
    { label: t('html'), value: 'html' },
    { label: t('rich text'), value: 'rich' },
]

const normalizeSendMailText = (content) => {
    return content
        .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
}

const hasSendMailContent = (content, contentType) => {
    if (typeof content !== 'string' || !content) {
        return false
    }

    if (contentType === 'text') {
        return normalizeSendMailText(content).length > 0
    }

    const container = document.createElement('div')
    container.innerHTML = sanitizeMailHtml(content)
    container.querySelectorAll('script, style, noscript, template').forEach((node) => node.remove())

    const plainContent = normalizeSendMailText(container.textContent ?? '')
    if (plainContent.length > 0) {
        return true
    }

    return Boolean(container.querySelector('img, audio, video, iframe, svg, canvas, table'))
}

const send = async () => {
    if (sending.value) {
        return
    }

    validationErrors.value = {
        toMail: false,
        subject: false,
        content: false,
    }

    const subject = `${sendMailModel.value.subject ?? ''}`.trim()
    const toMail = `${sendMailModel.value.toMail ?? ''}`.trim()
    const content = `${sendMailModel.value.content ?? ''}`

    if (!toMail) {
        validationErrors.value.toMail = true
        message.error(t('toMailEmpty'))
        return
    }
    if (!subject) {
        validationErrors.value.subject = true
        message.error(t('subjectEmpty'))
        return
    }
    if (!hasSendMailContent(content, sendMailModel.value.contentType)) {
        validationErrors.value.content = true
        message.error(t('contentEmpty'))
        return
    }

    const payload = {
        from_name: sendMailModel.value.fromName,
        to_name: sendMailModel.value.toName,
        to_mail: toMail,
        subject,
        is_html: sendMailModel.value.contentType != 'text',
        content,
    }

    sending.value = true
    try {
        await api.fetch(`/api/send_mail`,
            {
                method: 'POST',
                jwt: senderJwt.value,
                body: JSON.stringify(payload)
            })
        sendMailModel.value = {
            from: "",
            fromName: "",
            toName: "",
            toMail: "",
            subject: "",
            contentType: 'text',
            content: "",
        }
        isPreview.value = false
        message.success(t("successSend"));
        emit('sent')
    } catch (error) {
        message.error(errorMessage(error));
    } finally {
        sending.value = false
    }
}

const requestAccess = async () => {
    try {
        await api.fetch(`/api/request_send_mail_access`,
            {
                method: 'POST',
                jwt: senderJwt.value,
                body: JSON.stringify({})
            }
        )
        message.success(t("success"))
        await loadSender();
    } catch (error) {
        message.error(errorMessage(error));
    }
}

const toolbarConfig = {
    excludeKeys: ["uploadVideo"]
}

const editorConfig = {
    MENU_CONF: {
        'uploadImage': {
            async customUpload() {
                message.error(t('tooLarge'))
            },
            maxFileSize: 1 * 1024 * 1024,
            base64LimitSize: 1 * 1024 * 1024,
        }
    }
}

onBeforeUnmount(() => {
    const editor = editorRef.value
    if (editor == null) return
    editor.destroy()
})

const handleCreated = (editor) => {
    editorRef.value = editor;
}

</script>

<template>
    <div class="sendmail-card">
        <n-form-item v-if="addresses.length > 1" :label="t('from')" label-placement="top">
            <n-select v-model:value="sender" :input-props="{ 'aria-label': t('from') }"
                :options="addresses.map((row) => ({ label: row.address, value: row.address }))" />
        </n-form-item>
        <n-skeleton v-if="balance === null" text :repeat="6" />
        <div v-else-if="balance <= 0">
            <n-alert type="warning" :show-icon="false" :bordered="false" class="sendmail-alert">
                <span>{{ t('noBalance') }}</span>
                <n-button type="primary" tertiary @click="requestAccess" size="small">{{ t('requestAccess') }}</n-button>
            </n-alert>
            <AdminContact />
        </div>
        <div v-else>
            <div class="sendmail-header">
                <n-tag type="info" size="small" round :bordered="false" class="balance-tag">
                    {{ t('send_balance', { count: balance }) }}
                </n-tag>
            </div>
            <div class="sendmail-form-wrap">
                <n-form :model="sendMailModel">
                    <n-form-item :label="t('fromName')" label-placement="top">
                        <n-input-group>
                            <n-input v-model:value="sendMailModel.fromName" />
                            <n-input v-if="addresses.length === 1" :value="sender" disabled />
                        </n-input-group>
                    </n-form-item>
                    <div class="recipient-grid">
                        <n-form-item :label="t('recipientName')" label-placement="top">
                            <n-input v-model:value="sendMailModel.toName" />
                        </n-form-item>
                        <n-form-item :label="t('recipientEmail')" label-placement="top">
                            <n-input v-model:value="sendMailModel.toMail" :status="validationErrors.toMail ? 'error' : undefined" @update:value="validationErrors.toMail = false" />
                        </n-form-item>
                    </div>
                    <n-form-item :label="t('subject')" label-placement="top">
                        <n-input v-model:value="sendMailModel.subject" :status="validationErrors.subject ? 'error' : undefined" @update:value="validationErrors.subject = false" />
                    </n-form-item>
                    <n-form-item :label="t('options')" label-placement="top">
                        <n-radio-group v-model:value="sendMailModel.contentType">
                            <n-radio-button v-for="option in contentTypes" :key="option.value" :value="option.value"
                                :label="option.label" />
                        </n-radio-group>
                        <n-button v-if="sendMailModel.contentType != 'text'" @click="isPreview = !isPreview"
                            style="margin-left: 10px;">
                            {{ isPreview ? t('edit') : t('preview') }}
                        </n-button>
                    </n-form-item>
                    <n-form-item :label="t('content')" label-placement="top">
                        <div v-if="isPreview" class="sendmail-preview-wrap">
                            <ShadowHtmlComponent :htmlContent="sendMailModel.content || ''" />
                        </div>
                        <div v-else-if="sendMailModel.contentType == 'rich'" class="wangeditor-container">
                            <Toolbar class="wangeditor-toolbar" :defaultConfig="toolbarConfig"
                                :editor="editorRef" mode="default" />
                            <Editor class="wangeditor-editor" style="height: 500px; overflow-y: hidden;" v-model="sendMailModel.content"
                                :defaultConfig="editorConfig" mode="default" @onCreated="handleCreated" />
                        </div>
                        <n-input v-else type="textarea" v-model:value="sendMailModel.content" :status="validationErrors.content ? 'error' : undefined" @update:value="validationErrors.content = false" :autosize="{
                            minRows: 4
                        }" />
                    </n-form-item>
                    <div class="sendmail-action-row">
                        <n-button type="primary" size="medium" :loading="sending" :disabled="sending" @click="send">{{ t('send') }}</n-button>
                    </div>
                </n-form>
            </div>
        </div>
    </div>
</template>

<style scoped>
.sendmail-card {
    background: var(--ets-surface-card);
    border-radius: var(--ets-radius-lg, 10px);
    padding: 24px;
    box-sizing: border-box;
    text-align: left;
}

.sendmail-header {
    margin-bottom: 18px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--ets-border);
}

.sendmail-alert {
    margin-bottom: 16px;
}

.wangeditor-container {
    border: 1px solid var(--ets-border);
    border-radius: 8px;
    overflow: hidden;
    background: var(--ets-surface);
    width: 100%;
}

.wangeditor-toolbar {
    border-bottom: 1px solid var(--ets-border);
    background: var(--ets-surface-alt) !important;
}

.wangeditor-toolbar :deep(.w-e-bar) {
    background: var(--ets-surface-alt) !important;
    color: var(--ets-text) !important;
}

.wangeditor-toolbar :deep(.w-e-bar-item button) {
    color: var(--ets-text) !important;
}

.wangeditor-editor {
    background: var(--ets-surface) !important;
    color: var(--ets-text) !important;
}

.wangeditor-editor :deep(.w-e-text-container) {
    background: var(--ets-surface) !important;
    color: var(--ets-text) !important;
}

.sendmail-preview-wrap {
    border: 1px solid var(--ets-border);
    border-radius: 8px;
    padding: 16px;
    background: var(--ets-surface-sunken);
    min-height: 200px;
    width: 100%;
    box-sizing: border-box;
}

.recipient-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
}

@media (max-width: 640px) {
    .recipient-grid {
        grid-template-columns: 1fr;
        gap: 0;
    }
}

.sendmail-action-row {
    margin-top: 16px;
    display: flex;
    justify-content: flex-end;
}
</style>
