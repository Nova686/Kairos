<template>
  <section
    class="stock-selection-bar"
    aria-label="Exemplaires sélectionnés"
  >
    <span
      class="stock-selection-bar__count"
      role="status"
    >
      {{ pluralizeFrench(selectedCount, 'exemplaire sélectionné', 'exemplaires sélectionnés') }}
    </span>
    <div class="stock-selection-bar__actions">
      <v-btn
        variant="outlined"
        prepend-icon="mdi-map-marker-outline"
        :disabled="selectedCount === 0"
        @click="emit('changeLocation')"
      >
        Changer de lieu
      </v-btn>
      <v-btn
        color="primary"
        prepend-icon="mdi-cash-fast"
        :disabled="!canSell"
        :to="canSell ? saleCreationPath : undefined"
      >
        Vendre
      </v-btn>
      <v-btn
        variant="text"
        @click="emit('finish')"
      >
        Terminer
      </v-btn>
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps({
  selectedCount: { type: Number, required: true },
  canSell: { type: Boolean, required: true },
  saleCreationPath: { type: String, required: true },
})

const emit = defineEmits<{ changeLocation: [], finish: [] }>()
</script>

<style scoped>
.stock-selection-bar {
  position: sticky;
  bottom: 16px;
  z-index: 5;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  padding: 10px 14px;
  border: 1px solid var(--kairos-border);
  border-radius: var(--kairos-radius);
  background: var(--kairos-surface);
  box-shadow: 0 8px 24px rgb(0 0 0 / 24%);
}

.stock-selection-bar__count {
  font-weight: 600;
}

.stock-selection-bar__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 959.98px) {
  .stock-selection-bar {
    bottom: calc(var(--kairos-bottom-bar-clearance) + 8px);
  }

  .stock-selection-bar__actions {
    flex: 1 1 100%;
  }

  .stock-selection-bar__actions > .v-btn {
    flex: 1 1 auto;
  }
}
</style>
