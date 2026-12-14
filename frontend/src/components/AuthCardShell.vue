<script setup>
defineProps({
  title: {
    type: String,
    required: true,
  },
  titleId: {
    type: String,
    default: undefined,
  },
  description: {
    type: String,
    default: '',
  },
})
</script>

<template>
  <div class="auth-card-shell">
    <div class="auth-card">
      <header class="auth-card-header">
        <div class="auth-brand-badge">
          <slot name="badge">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6h16v12H4z" fill="none" stroke="currentColor" stroke-width="2" />
              <path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" />
            </svg>
          </slot>
        </div>
        <h1 :id="titleId" class="auth-title">{{ title }}</h1>
        <p v-if="description" class="auth-description">{{ description }}</p>
      </header>

      <div v-if="$slots.alert" class="auth-alert-wrap">
        <slot name="alert" />
      </div>

      <div class="auth-body">
        <slot />
      </div>

      <footer v-if="$slots.footer" class="auth-footer">
        <slot name="footer" />
      </footer>
    </div>
  </div>
</template>

<style scoped>
.auth-card-shell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  flex: 1;
  min-height: calc(100dvh - var(--ets-header-height, 56px));
  padding: 24px 16px;
  box-sizing: border-box;
}

.auth-card {
  width: min(100%, 420px);
  min-height: 440px;
  background: var(--ets-surface);
  border: 1px solid var(--ets-border);
  border-radius: var(--ets-radius-xl, 16px);
  box-shadow: var(--ets-shadow-overlay, 0 16px 36px rgba(0, 0, 0, 0.08));
  padding: 32px 28px;
  box-sizing: border-box;
  text-align: center;
  display: flex;
  flex-direction: column;
  transition: box-shadow var(--ets-motion-fast, 120ms) ease, border-color var(--ets-motion-fast, 120ms) ease;
}

.auth-card-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 20px;
}

.auth-brand-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: var(--ets-radius-md, 12px);
  background: linear-gradient(135deg, var(--ets-brand, #0f6cbd), #2563eb);
  color: #ffffff;
  margin-bottom: 14px;
  box-shadow: var(--ets-shadow-sm, 0 4px 12px rgba(15, 108, 189, 0.25));
  flex-shrink: 0;
}

.auth-brand-badge :deep(svg) {
  width: 24px;
  height: 24px;
}

.auth-title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.015em;
  color: var(--ets-text-strong);
}

.auth-description {
  margin: 6px 0 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ets-text-muted);
}

.auth-alert-wrap {
  margin-bottom: 16px;
  text-align: left;
}

.auth-body {
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  text-align: left;
}

/* Ensure any embedded Naive UI input in auth-card adheres to the exact same HIG dimensions */
:deep(.n-input) {
  border-radius: var(--ets-radius-md, 8px) !important;
}
:deep(.n-input.n-input--large-type) {
  min-height: 42px !important;
}

.auth-footer {
  margin-top: auto;
  padding-top: 16px;
  border-top: 1px solid var(--ets-divider, var(--ets-border));
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
