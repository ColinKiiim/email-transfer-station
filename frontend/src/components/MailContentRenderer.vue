<script setup>
import { useCopyText } from '@/utils/clipboard'
import { computed, onBeforeUnmount, ref, watch } from "vue";
import { useScopedI18n } from '@/i18n/app'
import { AttachFileRound, CloseRound, CloudDownloadRound, DeleteOutlineRound, ReplyFilled, ForwardFilled, FullscreenRound } from '@vicons/material'
import ShadowHtmlComponent from "./ShadowHtmlComponent.vue";
import AiExtractInfo from "./AiExtractInfo.vue";
import { getDownloadEmlUrl } from '../utils/email-parser';
import { utcToLocalDate } from '../utils';
import { useGlobalState } from '../store';
import { sanitizeMailHtml } from '../security/safe-html';
import { useConfirmTap } from '@/utils/confirm-dialog'

const { preferShowTextMail, isDark } = useGlobalState();

const { t } = useScopedI18n('components.MailContentRenderer')
const { t: tCommon } = useScopedI18n('common')
const deleteTap = useConfirmTap()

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
const attachmentLoading = ref(false);
const showFullscreen = ref(false);
// Full screen always shows the sender card and actions, whatever the host hides inline.
const metaVisible = computed(() => props.showMetaBar || showFullscreen.value)
const actionsVisible = computed(() => showFullscreen.value || (props.showActions === null ? props.showMetaBar : props.showActions))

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

const copyText = useCopyText()
const copyRecipientAddress = () => copyText(String(props.mail.address || '').trim())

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
  attachmentLoading.value = true;
  try {
    await props.onSaveToS3(filename, blob);
  } finally {
    attachmentLoading.value = false;
  }
};
</script>

<template>
  <!-- Full screen moves this same view onto the page body instead of rendering a second copy. -->
  <Teleport to="body" :disabled="!showFullscreen">
  <div class="mail-content-renderer" :class="{ 'is-fullscreen': showFullscreen }"
    :role="showFullscreen ? 'dialog' : undefined" :aria-modal="showFullscreen ? 'true' : undefined"
    :aria-label="showFullscreen ? mail.subject : undefined">
    <div v-if="showFullscreen" class="fullscreen-bar">
      <strong class="fullscreen-title">{{ mail.subject }}</strong>
      <n-button quaternary circle size="small" :aria-label="t('exitFullscreen')" :title="t('exitFullscreen')"
        @click="showFullscreen = false">
        <template #icon>
          <n-icon :component="CloseRound" />
        </template>
      </n-button>
    </div>
    <!-- Gmail-Style Sender Card & Action Toolbar -->
    <div v-if="metaVisible || actionsVisible" class="mail-header-card" :class="{ 'is-actions-only': !metaVisible }">
      <div v-if="metaVisible" class="mail-sender-profile">
        <div class="sender-avatar">
          {{ getSenderInitial(mail.source) }}
        </div>
        <div class="sender-details">
          <div class="sender-headline">
            <strong class="sender-name">{{ mail.source }}</strong>
            <time class="sender-timestamp">{{ utcToLocalDate(mail.created_at) }}</time>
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
            :href="downloadUrl" :aria-label="t('downloadMail')" :title="t('downloadMail')">
            <template #icon>
              <n-icon :component="CloudDownloadRound" />
            </template>
          </n-button>
        </div>

        <div class="action-group-secondary">
          <n-button v-if="hasHtmlMessage && textMessage" size="small" tertiary
            @click="showTextMail = !showTextMail">
            {{ showTextMail ? t('showHtmlMail') : t('showTextMail') }}
          </n-button>
          <n-button v-if="!showFullscreen" size="small" tertiary :aria-label="t('fullscreen')" :title="t('fullscreen')"
            @click="showFullscreen = true">
            <template #icon>
              <n-icon :component="FullscreenRound" />
            </template>
          </n-button>
          <n-button v-if="enableUserDeleteEmail && !showFullscreen" :tertiary="!deleteTap.isArmed('mail')" type="error" size="small"
            :aria-label="deleteTap.isArmed('mail') ? tCommon('confirmDelete') : tCommon('delete')" :title="tCommon('delete')"
            :data-confirm-armed="deleteTap.isArmed('mail') ? 'true' : 'false'" @click="deleteTap.tap('mail', handleDelete)">
            <template v-if="!deleteTap.isArmed('mail')" #icon>
              <n-icon :component="DeleteOutlineRound" />
            </template>
            <template v-if="deleteTap.isArmed('mail')">{{ tCommon('confirmDelete') }}</template>
          </n-button>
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
      <ShadowHtmlComponent v-else :key="mail.id" :htmlContent="safeMessage" :isDark="isDark" class="mail-html" />
    </div>

    <!-- The admin reader lists the id in its own details. -->
    <details v-if="mail.id && (showActions ?? showMetaBar)" class="mail-tech-info">
      <summary>{{ t('technicalInfo') }}</summary>
      <dl>
        <dt>{{ t('mailId') }}</dt>
        <dd>{{ mail.id }}</dd>
      </dl>
    </details>
  </div>
  </Teleport>

  <!-- 附件模态框 -->
  <n-modal v-model:show="showAttachments" preset="dialog">
    <template #header>
      <div>{{ t('attachments') }}</div>
    </template>
    <n-spin v-model:show="attachmentLoading">
      <n-list hoverable clickable>
        <n-list-item v-for="row in curAttachments" v-bind:key="row.id">
          <n-thing class="center" :title="row.filename">
            <template #description>
              <n-space>
                <n-tag type="info">
                  {{ row.size }}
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
  background: var(--ets-fill);
  color: var(--ets-text-on-accent);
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

.mail-html {
  width: 100%;
  height: 100%;
}

.center {
  text-align: center;
}

.mail-content-renderer.is-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 2000;
  overflow: auto;
  padding: var(--ets-safe-top) 24px calc(24px + var(--ets-safe-bottom));
  background: var(--ets-bg);
  color: var(--ets-text);
}

.fullscreen-bar {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 52px;
  background: var(--ets-bg);
  border-bottom: 1px solid var(--ets-border);
}

.fullscreen-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-headline);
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
