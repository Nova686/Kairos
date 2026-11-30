<template>
  <p
    v-if="productGroups.length === 0"
    class="stock-product-group-list__empty"
  >
    Aucun exemplaire en stock.
  </p>
  <div v-else>
    <div class="stock-product-group-list kairos-phone-only">
      <StockProductGroupCard
        v-for="productGroup in productGroups"
        :key="productGroup.productId"
        :product-group="productGroup"
        :is-selecting="isSelecting"
        :selected-stock-item-ids="selectedStockItemIds"
        :is-expanded="isProductGroupExpanded(productGroup.productId)"
        @toggle-group="unitIds => emit('toggleGroup', unitIds)"
        @toggle-stock-item="stockItemId => emit('toggleStockItem', stockItemId)"
        @toggle-expansion="toggleProductGroup(productGroup.productId)"
      />
    </div>
    <v-card class="stock-product-group-list__table-card kairos-desktop-only">
      <v-data-table
        v-model:expanded="expandedProductIds"
        class="stock-product-group-list__table"
        :headers="tableHeaders"
        :items="productGroups"
        item-value="productId"
        show-expand
      >
        <template #[`item.productName`]="{ item: productGroup }">
          <div class="stock-product-group-list__product">
            <v-checkbox-btn
              v-if="isSelecting"
              :model-value="selectionStateOf(productGroup) === 'all'"
              :indeterminate="selectionStateOf(productGroup) === 'some'"
              :aria-label="`Sélectionner ${productGroup.productName}`"
              density="compact"
              class="stock-product-group-list__checkbox"
              @update:model-value="emit('toggleGroup', unitIdsOf(productGroup))"
            />
            <ProductThumbnail
              :category="productGroup.productCategory"
              :image-url="productGroup.productImageUrl"
            />
            <NuxtLink
              v-if="productGroup.units.length === 1"
              :to="`/stock/${productGroup.units[0]!.id}`"
              class="stock-product-group-list__name stock-product-group-list__name--link"
              :title="productGroup.productName"
            >
              {{ productGroup.productName }}
            </NuxtLink>
            <span
              v-else
              class="stock-product-group-list__name"
              :title="productGroup.productName"
            >
              {{ productGroup.productName }}
            </span>
            <v-chip
              v-if="productGroup.units.length > 1"
              size="small"
              variant="tonal"
              class="kairos-figure"
            >
              ×{{ productGroup.units.length }}
            </v-chip>
          </div>
        </template>
        <template #[`item.conditionText`]="{ item: productGroup }">
          <v-chip
            size="small"
            :color="conditionChipColors[productGroup.conditionTone]"
          >
            {{ productGroup.conditionText }}
          </v-chip>
        </template>
        <template #[`item.locationText`]="{ value }">
          <span class="stock-product-group-list__muted">{{ value }}</span>
        </template>
        <template #[`item.statusText`]="{ value }">
          <v-chip
            size="small"
            variant="outlined"
          >
            {{ value }}
          </v-chip>
        </template>
        <template #[`item.purchasePriceCents`]="{ value }">
          <span class="kairos-figure stock-product-group-list__nowrap">{{ formatEuros(value) }}</span>
        </template>
        <template #[`item.valueCents`]="{ item: productGroup }">
          <StockItemValue :value-description="productGroup.valueDescription" />
        </template>
        <template #[`item.gainCents`]="{ item: productGroup }">
          <SignedAmount
            v-if="productGroup.gainCents !== null"
            class="stock-product-group-list__gain"
            :cents="productGroup.gainCents"
          />
          <span
            v-else
            class="stock-product-group-list__muted"
          >—</span>
        </template>
        <template #[`item.data-table-expand`]="{ item: productGroup, internalItem, isExpanded, toggleExpand }">
          <v-btn
            v-if="productGroup.units.length > 1"
            :icon="isExpanded(internalItem) ? 'mdi-chevron-up' : 'mdi-chevron-down'"
            :aria-label="isExpanded(internalItem) ? 'Masquer les exemplaires' : `Voir les ${productGroup.units.length} exemplaires`"
            :aria-expanded="isExpanded(internalItem)"
            variant="text"
            size="small"
            @click="toggleExpand(internalItem)"
          />
        </template>
        <template #expanded-row="{ columns, item: productGroup }">
          <tr class="stock-product-group-list__expanded-row">
            <td :colspan="columns.length">
              <StockUnitLines
                :units="productGroup.units"
                :is-selecting="isSelecting"
                :selected-stock-item-ids="selectedStockItemIds"
                @toggle-stock-item="stockItemId => emit('toggleStockItem', stockItemId)"
              />
            </td>
          </tr>
        </template>
      </v-data-table>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import type { StockItemListRow } from '~/composables/useStockItemList'
import type { StockProductGroup } from '~/utils/stock-product-groups'

const props = defineProps({
  productGroups: { type: Array as PropType<StockProductGroup<StockItemListRow>[]>, required: true },
  tableHeaders: { type: Array as PropType<Record<string, unknown>[]>, required: true },
  isSelecting: { type: Boolean, default: false },
  selectedStockItemIds: { type: Array as PropType<string[]>, default: () => [] },
})

const emit = defineEmits<{
  toggleGroup: [unitIds: string[]]
  toggleStockItem: [stockItemId: string]
}>()

const { expandedProductIds, isProductGroupExpanded, toggleProductGroup, unitIdsOf, selectionStateOf } = useStockProductGroupList(
  () => props.selectedStockItemIds,
)
</script>

<style scoped>
.stock-product-group-list__empty {
  color: var(--kairos-text-secondary);
}

.stock-product-group-list {
  display: grid;
  gap: 10px;
}

.stock-product-group-list__table-card {
  padding: 4px 6px;
}

.stock-product-group-list__table {
  background: transparent;
}

.stock-product-group-list__table :deep(th),
.stock-product-group-list__table :deep(td) {
  padding: 0 10px;
}

.stock-product-group-list__table :deep(th) {
  white-space: nowrap;
}

.stock-product-group-list__table :deep(.v-chip),
.stock-product-group-list__table :deep(.stock-item-value),
.stock-product-group-list__table :deep(.signed-amount) {
  white-space: nowrap;
}

@media (max-width: 1279.98px) {
  .stock-product-group-list__table :deep(.stock-item-list__location-column) {
    display: none;
  }
}

.stock-product-group-list__product {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.stock-product-group-list__checkbox {
  flex: 0 0 auto;
}

.stock-product-group-list__name {
  display: -webkit-box;
  overflow: hidden;
  font-weight: 600;
  line-height: 1.3;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.stock-product-group-list__name--link {
  color: inherit;
  text-decoration: none;
}

.stock-product-group-list__name--link:hover {
  color: var(--kairos-primary);
}

.stock-product-group-list__expanded-row > td {
  padding: 4px 16px 10px 56px;
  background: var(--kairos-surface-variant);
}

.stock-product-group-list__nowrap {
  white-space: nowrap;
}

.stock-product-group-list__muted {
  color: var(--kairos-text-secondary);
  white-space: nowrap;
}

.stock-product-group-list__gain {
  font-weight: 600;
}
</style>
