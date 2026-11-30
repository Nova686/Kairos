<template>
  <div class="purchase-line-card">
    <div class="purchase-line-card__header">
      <ProductThumbnail
        :category="line.product.category"
        :size="40"
      />
      <span class="purchase-line-card__product-name">{{ line.product.name }}</span>
      <v-btn
        icon="mdi-delete"
        variant="text"
        :disabled="isLocked"
        :aria-label="`Retirer ${line.product.name}`"
        @click="emit('remove')"
      />
    </div>

    <div
      v-if="!isGraded || isPricedPerLine || unitCostPreview"
      class="purchase-line-card__pricing"
    >
      <div
        v-if="!isGraded"
        class="purchase-line-card__stepper"
      >
        <v-btn
          icon="mdi-minus"
          variant="tonal"
          :disabled="isLocked || line.quantity <= 1"
          :aria-label="`Un exemplaire de moins de ${line.product.name}`"
          @click="emit('decrement')"
        />
        <span
          class="purchase-line-card__quantity"
          aria-live="polite"
        >{{ line.quantity }}</span>
        <v-btn
          icon="mdi-plus"
          variant="tonal"
          :disabled="isLocked"
          :aria-label="`Un exemplaire de plus de ${line.product.name}`"
          @click="emit('increment')"
        />
      </div>
      <MoneyField
        v-if="isPricedPerLine"
        v-model="line.unitPriceText"
        class="purchase-line-card__unit-price"
        label="Prix unitaire"
      />
      <span
        v-else-if="unitCostPreview"
        class="purchase-line-card__unit-cost"
      >{{ unitCostPreview }}</span>
    </div>

    <div
      v-if="isGraded"
      class="purchase-line-card__grid"
    >
      <v-combobox
        v-model="line.gradingCompany"
        label="Société de gradation"
        :items="gradingCompanySuggestions"
        hide-details
      />
      <v-text-field
        v-model="line.grade"
        label="Note"
        maxlength="10"
        hide-details
      />
      <v-text-field
        v-model="line.certificateNumber"
        label="Numéro de certificat"
        hide-details
      />
    </div>

    <v-expansion-panels
      class="purchase-line-card__details"
      variant="accordion"
      flat
    >
      <v-expansion-panel title="Détails">
        <v-expansion-panel-text>
          <div class="purchase-line-card__grid">
            <v-select
              v-model="line.condition"
              label="État"
              :items="conditionOptions"
              hide-details
            />
            <v-select
              v-model="line.locationId"
              label="Lieu"
              placeholder="Lieu de l’achat"
              persistent-placeholder
              :items="locationOptions"
              clearable
              hide-details
            />
          </div>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import type { PurchaseFormLine } from '~/composables/usePurchaseForm'

interface SelectOption {
  value: string
  title: string
}

defineProps({
  conditionOptions: { type: Array as PropType<SelectOption[]>, required: true },
  locationOptions: { type: Array as PropType<SelectOption[]>, required: true },
  gradingCompanySuggestions: { type: Array as PropType<string[]>, required: true },
  isGraded: { type: Boolean, required: true },
  isLocked: { type: Boolean, required: true },
  isPricedPerLine: { type: Boolean, required: true },
  unitCostPreview: { type: String as PropType<string | null>, default: null },
})

const line = defineModel<PurchaseFormLine>('line', { required: true })

const emit = defineEmits<{ increment: [], decrement: [], remove: [] }>()
</script>

<style scoped>
.purchase-line-card {
  background: var(--kairos-surface-variant);
  border: 1px solid var(--kairos-border);
  border-radius: calc(var(--kairos-radius) - 4px);
  margin-bottom: 12px;
  padding: 12px;
}

.purchase-line-card__header {
  align-items: center;
  display: flex;
  gap: 12px;
}

.purchase-line-card__product-name {
  flex: 1;
  font-weight: 600;
  min-width: 0;
  overflow-wrap: anywhere;
}

.purchase-line-card__pricing {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 12px;
}

.purchase-line-card__stepper {
  align-items: center;
  display: flex;
  gap: 8px;
}

.purchase-line-card__quantity {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  min-width: 2ch;
  text-align: center;
}

.purchase-line-card__unit-price {
  flex: 1;
  min-width: 160px;
}

.purchase-line-card__unit-cost {
  color: var(--kairos-text-secondary);
}

.purchase-line-card__grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  margin-top: 12px;
}

.purchase-line-card__details {
  margin-top: 8px;
}
</style>
