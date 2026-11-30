<template>
  <v-dialog
    v-model="isOpen"
    max-width="520"
  >
    <v-card :title="title">
      <v-card-text class="confirmation-dialog__body">
        <p class="confirmation-dialog__message">
          {{ message }}
        </p>
        <v-alert
          v-if="errorMessage"
          type="error"
          role="alert"
        >
          {{ errorMessage }}
        </v-alert>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          :disabled="isConfirming"
          @click="isOpen = false"
        >
          Retour
        </v-btn>
        <v-btn
          color="error"
          variant="flat"
          :loading="isConfirming"
          @click="emit('confirm')"
        >
          {{ confirmLabel }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
const isOpen = defineModel<boolean>({ required: true })

defineProps({
  title: { type: String, required: true },
  message: { type: String, required: true },
  confirmLabel: { type: String, required: true },
  isConfirming: { type: Boolean, default: false },
  errorMessage: { type: String, default: '' },
})

const emit = defineEmits<{ confirm: [] }>()
</script>

<style scoped>
.confirmation-dialog__body {
  display: grid;
  gap: 12px;
}

.confirmation-dialog__message {
  margin: 0;
}
</style>
