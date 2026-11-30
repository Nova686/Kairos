<template>
  <v-dialog
    v-model="isOpen"
    max-width="420"
  >
    <v-card :title="wording.title">
      <v-card-text class="delivery-date-dialog__body">
        <v-text-field
          v-model="chosenDate"
          label="Date"
          type="date"
          :min="earliestDate"
          :max="latestDate"
          :error-messages="dateProblem ?? []"
        />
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
          class="delivery-date-dialog__action"
          variant="text"
          :disabled="isConfirming"
          @click="isOpen = false"
        >
          Retour
        </v-btn>
        <v-btn
          class="delivery-date-dialog__action"
          color="primary"
          variant="flat"
          :loading="isConfirming"
          :disabled="dateProblem !== null"
          @click="emit('confirm', chosenDate)"
        >
          {{ wording.confirmLabel }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import type { DeliveryDateKind } from '~/utils/delivery-date'

const isOpen = defineModel<boolean>({ required: true })

const props = defineProps({
  kind: { type: String as PropType<DeliveryDateKind>, required: true },
  earliestDate: { type: String, required: true },
  isConfirming: { type: Boolean, default: false },
  errorMessage: { type: String, default: '' },
})

const emit = defineEmits<{ confirm: [chosenDate: string] }>()

const { chosenDate, latestDate, wording, dateProblem } = useDeliveryDateChoice(
  isOpen,
  toRef(props, 'kind'),
  toRef(props, 'earliestDate'),
)
</script>

<style scoped>
.delivery-date-dialog__body {
  display: grid;
  gap: 12px;
}

.delivery-date-dialog__action {
  min-height: 44px;
}
</style>
