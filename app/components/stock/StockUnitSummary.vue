<template>
  <div class="stock-unit-summary">
    <div class="stock-unit-summary__facts">
      <span class="stock-unit-summary__date">Acheté le {{ unit.purchasedOnText }}</span>
      <v-chip
        size="x-small"
        :color="conditionChipColors[unit.conditionTone]"
      >
        {{ unit.conditionText }}
      </v-chip>
      <v-chip
        v-if="unit.cardStatusText !== null"
        size="x-small"
        variant="outlined"
      >
        {{ unit.cardStatusText }}
      </v-chip>
      <span class="stock-unit-summary__muted">{{ unit.locationText }}</span>
    </div>
    <div class="stock-unit-summary__money">
      <span class="stock-unit-summary__muted kairos-figure">Achat {{ formatEuros(unit.purchasePriceCents) }}</span>
      <StockItemValue :value-description="unit.valueDescription" />
      <SignedAmount
        v-if="unit.gainCents !== null"
        :cents="unit.gainCents"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { StockItemListRow } from '~/composables/useStockItemList'

defineProps({
  unit: { type: Object as PropType<StockItemListRow>, required: true },
})
</script>

<style scoped>
.stock-unit-summary {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
  min-width: 0;
  font-size: 12.5px;
}

.stock-unit-summary__facts,
.stock-unit-summary__money {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.stock-unit-summary__money {
  font-weight: 600;
  white-space: nowrap;
}

.stock-unit-summary__date {
  font-weight: 500;
}

.stock-unit-summary__muted {
  color: var(--kairos-text-secondary);
  font-weight: 500;
}
</style>
