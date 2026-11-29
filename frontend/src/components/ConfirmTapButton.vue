<script setup>
import { computed, useAttrs } from 'vue'

import { useConfirmTap } from '@/utils/confirm-dialog'

// Press once to arm (the button turns solid red and names the action), press again to run.
defineOptions({ inheritAttrs: false })

defineProps({
  label: { type: String, required: true },
  armedLabel: { type: String, required: true },
})
const emit = defineEmits(['confirm'])
const attrs = useAttrs()
const { isArmed, tap } = useConfirmTap()

const buttonProps = computed(() => {
  if (!isArmed(true)) return attrs
  const { tertiary, secondary, quaternary, ghost, text, ...rest } = attrs
  return { ...rest, type: 'error' }
})
</script>

<template>
  <n-button v-bind="buttonProps" :data-confirm-armed="isArmed(true) ? 'true' : 'false'"
    @click="tap(true, () => emit('confirm'))">
    {{ isArmed(true) ? armedLabel : label }}
  </n-button>
</template>
