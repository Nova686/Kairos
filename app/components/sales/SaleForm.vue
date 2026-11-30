<template>
  <v-form
    :readonly="isLocked"
    @submit.prevent="submitAndLeave"
  >
    <SaleStockPicker
      v-model:search-text="pickerSearchText"
      :pickable-group-options="pickableGroupOptions"
      :chosen-sale-stock-groups="chosenSaleStockGroups"
      :is-locked="isLocked"
      @pick="pickGroup"
      @add-unit="addUnitOfGroup"
      @remove-unit="removeUnitOfGroup"
      @remove-group="removeGroup"
    />

    <div class="sale-form__grid">
      <MoneyField
        v-model="totalPriceText"
        label="Prix total"
      />
      <v-combobox
        v-model="platform"
        label="Plateforme"
        :items="platformChoices"
        hide-details
      />
      <v-text-field
        v-model="soldOn"
        label="Date de vente"
        type="date"
        hide-details
      />
    </div>

    <v-switch
      v-model="isNotYetPaid"
      label="Pas encore payé"
      color="primary"
      hide-details
    />
    <v-select
      v-if="isNotYetPaid"
      v-model="buyerPersonId"
      label="Acheteur"
      :items="personOptions"
      clearable
      hide-details
      class="mb-3"
    />

    <v-expansion-panels
      class="sale-form__more-options"
      variant="accordion"
      flat
    >
      <v-expansion-panel>
        <v-expansion-panel-title>
          <span class="sale-form__more-options-title">
            Plus d’options
            <span
              v-if="saleExtrasSummary"
              class="sale-form__extras-summary"
            >{{ saleExtrasSummary }}</span>
          </span>
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <v-switch
            v-model="isShippingIncluded"
            label="Port inclus"
            color="primary"
            hide-details
          />
          <div class="sale-form__grid">
            <MoneyField
              v-model="shippingCostText"
              label="Frais de port"
            />
            <MoneyField
              v-model="platformFeesText"
              label="Frais de plateforme"
            />
            <MoneyField
              v-model="packagingCostText"
              label="Emballage"
            />
            <v-text-field
              v-model="trackingReference"
              label="Référence de suivi"
              hide-details
            />
            <v-select
              v-if="!isNotYetPaid"
              v-model="buyerPersonId"
              label="Acheteur"
              :items="personOptions"
              clearable
              hide-details
            />
          </div>
          <NuxtLink to="/personnes">
            Gérer les personnes
          </NuxtLink>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>

    <v-card
      class="sale-form__preview"
      variant="tonal"
    >
      <div>Net de la vente : {{ formatEuros(saleNetCents) }}</div>
      <div>Coût d’achat : {{ formatEuros(purchaseCostCents) }}</div>
      <div class="text-subtitle-1">
        Bénéfice net : {{ formatEuros(netProfitCents) }}
      </div>
    </v-card>

    <v-alert
      v-if="isLocked"
      type="info"
      class="my-4"
    >
      Vente enregistrée — seule la dette reste à créer.
    </v-alert>
    <v-alert
      v-if="errorMessage"
      type="error"
      class="my-4"
      role="alert"
    >
      {{ errorMessage }}
    </v-alert>
    <v-btn
      type="submit"
      color="primary"
      class="mt-4"
      :loading="isSubmitting"
      :disabled="isSubmitting"
    >
      {{ isLocked ? "Réessayer de créer la dette" : "Enregistrer la vente" }}
    </v-btn>
  </v-form>
</template>

<script setup lang="ts">
const {
  soldOn,
  platform,
  buyerPersonId,
  totalPriceText,
  isShippingIncluded,
  shippingCostText,
  platformFeesText,
  packagingCostText,
  trackingReference,
  chosenSaleStockGroups,
  pickableGroupOptions,
  pickerSearchText,
  pickGroup,
  addUnitOfGroup,
  removeUnitOfGroup,
  removeGroup,
  platformChoices,
  saleExtrasSummary,
  isNotYetPaid,
  errorMessage,
  isSubmitting,
  personOptions,
  saleNetCents,
  purchaseCostCents,
  netProfitCents,
  submitSale,
  isLocked,
} = useSaleForm()

const submitAndLeave = async () => {
  if (await submitSale()) {
    await navigateTo('/ventes')
  }
}
</script>

<style scoped>
.sale-form__grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  margin-bottom: 12px;
}

.sale-form__more-options {
  margin: 8px 0 4px;
}

.sale-form__more-options-title {
  align-items: baseline;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
}

.sale-form__extras-summary {
  color: var(--kairos-text-secondary);
  font-size: 0.875rem;
}

.sale-form__preview {
  margin-top: 12px;
  padding: 12px;
}
</style>
