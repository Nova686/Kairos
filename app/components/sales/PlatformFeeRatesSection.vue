<template>
  <v-card class="kairos-panel">
    <h2 class="kairos-panel__title">
      Plateformes de vente
    </h2>
    <p class="platform-fee-rates__hint">
      Les frais d’une vente sont proposés à partir du prix total : commission en pourcentage, plus un montant fixe.
    </p>
    <v-form
      class="platform-fee-rates__form"
      @submit.prevent="saveDraft"
    >
      <v-combobox
        v-model="platformText"
        label="Plateforme"
        :items="platformSuggestions"
        hide-details
      />
      <v-text-field
        v-model="feePercentText"
        label="Commission"
        inputmode="decimal"
        suffix="%"
        hide-details
      />
      <MoneyField
        v-model="fixedFeeText"
        label="Montant fixe"
      />
      <div class="platform-fee-rates__actions">
        <v-btn
          type="submit"
          color="primary"
          height="56"
          :loading="isSaving"
          :disabled="isSaving"
        >
          {{ editedRateId === null ? "Ajouter" : "Enregistrer" }}
        </v-btn>
        <v-btn
          v-if="editedRateId !== null"
          variant="text"
          height="56"
          @click="cancelEditing"
        >
          Annuler
        </v-btn>
      </div>
    </v-form>
    <v-alert
      v-if="errorMessage"
      type="error"
      role="alert"
      class="mt-4"
    >
      {{ errorMessage }}
    </v-alert>
    <v-progress-linear
      v-if="pending"
      indeterminate
      class="mt-4"
    />
    <p
      v-else-if="describedRates.length === 0"
      class="kairos-empty mt-4"
    >
      Aucun tarif enregistré.
    </p>
    <v-list
      v-else
      bg-color="transparent"
      class="pa-0 mt-2"
      aria-label="Tarifs des plateformes"
    >
      <v-list-item
        v-for="describedRate in describedRates"
        :key="describedRate.id"
        :title="describedRate.platform"
        :subtitle="describedRate.description"
      >
        <template #append>
          <v-btn
            icon="mdi-pencil"
            variant="text"
            :aria-label="`Modifier le tarif de ${describedRate.platform}`"
            @click="startEditing(describedRate.id)"
          />
          <v-btn
            icon="mdi-delete"
            variant="text"
            :aria-label="`Supprimer le tarif de ${describedRate.platform}`"
            @click="deleteRate(describedRate.id)"
          />
        </template>
      </v-list-item>
    </v-list>
  </v-card>
</template>

<script setup lang="ts">
const {
  describedRates,
  platformText,
  feePercentText,
  fixedFeeText,
  editedRateId,
  errorMessage,
  isSaving,
  pending,
  startEditing,
  cancelEditing,
  saveDraft,
  deleteRate,
} = usePlatformFeeRatesSettings()
</script>

<style scoped>
.platform-fee-rates__hint {
  color: var(--kairos-text-secondary);
  margin: 0 0 12px;
}

.platform-fee-rates__form {
  align-items: start;
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
}

.platform-fee-rates__actions {
  display: flex;
  gap: 8px;
}
</style>
