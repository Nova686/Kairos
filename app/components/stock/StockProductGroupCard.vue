<template>
  <v-card
    :to="singleUnitLink"
    class="stock-product-group-card"
  >
    <component
      :is="isSelecting ? 'label' : 'div'"
      class="stock-product-group-card__summary"
    >
      <v-checkbox-btn
        v-if="isSelecting"
        :model-value="selectionState === 'all'"
        :indeterminate="selectionState === 'some'"
        :aria-label="`Sélectionner ${productGroup.productName}`"
        density="compact"
        class="stock-product-group-card__checkbox"
        @update:model-value="emit('toggleGroup', unitIds)"
      />
      <ProductThumbnail
        :category="productGroup.productCategory"
        :image-url="productGroup.productImageUrl"
      />
      <div class="stock-product-group-card__body">
        <div class="stock-product-group-card__heading">
          <span class="stock-product-group-card__name">{{ productGroup.productName }}</span>
          <v-chip
            v-if="productGroup.units.length > 1"
            size="small"
            variant="tonal"
            class="stock-product-group-card__count kairos-figure"
          >
            ×{{ productGroup.units.length }}
          </v-chip>
        </div>
        <div class="stock-product-group-card__meta">
          <v-chip
            size="small"
            :color="conditionChipColors[productGroup.conditionTone]"
          >
            {{ productGroup.conditionText }}
          </v-chip>
          <v-chip
            v-if="productGroup.cardStatusText !== null"
            size="small"
            variant="outlined"
            class="stock-product-group-card__status"
          >
            {{ productGroup.cardStatusText }}
          </v-chip>
          <span>{{ productGroup.locationText }}</span>
        </div>
        <div class="stock-product-group-card__money">
          <span class="stock-product-group-card__purchase kairos-figure">Achat {{ formatEuros(productGroup.purchasePriceCents) }}</span>
          <StockItemValue :value-description="productGroup.valueDescription" />
        </div>
        <div
          v-if="productGroup.gainCents !== null"
          class="stock-product-group-card__gain"
        >
          <SignedAmount :cents="productGroup.gainCents" />
        </div>
      </div>
    </component>
    <template v-if="productGroup.units.length > 1">
      <v-btn
        variant="text"
        size="small"
        block
        :append-icon="isExpanded ? 'mdi-chevron-up' : 'mdi-chevron-down'"
        :aria-expanded="isExpanded"
        class="stock-product-group-card__expand"
        @click="emit('toggleExpansion')"
      >
        {{ isExpanded ? 'Masquer les exemplaires' : `Voir les ${productGroup.units.length} exemplaires` }}
      </v-btn>
      <StockUnitLines
        v-if="isExpanded"
        :units="productGroup.units"
        :is-selecting="isSelecting"
        :selected-stock-item-ids="selectedStockItemIds"
        class="stock-product-group-card__units"
        @toggle-stock-item="stockItemId => emit('toggleStockItem', stockItemId)"
      />
    </template>
  </v-card>
</template>

<script setup lang="ts">
import type { StockItemListRow } from '~/composables/useStockItemList'
import type { StockProductGroup } from '~/utils/stock-product-groups'

const props = defineProps({
  productGroup: { type: Object as PropType<StockProductGroup<StockItemListRow>>, required: true },
  isSelecting: { type: Boolean, default: false },
  selectedStockItemIds: { type: Array as PropType<string[]>, default: () => [] },
  isExpanded: { type: Boolean, default: false },
})

const emit = defineEmits<{
  toggleGroup: [unitIds: string[]]
  toggleStockItem: [stockItemId: string]
  toggleExpansion: []
}>()

const { unitIds, selectionState, singleUnitLink } = useStockProductGroupCard(
  () => props.productGroup,
  () => props.isSelecting,
  () => props.selectedStockItemIds,
)
</script>

<style scoped>
.stock-product-group-card {
  display: grid;
  gap: 4px;
  padding: 14px;
}

.stock-product-group-card__summary {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.stock-product-group-card__checkbox {
  flex: 0 0 auto;
  margin: 8px -4px 0 -8px;
}

.stock-product-group-card__body {
  display: grid;
  flex: 1;
  gap: 4px;
  min-width: 0;
}

.stock-product-group-card__heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.stock-product-group-card__name {
  display: -webkit-box;
  overflow: hidden;
  font-weight: 600;
  line-height: 1.3;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.stock-product-group-card__count {
  flex: 0 0 auto;
}

.stock-product-group-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--kairos-text-secondary);
}

.stock-product-group-card__money {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-top: 4px;
  font-weight: 600;
}

.stock-product-group-card__purchase {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--kairos-text-secondary);
  white-space: nowrap;
}

.stock-product-group-card__gain {
  font-size: 12.5px;
  font-weight: 600;
  text-align: right;
}

.stock-product-group-card__expand {
  margin-top: 4px;
}

.stock-product-group-card__units {
  border-top: 1px solid var(--kairos-border);
}
</style>
