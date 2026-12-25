<script setup>
import { computed, ref } from 'vue'

import { useScopedI18n } from '@/i18n/app'
import { useConfirmTap } from '@/utils/confirm-dialog'
import { useDismissable } from '@/utils/dismissable'
import { dragSheetToClose } from '@/utils/sheet-drag'

// The avatar and everything behind it: a menu under it, or a bottom sheet on phones.
const props = defineProps({
  name: { type: String, required: true },
  // [{ title?, note?, items: [{ id, label }] }]
  sections: { type: Array, required: true },
})
const emit = defineEmits(['select', 'sign-out'])

const { t } = useScopedI18n('components.AccountMenu')
const { t: tc } = useScopedI18n('utils.confirm')
const open = ref(false)
const root = ref(null)
const signOutTap = useConfirmTap()
const initial = computed(() => (props.name[0] || '@').toUpperCase())

const close = () => { open.value = false }
useDismissable(() => open.value, {
  contains: (target) => Boolean(root.value?.contains(target)) && !target.classList.contains('account-scrim'),
  close,
})

const select = (id) => {
  close()
  emit('select', id)
}
</script>

<template>
  <div ref="root" class="account-menu">
    <button type="button" class="account-avatar hit-44" :aria-expanded="open.toString()" aria-haspopup="menu"
      :aria-label="t('open', { name })" :title="name" @click="open = !open">{{ initial }}</button>
    <Transition name="account-fade">
      <div v-if="open" class="account-scrim" @click="close"></div>
    </Transition>
    <Transition name="account-panel">
      <div v-if="open" class="account-panel" role="menu" data-sheet>
        <div class="account-grabber" aria-hidden="true" @pointerdown="dragSheetToClose($event, close)"></div>
        <section v-for="(section, index) in sections" :key="index">
          <h2 v-if="section.title" class="account-title" :title="section.title">{{ section.title }}</h2>
          <p v-if="section.note" class="account-note">{{ section.note }}</p>
          <button v-for="item in section.items" :key="item.id" type="button" class="account-item" role="menuitem"
            @click="select(item.id)">{{ item.label }}</button>
        </section>
        <button type="button" class="account-item is-sign-out" role="menuitem"
          :class="{ 'is-armed': signOutTap.isArmed(true) }"
          :data-confirm-armed="signOutTap.isArmed(true) ? 'true' : 'false'"
          @click="signOutTap.tap(true, () => emit('sign-out'))">
          {{ signOutTap.isArmed(true) ? tc('confirmLogout') : tc('signOut') }}
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.account-menu {
  position: relative;
  display: inline-flex;
}

.account-avatar {
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  padding: 0;
  background: var(--ets-fill);
  color: var(--ets-text-on-accent);
  font: 600 15px/1 var(--ets-font-ui);
  cursor: pointer;
  user-select: none;
}

.account-scrim,
.account-grabber {
  display: none;
}

.account-panel {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 80;
  box-sizing: border-box;
  width: 280px;
  max-height: calc(100dvh - 80px);
  overflow-y: auto;
  border-radius: 14px;
  padding: 8px;
  background: var(--ets-bg-elevated);
  box-shadow: var(--ets-shadow-overlay);
  text-align: left;
  user-select: none;
}

.account-panel section + section,
.is-sign-out {
  margin-top: 8px;
}

.account-title,
.account-note {
  margin: 0;
  overflow: hidden;
  padding: 0 12px;
  color: var(--ets-text-muted);
  font-size: 13px;
  font-weight: 400;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-title {
  padding-top: 6px;
  font-weight: 600;
}

.account-item {
  display: block;
  width: 100%;
  min-height: 36px;
  border: 0;
  border-radius: 8px;
  padding: 0 12px;
  background: transparent;
  color: var(--ets-text);
  font: 14px/20px var(--ets-font-ui);
  text-align: left;
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  .account-item:hover {
    background: var(--ets-hover);
  }
}

.account-item:active {
  background: var(--ets-hover);
}

.account-item.is-sign-out {
  color: var(--ets-danger);
}

.account-item.is-armed {
  background: var(--ets-danger);
  color: var(--ets-text-on-accent);
}

.account-panel-enter-active,
.account-panel-leave-active,
.account-fade-enter-active,
.account-fade-leave-active {
  transition: opacity var(--ets-motion-fast) ease, transform var(--ets-motion-fast) ease;
  transform-origin: top right;
}

.account-panel-enter-from,
.account-panel-leave-to {
  opacity: 0;
  transform: scale(0.96);
}

.account-fade-enter-from,
.account-fade-leave-to {
  opacity: 0;
}

@media (pointer: coarse) {
  .account-item {
    min-height: 44px;
    font-size: 16px;
  }
}

@media (max-width: 760px) {
  .account-scrim {
    position: fixed;
    inset: 0;
    z-index: 79;
    display: block;
    background: var(--ets-scrim);
  }

  .account-panel {
    position: fixed;
    inset: auto 0 0;
    width: 100%;
    max-height: 86dvh;
    border-radius: 20px 20px 0 0;
    padding: 0 8px calc(16px + var(--ets-safe-bottom));
    overscroll-behavior: contain;
    transition: transform var(--ets-motion-base) var(--ets-motion-ease);
  }

  .account-panel-enter-from,
  .account-panel-leave-to {
    opacity: 1;
    transform: translateY(100%);
  }

  .account-grabber {
    display: grid;
    place-items: center;
    height: 24px;
    touch-action: none;
  }

  .account-grabber::before {
    width: 36px;
    height: 5px;
    border-radius: 999px;
    background: var(--ets-border-strong);
    content: "";
  }

  .account-title,
  .account-note {
    font-size: 14px;
    line-height: 20px;
  }
}
</style>
