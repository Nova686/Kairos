<template>
  <div class="sale-stock-picker">
    <v-autocomplete
      v-model:search="searchText"
      :model-value="null"
      label="Ajouter un exemplaire"
      placeholder="Rechercher dans le stock"
      prepend-inner-icon="mdi-magnify"
      :items="pickableGroupOptions"
      :item-props="true"
      :disabled="isLocked"
      no-data-text="Aucun exemplaire en stock."
      hide-details
      @update:model-value="emit('pick', $event)"
    />
    <ul
      v-if="chosenSaleStockGroups.length > 0"
      class="sale-stock-picker__rows"
      aria-label="Exemplaires vendus"
    >
      <li
        v-for="chosenGroup in chosenSaleStockGroups"
        :key="chosenGroup.group.groupKey"
        class="sale-stock-picker__row"
      >
        <span class="sale-stock-picker__title">{{ chosenGroup.group.title }}</span>
        <div class="sale-stock-picker__stepper">
          <v-btn
            icon="mdi-minus"
            variant="tonal"
            :disabled="isLocked || chosenGroup.selectedCount <= 1"
            :aria-label="`Un exemplaire de moins de ${chosenGroup.group.title}`"
            @click="emit('removeUnit', chosenGroup.group.groupKey)"
          />
          <span
            class="sale-stock-picker__quantity"
            aria-live="polite"
          >{{ chosenGroup.selectedCount }}</span>
          <v-btn
            icon="mdi-plus"
            variant="tonal"
            :disabled="isLocked || chosenGroup.selectedCount >= chosenGroup.group.stockItemIds.length"
            :aria-label="`Un exemplaire de plus de ${chosenGroup.group.title}`"
            @click="emit('addUnit', chosenGroup.group.groupKey)"
          />
        </div>
        <v-btn
          icon="mdi-close"
          variant="text"
          :disabled="isLocked"
          :aria-label="`Retirer ${chosenGroup.group.title}`"
          @click="emit('removeGroup', chosenGroup.group.groupKey)"
        />
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import type { ChosenSaleStockGroup } from '~/utils/sale-stock-groups'

interface PickableGroupOption {
  value: string
  title: string
  subtitle: string
}

defineProps({
  pickableGroupOptions: { type: Array as PropType<PickableGroupOption[]>, required: true },
  chosenSaleStockGroups: { type: Array as PropType<ChosenSaleStockGroup[]>, required: true },
  isLocked: { type: Boolean, required: true },
})

const searchText = defineModel<string>('searchText', { required: true })

const emit = defineEmits<{
  pick: [groupKey: string | null]
  addUnit: [groupKey: string]
  removeUnit: [groupKey: string]
  removeGroup: [groupKey: string]
}>()
</script>

<style scoped>
.sale-stock-picker {
  margin-bottom: 12px;
}

.sale-stock-picker__rows {
  display: grid;
  gap: 8px;
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
}

.sale-stock-picker__row {
  align-items: center;
  background: var(--kairos-surface-variant);
  border: 1px solid var(--kairos-border);
  border-radius: calc(var(--kairos-radius) - 4px);
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 8px 12px;
}

.sale-stock-picker__title {
  flex: 1 1 180px;
  font-weight: 600;
  min-width: 0;
  overflow-wrap: anywhere;
}

.sale-stock-picker__stepper {
  align-items: center;
  display: flex;
  gap: 8px;
}

.sale-stock-picker__quantity {
  font-variant-numeric: tabular-nums;
  min-width: 2ch;
  text-align: center;
}
</style>
