<script setup>
import { ref } from 'vue'
import { useScopedI18n } from '@/i18n/app'
import { menuPositionFor, useDismissable } from '@/utils/dismissable'

// The "More" button at the end of a table row and the menu it opens.
// items: [{ label, run, disabled?, danger? }]; the caller leaves out items that do not apply.
defineProps({
    items: { type: Array, required: true },
})

const { t } = useScopedI18n('admin.resource')

const root = ref(null)
const open = ref(false)
// Rows can sit in a table that scrolls sideways, so the menu is drawn fixed next to its trigger.
const menuStyle = ref({})

const toggle = (event) => {
    menuStyle.value = menuPositionFor(event.currentTarget)
    open.value = !open.value
}

const choose = (item) => {
    open.value = false
    item.run()
}

useDismissable(() => open.value, {
    contains: (target) => Boolean(root.value?.contains(target)),
    close: () => { open.value = false },
    closeOnScroll: true,
})
</script>

<template>
    <div ref="root" class="action-dropdown" :class="{ 'is-open': open }">
        <button class="btn-action btn-action-more" type="button"
            :aria-expanded="open ? 'true' : 'false'"
            aria-haspopup="menu"
            :aria-label="t('moreActions')"
            :title="t('moreActions')"
            @click="toggle">
            {{ t('more') }}
            <span class="dropdown-arrow" aria-hidden="true">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </span>
        </button>
        <div v-show="open" class="action-dropdown-menu" role="menu" :style="menuStyle" :aria-label="t('moreActions')">
            <button v-for="item in items" :key="item.label" class="action-menu-item" :class="{ danger: item.danger }"
                role="menuitem" type="button" :disabled="item.disabled" @click="choose(item)">
                {{ item.label }}
            </button>
        </div>
    </div>
</template>
