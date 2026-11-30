<template>
  <ul class="stock-unit-lines">
    <li
      v-for="unit in units"
      :key="unit.id"
      class="stock-unit-lines__entry"
    >
      <v-checkbox
        v-if="isSelecting"
        :model-value="selectedStockItemIds.includes(unit.id)"
        density="compact"
        hide-details
        class="stock-unit-lines__choice"
        @update:model-value="emit('toggleStockItem', unit.id)"
      >
        <template #label>
          <StockUnitSummary :unit="unit" />
        </template>
      </v-checkbox>
      <NuxtLink
        v-else
        :to="`/stock/${unit.id}`"
        class="stock-unit-lines__link"
      >
        <StockUnitSummary :unit="unit" />
        <v-icon
          icon="mdi-chevron-right"
          size="small"
          class="stock-unit-lines__chevron"
        />
      </NuxtLink>
    </li>
  </ul>
</template>

<script setup lang="ts">
import type { StockItemListRow } from '~/composables/useStockItemList'

defineProps({
  units: { type: Array as PropType<StockItemListRow[]>, required: true },
  isSelecting: { type: Boolean, default: false },
  selectedStockItemIds: { type: Array as PropType<string[]>, default: () => [] },
})

const emit = defineEmits<{ toggleStockItem: [stockItemId: string] }>()
</script>

<style scoped>
.stock-unit-lines {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

.stock-unit-lines__entry + .stock-unit-lines__entry {
  border-top: 1px solid var(--kairos-border);
}

.stock-unit-lines__link {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 6px 4px;
  color: inherit;
  text-decoration: none;
}

.stock-unit-lines__link:hover {
  color: var(--kairos-primary);
}

.stock-unit-lines__chevron {
  color: var(--kairos-text-secondary);
}

.stock-unit-lines__choice {
  min-height: 44px;
}

.stock-unit-lines__choice :deep(.v-label) {
  flex: 1;
  min-width: 0;
  opacity: 1;
}
</style>
