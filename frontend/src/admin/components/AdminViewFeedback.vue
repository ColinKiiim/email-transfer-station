<script setup>
import { computed } from 'vue'
import { useScopedI18n } from '@/i18n/app'

const { t } = useScopedI18n('admin.workspace')

const props = defineProps({
    syncing: { type: Boolean, default: false },
    errors: { type: Array, default: () => [] },
    showErrors: { type: Boolean, default: false },
})

defineEmits(['retry'])

// Entries are recorded as "<source>: <message>"; the source is only for routing them to a view.
const visibleErrors = computed(() => [...new Set(props.errors.map((item) => String(item).replace(/^[a-z ]+:\s*/, '')))].slice(0, 2))
</script>

<template>
    <span class="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {{ syncing ? t('syncing') : t('synced') }}
    </span>
    <div v-if="errors.length && showErrors" class="notice warn" role="alert"
        aria-live="assertive" aria-atomic="true">
        <strong>{{ t('loadFailed') }}</strong>
        <span>{{ visibleErrors.join('；') }}</span>
        <button class="btn" type="button" :disabled="syncing" @click="$emit('retry')">
            {{ syncing ? t('retrying') : t('retry') }}
        </button>
    </div>
</template>
