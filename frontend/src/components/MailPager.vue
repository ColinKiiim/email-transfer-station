<script setup>
// The range label and the previous/next pair: list pages in both inboxes, and
// the reader's newer/older mail.
defineProps({
  label: { type: String, default: '' },
  prevLabel: { type: String, required: true },
  nextLabel: { type: String, required: true },
  canPrev: { type: Boolean, default: false },
  canNext: { type: Boolean, default: false },
})
defineEmits(['prev', 'next'])
</script>

<template>
  <div class="mail-pager" role="group">
    <span v-if="label" class="mail-pager-range">{{ label }}</span>
    <button type="button" class="mail-pager-btn hit-44" :aria-label="prevLabel" :title="prevLabel"
      :disabled="!canPrev" @click="$emit('prev')">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
    </button>
    <button type="button" class="mail-pager-btn hit-44" :aria-label="nextLabel" :title="nextLabel"
      :disabled="!canNext" @click="$emit('next')">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
    </button>
  </div>
</template>

<style scoped>
.mail-pager {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
}

.mail-pager-range {
  margin-right: 6px;
  color: var(--ets-text-muted);
  font-size: var(--text-subheadline);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  user-select: none;
}

.mail-pager-btn {
  display: grid;
  /* The admin host gives every button min-height: 36px. */
  min-height: 0;
  flex-shrink: 0;
  place-items: center;
  width: var(--ets-control-sm);
  height: var(--ets-control-sm);
  padding: 0;
  border: 0;
  border-radius: var(--ets-radius-sm);
  background: transparent;
  color: var(--ets-text-muted);
  cursor: pointer;
}

.mail-pager-btn svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

@media (hover: hover) and (pointer: fine) {
  .mail-pager-btn:hover:not(:disabled) {
    background: var(--ets-hover);
    color: var(--ets-text);
  }
}

.mail-pager-btn:focus-visible {
  outline: 2px solid var(--ets-focus-ring);
  outline-offset: 1px;
}

.mail-pager-btn:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
