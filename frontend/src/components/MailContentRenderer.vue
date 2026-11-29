<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useScopedI18n } from '@/i18n/app'
import { useMessage } from 'naive-ui'
import { AttachFileRound, CloudDownloadRound, ReplyFilled, ForwardFilled, FullscreenRound } from '@vicons/material'
import ShadowHtmlComponent from "./ShadowHtmlComponent.vue";
import AiExtractInfo from "./AiExtractInfo.vue";
import { getDownloadEmlUrl } from '../utils/email-parser';
import { utcToLocalDate } from '../utils';
import { useGlobalState } from '../store';
import { sanitizeMailHtml } from '../security/safe-html';
import { deleteMailAfterConfirm } from '@/utils/confirm-dialog'

const { preferShowTextMail, useIframeShowMail, useUTCDate, isDark } = useGlobalState();

const { t } = useScopedI18n('components.MailContentRenderer')
const message = useMessage()

const props = defineProps({
  mail: {
    type: Object,
    required: true
  },
  showEMailTo: {
    type: Boolean,
    default: true
  },
  showMetaBar: {
    type: Boolean,
    default: true
  },
  // Action row (reply, attachments, download, plain text, full screen).
  // Follows showMetaBar unless set, so a host with its own sender card keeps the actions.
  showActions: {
    type: Boolean,
    default: null
  },
  enableUserDeleteEmail: {
    type: Boolean,
    default: false
  },
  showReply: {
    type: Boolean,
    default: false
  },
  showSaveS3: {
    type: Boolean,
    default: false
  },
  onDelete: {
    type: Function,
    default: () => { }
  },
  onReply: {
    type: Function,
    default: () => { }
  },
  onForward: {
    type: Function,
    default: () => { }
  },
  onSaveToS3: {
    type: Function,
    default: () => { }
  }
})

const actionsVisible = computed(() => (props.showActions === null ? props.showMetaBar : props.showActions))

const getSenderInitial = (sender) => {
  if (!sender) return '@'
  const clean = String(sender).replace(/^["'<]|["'>]$/g, '').trim()
  const first = clean.charAt(0)
  return first.toUpperCase() || '@'
}

const downloadUrl = ref('')
watch(
  () => props.mail?.raw,
  (raw) => {
    if (downloadUrl.value) URL.revokeObjectURL(downloadUrl.value)
    downloadUrl.value = raw ? getDownloadEmlUrl(raw) : ''
  },
  { immediate: true },
)

const showTextMail = ref(preferShowTextMail.value);
const showAttachments = ref(false);
const curAttachments = ref([]);
const attachmentLoding = ref(false);
const showFullscreen = ref(false);

const handleFullscreenKeydown = (event) => {
  if (event.key === 'Escape' || event.key === 'Esc') {
    showFullscreen.value = false;
  }
};

watch(showFullscreen, (isOpen) => {
  if (typeof window === 'undefined') return;
  if (isOpen) {
    window.addEventListener('keydown', handleFullscreenKeydown);
  } else {
    window.removeEventListener('keydown', handleFullscreenKeydown);
  }
});

onBeforeUnmount(() => {
  if (downloadUrl.value) URL.revokeObjectURL(downloadUrl.value);
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', handleFullscreenKeydown);
  }
});

const safeMessage = computed(() => sanitizeMailHtml(props.mail.message));
const iframeRenderGuardStyle = computed(() => `<style>
  html, body {
    margin: 0;
    max-width: 100%;
    background-color: ${isDark.value ? '#1e2129' : '#ffffff'};
    color: ${isDark.value ? '#e6edf3' : '#202124'};
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.6;
  }
  *, *::before, *::after {
    box-sizing: border-box;
  }
  img {
    max-width: 100% !important;
    height: auto !important;
    object-fit: contain !important;
  }
  table {
    max-width: 100% !important;
  }
  pre, code {
    white-space: pre-wrap;
    overflow-wrap: break-word;
  }
  a {
    color: ${isDark.value ? '#60a5fa' : '#2563eb'};
    max-width: 100%;
    overflow-wrap: break-word;
    word-break: normal;
  }
</style>`);
const iframeMessage = computed(() => `${safeMessage.value}${iframeRenderGuardStyle.value}`);
const hasHtmlMessage = computed(() => !!props.mail.messageIsHtml && safeMessage.value.trim().length > 0);
const textMessage = computed(() => String(
  props.mail.text || (!props.mail.messageIsHtml ? props.mail.message : '') || ''
));
const hasTextMessage = computed(() => textMessage.value.trim().length > 0);
const showPlainText = computed(() => !props.mail.parseFailed && (
  (showTextMail.value && hasTextMessage.value) || !hasHtmlMessage.value
));

const handleDelete = () => {
  props.onDelete();
};

const copyRecipientAddress = async () => {
  const address = String(props.mail.address || '').trim()
  if (!address || !navigator.clipboard?.writeText) {
    message.error(t('copyFailed'))
    return
  }
  try {
    await navigator.clipboard.writeText(address)
    message.success(t('copySuccess'))
  } catch (error) {
    message.error(error?.message || t('copyFailed'))
  }
}

const handleViewAttachments = () => {
  curAttachments.value = props.mail.attachments;
  showAttachments.value = true;
};

const handleReply = () => {
  props.onReply();
};

const handleForward = () => {
  props.onForward();
};

const handleSaveToS3 = async (filename, blob) => {
  attachmentLoding.value = true;
  try {
    await props.onSaveToS3(filename, blob);
  } finally {
    attachmentLoding.value = false;
  }
};
</script>

<template>
  <div class="mail-content-renderer">
    <!-- Gmail-Style Sender Card & Action Toolbar -->
    <div v-if="showMetaBar || actionsVisible" class="mail-header-card" :class="{ 'is-actions-only': !showMetaBar }">
      <div v-if="showMetaBar" class="mail-sender-profile">
        <div class="sender-avatar">
          {{ getSenderInitial(mail.source) }}
        </div>
        <div class="sender-details">
          <div class="sender-headline">
            <strong class="sender-name">{{ mail.source }}</strong>
            <time class="sender-timestamp">{{ utcToLocalDate(mail.created_at, useUTCDate) }}</time>
          </div>
          <div v-if="showEMailTo" class="recipient-line">
            <span class="recipient-label">{{ t('recipient') }}:</span>
            <span class="recipient-address">{{ mail.address }}</span>
            <button type="button" class="mail-copy-button" :aria-label="t('copyRecipient')"
              :title="t('copyRecipient')" @click.stop="copyRecipientAddress">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <!-- Action Toolbar -->
      <div v-if="actionsVisible" class="mail-action-toolbar">
        <div class="action-group-main">
          <n-button v-if="showReply" size="small" tertiary type="primary" @click="handleReply">
            <template #icon>
              <n-icon :component="ReplyFilled" />
            </template>
            {{ t('reply') }}
          </n-button>
          <n-button v-if="showReply" size="small" tertiary type="primary" @click="handleForward">
            <template #icon>
              <n-icon :component="ForwardFilled" />
            </template>
            {{ t('forward') }}
          </n-button>
          <n-button v-if="mail.attachments && mail.attachments.length > 0" size="small" tertiary type="info"
            @click="handleViewAttachments">
            <template #icon>
              <n-icon :component="AttachFileRound" />
            </template>
            {{ t('attachments') }} ({{ mail.attachments.length }})
          </n-button>
          <n-button tag="a" target="_blank" tertiary type="info" size="small" :download="mail.id + '.eml'"
            :href="downloadUrl">
            <template #icon>
              <n-icon :component="CloudDownloadRound" />
            </template>
            {{ t('downloadMail') }}
          </n-button>
        </div>

        <div class="action-group-secondary">
          <n-button v-if="hasHtmlMessage && textMessage" size="small" tertiary
            @click="showTextMail = !showTextMail">
            {{ showTextMail ? t('showHtmlMail') : t('showTextMail') }}
          </n-button>
          <n-button size="small" tertiary @click="showFullscreen = true">
            <template #icon>
              <n-icon :component="FullscreenRound" />
            </template>
            {{ t('fullscreen') }}
          </n-button>
          <n-button v-if="enableUserDeleteEmail" tertiary type="error" size="small" @click="deleteMailAfterConfirm(handleDelete)">{{ t('delete') }}</n-button>
        </div>
      </div>
    </div>

    <!-- AI 提取信息 -->
    <AiExtractInfo :metadata="mail.metadata" />

    <!-- 邮件正文 -->
    <div class="mail-content" :class="{ 'dark-mode': isDark }">
      <n-alert v-if="mail.parseFailed" type="warning" :bordered="false" class="mail-render-alert">
        {{ t('parseFailed') }}
      </n-alert>
      <pre v-if="showPlainText" class="mail-text">{{ textMessage }}</pre>
      <iframe v-else-if="useIframeShowMail" :srcdoc="iframeMessage" class="mail-iframe" sandbox=""
        referrerpolicy="no-referrer">
      </iframe>
      <ShadowHtmlComponent v-else :key="mail.id" :htmlContent="safeMessage" :isDark="isDark" class="mail-html" />
    </div>

    <details v-if="mail.id" class="mail-tech-info">
      <summary>{{ t('technicalInfo') }}</summary>
      <dl>
        <dt>{{ t('mailId') }}</dt>
        <dd>{{ mail.id }}</dd>
      </dl>
    </details>
  </div>

  <!-- 全屏抽屉 -->
  <n-drawer v-model:show="showFullscreen" width="100%" placement="top" :trap-focus="false" :block-scroll="false"
    :close-on-esc="true" @esc="showFullscreen = false" style="height: 100vh;">
    <n-drawer-content :title="mail.subject" closable @close="showFullscreen = false">
      <div class="fullscreen-drawer-body">
        <div class="mail-header-card fullscreen-header-card">
          <div class="mail-sender-profile">
            <div class="sender-avatar">
              {{ getSenderInitial(mail.source) }}
            </div>
            <div class="sender-details">
              <div class="sender-headline">
                <strong class="sender-name">{{ mail.source }}</strong>
                <time class="sender-timestamp">{{ utcToLocalDate(mail.created_at, useUTCDate) }}</time>
                  </div>
              <div v-if="showEMailTo" class="recipient-line">
                <span class="recipient-label">{{ t('recipient') }}:</span>
                <span class="recipient-address">{{ mail.address }}</span>
                <button type="button" class="mail-copy-button" :aria-label="t('copyRecipient')"
                  :title="t('copyRecipient')" @click.stop="copyRecipientAddress">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div class="mail-action-toolbar">
            <div class="action-group-main">
              <n-button v-if="showReply" size="small" tertiary type="primary" @click="handleReply">
                <template #icon>
                  <n-icon :component="ReplyFilled" />
                </template>
                {{ t('reply') }}
              </n-button>
              <n-button v-if="showReply" size="small" tertiary type="primary" @click="handleForward">
                <template #icon>
                  <n-icon :component="ForwardFilled" />
                </template>
                {{ t('forward') }}
              </n-button>
              <n-button v-if="mail.attachments && mail.attachments.length > 0" size="small" tertiary type="info"
                @click="handleViewAttachments">
                <template #icon>
                  <n-icon :component="AttachFileRound" />
                </template>
                {{ t('attachments') }} ({{ mail.attachments.length }})
              </n-button>
              <n-button tag="a" target="_blank" tertiary type="info" size="small" :download="mail.id + '.eml'"
                :href="downloadUrl">
                <template #icon>
                  <n-icon :component="CloudDownloadRound" />
                </template>
                {{ t('downloadMail') }}
              </n-button>
            </div>

            <div class="action-group-secondary">
              <n-button v-if="hasHtmlMessage && textMessage" size="small" tertiary
                @click="showTextMail = !showTextMail">
                {{ showTextMail ? t('showHtmlMail') : t('showTextMail') }}
              </n-button>
            </div>
          </div>
        </div>

        <div class="fullscreen-mail-content" :class="{ 'dark-mode': isDark }">
          <n-alert v-if="mail.parseFailed" type="warning" :bordered="false" class="mail-render-alert">
            {{ t('parseFailed') }}
          </n-alert>
          <pre v-if="showPlainText" class="mail-text">{{ textMessage }}</pre>
          <iframe v-else-if="useIframeShowMail" :srcdoc="iframeMessage" class="mail-iframe" sandbox=""
            referrerpolicy="no-referrer">
          </iframe>
          <ShadowHtmlComponent v-else :key="mail.id" :htmlContent="safeMessage" :isDark="isDark" class="mail-html" />
        </div>
      </div>
    </n-drawer-content>
  </n-drawer>

  <!-- 附件模态框 -->
  <n-modal v-model:show="showAttachments" preset="dialog" title="Dialog">
    <template #header>
      <div>{{ t('attachments') }}</div>
    </template>
    <n-spin v-model:show="attachmentLoding">
      <n-list hoverable clickable>
        <n-list-item v-for="row in curAttachments" v-bind:key="row.id">
          <n-thing class="center" :title="row.filename">
            <template #description>
              <n-space>
                <n-tag type="info">
                  Size: {{ row.size }}
                </n-tag>
                <n-button v-if="showSaveS3" @click="handleSaveToS3(row.filename, row.blob)" ghost type="info"
                  size="small">
                  {{ t('saveToS3') }}
                </n-button>
              </n-space>
            </template>
          </n-thing>
          <template #suffix>
            <n-button tag="a" target="_blank" tertiary type="info" size="small" :download="row.filename"
              :href="row.url">
              <n-icon :component="CloudDownloadRound" />
            </n-button>
          </template>
        </n-list-item>
      </n-list>
    </n-spin>
  </n-modal>
</template>

<style scoped>
.mail-content-renderer {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mail-header-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mail-sender-profile {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.sender-avatar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--ets-brand);
  color: var(--ets-brand-contrast);
  font-weight: 600;
  font-size: var(--text-title3);
  display: flex;
  align-items: center;
  justify-content: center;
}

.sender-details {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sender-headline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.sender-name {
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--ets-text);
  word-break: break-all;
}

.sender-timestamp {
  font-size: var(--text-subheadline);
  color: var(--ets-text-muted);
  font-variant-numeric: tabular-nums;
}

.mail-tech-info {
  margin-top: 12px;
  color: var(--ets-text-muted, #94a3b8);
  font-size: 12px;
}

.mail-tech-info summary {
  cursor: pointer;
  width: fit-content;
}

.mail-tech-info dl {
  display: flex;
  gap: 8px;
  margin: 6px 0 0;
}

.mail-tech-info dd {
  margin: 0;
  font-family: var(--ets-font-mono, monospace);
  user-select: all;
}

.recipient-line {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-subheadline);
  color: var(--ets-text-muted);
  flex-wrap: wrap;
}

.recipient-label {
  font-weight: 500;
}

.recipient-address {
  color: var(--ets-text);
  word-break: break-all;
}

.mail-copy-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 4px;
  padding: 0;
  background: transparent;
  color: var(--ets-text-muted, #94a3b8);
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease, box-shadow 120ms ease, opacity 120ms ease, transform 120ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .mail-copy-button:hover {
    background: var(--ets-hover);
    color: var(--ets-brand);
  }
}

.mail-copy-button svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
}

.mail-action-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.action-group-main,
.action-group-secondary {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.mail-content {
  margin-top: 4px;
  flex: 1;
}

.mail-render-alert {
  margin-bottom: 10px;
}

/* Plain-text mail sits on the same paper as HTML mail. */
.mail-text {
  white-space: pre-wrap;
  overflow-wrap: break-word;
  word-break: break-word;
  margin: 0;
  padding: 20px 24px;
  border-radius: 10px;
  background: var(--ets-mail-canvas);
  color: var(--ets-mail-text);
  font-family: inherit;
  font-size: var(--text-body);
  line-height: 1.6;
}

.mail-iframe {
  width: 100%;
  height: 100%;
  border: none;
  min-height: 400px;
}

.mail-iframe {
  border-radius: 10px;
  background-color: var(--ets-mail-canvas);
}

.mail-html {
  width: 100%;
  height: 100%;
}

.center {
  text-align: center;
}

.fullscreen-drawer-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.fullscreen-header-card {
  margin-bottom: 4px;
}

.fullscreen-mail-content {
  height: calc(100vh - 220px);
  overflow: auto;
}

.fullscreen-mail-content .mail-iframe {
  min-height: calc(100vh - 220px);
}

@media (max-width: 640px) {
  .mail-action-toolbar {
    flex-direction: column;
    align-items: stretch;
  }

  .action-group-main,
  .action-group-secondary {
    justify-content: flex-start;
  }
}
</style>
