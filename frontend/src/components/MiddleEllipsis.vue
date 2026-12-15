<script setup>
import { computed } from 'vue'

// Long text loses its middle and keeps its last few characters (ui-defaults), so
// addresses on one domain still differ at the start and show where they end.
const TAIL = 10

const props = defineProps({
  text: { type: String, default: '' },
})

const parts = computed(() => (props.text.length > TAIL * 2
  ? [props.text.slice(0, -TAIL), props.text.slice(-TAIL)]
  : [props.text, '']))
</script>

<template>
  <span class="middle-ellipsis" :title="text"><span class="middle-ellipsis-head">{{ parts[0] }}</span><span
      class="middle-ellipsis-tail">{{ parts[1] }}</span></span>
</template>

<style scoped>
.middle-ellipsis {
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  vertical-align: bottom;
}

.middle-ellipsis-head {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.middle-ellipsis-tail {
  flex: none;
  white-space: nowrap;
}
</style>
