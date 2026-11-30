<template>
  <v-dialog
    v-model="isOpen"
    max-width="520"
  >
    <v-card :title="`Changer de lieu · ${pluralizeFrench(selectedCount, 'exemplaire')}`">
      <v-card-text class="stock-location-dialog__body">
        <v-select
          v-model="chosenLocationId"
          label="Nouveau lieu"
          :items="locationOptions"
          clearable
          hint="Laisser vide pour retirer le lieu."
          persistent-hint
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
          variant="text"
          :disabled="isRelocating"
          @click="isOpen = false"
        >
          Retour
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          :loading="isRelocating"
          @click="emit('confirm')"
        >
          Déplacer
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import type { LocationRow } from '~~/shared/stock/stock-item-row'

const isOpen = defineModel<boolean>({ required: true })
const chosenLocationId = defineModel<string | null>('locationId', { required: true })

const props = defineProps({
  locations: { type: Array as PropType<LocationRow[]>, required: true },
  selectedCount: { type: Number, required: true },
  isRelocating: { type: Boolean, default: false },
  errorMessage: { type: String, default: '' },
})

const emit = defineEmits<{ confirm: [] }>()

const locationOptions = computed(() => props.locations.map(location => ({ value: location.id, title: location.label })))
</script>

<style scoped>
.stock-location-dialog__body {
  display: grid;
  gap: 12px;
}
</style>
