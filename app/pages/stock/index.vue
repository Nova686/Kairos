<template>
  <div class="stock-page">
    <div class="stock-page__heading">
      <div>
        <h1 class="kairos-page-title">
          Stock
        </h1>
        <p
          v-if="heldStockSummary.heldCount > 0"
          class="kairos-page-subtitle"
        >
          {{ describeHeldStockSubtitle(heldStockSummary) }}
        </p>
      </div>
      <div class="stock-page__actions">
        <v-btn
          variant="outlined"
          :loading="isRefreshingAll"
          @click="refreshAllPrices"
        >
          Relever tout mon stock
        </v-btn>
        <v-btn
          to="/ajouter"
          color="primary"
          prepend-icon="mdi-plus"
          class="kairos-desktop-only"
        >
          Ajouter un achat
        </v-btn>
      </div>
    </div>
    <v-alert
      v-if="refreshMessage"
      type="info"
      class="mb-4"
      role="status"
    >
      {{ refreshMessage }}
    </v-alert>
    <v-alert
      v-if="errorMessage"
      type="error"
      class="mb-4"
      role="alert"
    >
      {{ errorMessage }}
    </v-alert>
    <StockFilters
      v-model:search="filters.search"
      v-model:status="filters.status"
      v-model:category="filters.category"
      v-model:location-id="filters.locationId"
      v-model:sort-key="sortKey"
      :locations="locations"
    />
    <div class="stock-page__toolbar">
      <v-btn-toggle
        v-model="listMode"
        mandatory
        divided
        variant="outlined"
        density="comfortable"
        aria-label="Affichage du stock"
      >
        <v-btn
          v-for="modeOption in stockListModeOptions"
          :key="modeOption.value"
          :value="modeOption.value"
        >
          {{ modeOption.title }}
        </v-btn>
      </v-btn-toggle>
      <v-btn
        v-if="!isSelecting"
        variant="text"
        prepend-icon="mdi-checkbox-multiple-marked-outline"
        :disabled="listRows.length === 0"
        @click="startSelecting"
      >
        Sélectionner
      </v-btn>
    </div>
    <v-progress-linear
      v-if="pending"
      indeterminate
    />
    <StockProductGroupList
      v-if="listMode === 'by-product'"
      :product-groups="productGroups"
      :table-headers="tableHeaders"
      :is-selecting="isSelecting"
      :selected-stock-item-ids="selectedStockItemIds"
      @toggle-group="toggleGroup"
      @toggle-stock-item="toggleStockItem"
    />
    <StockItemList
      v-else
      :list-rows="listRows"
      :table-headers="tableHeaders"
      :is-selecting="isSelecting"
      :selected-stock-item-ids="selectedStockItemIds"
      @toggle-stock-item="toggleStockItem"
    />
    <StockSelectionBar
      v-if="isSelecting"
      :selected-count="selectedCount"
      :can-sell="canSellSelection"
      :sale-creation-path="saleCreationPath"
      @change-location="openLocationDialog"
      @finish="stopSelecting"
    />
    <StockLocationDialog
      v-model="isLocationDialogOpen"
      v-model:location-id="chosenLocationId"
      :locations="locations"
      :selected-count="selectedCount"
      :is-relocating="isRelocating"
      :error-message="relocationErrorMessage"
      @confirm="relocateSelection"
    />
  </div>
</template>

<script setup lang="ts">
import type { StockSortKey } from '~/utils/stock-list-view'

const { filters, stockItems, locations, locationLabelsById, pending, refreshStockItems } = useStockItems()
const { valuationsByStockItemId, refreshAllPrices, refreshMessage, errorMessage, isRefreshingAll } = useStockValue()

const sortKey = ref<StockSortKey>('recent')

const { listRows, productGroups, heldStockSummary, tableHeaders } = useStockItemList(
  () => stockItems.value,
  () => locationLabelsById.value,
  () => valuationsByStockItemId.value,
  () => sortKey.value,
)

const { listMode } = useStockListMode()

const {
  isSelecting,
  selectedStockItemIds,
  selectedCount,
  canSellSelection,
  saleCreationPath,
  startSelecting,
  stopSelecting,
  toggleStockItem,
  toggleGroup,
} = useStockSelection(() => listRows.value)

const refreshAfterRelocation = async () => {
  await refreshStockItems()
  stopSelecting()
}

const {
  isLocationDialogOpen,
  chosenLocationId,
  isRelocating,
  relocationErrorMessage,
  openLocationDialog,
  relocateSelection,
} = useStockRelocation(() => selectedStockItemIds.value, refreshAfterRelocation)
</script>

<style scoped>
.stock-page__heading {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.stock-page__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stock-page__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}
</style>
