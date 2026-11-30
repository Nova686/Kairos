<template>
  <v-card class="purchase-form">
    <h2 class="kairos-card-title purchase-form__title">
      Achat en cours
      <v-chip
        v-if="lines.length > 0"
        size="small"
      >
        {{ pluralizeFrench(unitCount, 'article') }}
      </v-chip>
    </h2>
    <v-alert
      v-model="isPurchaseConfirmed"
      type="success"
      class="purchase-form__confirmation"
      role="status"
      closable
    >
      <div class="purchase-form__confirmation-content">
        Achat enregistré
        <v-btn
          to="/stock"
          variant="text"
          size="small"
        >
          Voir le stock
        </v-btn>
      </div>
    </v-alert>
    <p
      v-if="lines.length === 0"
      class="purchase-form__empty"
    >
      Choisissez un produit pour commencer l’achat.
    </p>
    <v-form
      v-else
      :readonly="isLocked"
      @submit.prevent="submitAndConfirm"
    >
      <PurchaseLineCard
        v-for="line in lines"
        :key="line.lineKey"
        :line="line"
        :condition-options="conditionOptionsFor(line)"
        :location-options="locationOptions"
        :grading-company-suggestions="gradingCompanySuggestions"
        :is-graded="isGradedLine(line)"
        :is-locked="isLocked"
        :is-priced-per-line="isPricedPerLine"
        :unit-cost-preview="unitCostPreviewOf(line)"
        @increment="incrementQuantity(line)"
        @decrement="decrementQuantity(line)"
        @remove="removeLine(line.lineKey)"
      />

      <div class="purchase-form__grid">
        <v-text-field
          v-model="purchasedOn"
          label="Date d’achat"
          type="date"
          hide-details
        />
        <v-text-field
          v-if="isPricedPerLine"
          :model-value="linesTotalText"
          label="Prix total du lot"
          hint="Somme des prix par ligne"
          persistent-hint
          readonly
        />
        <MoneyField
          v-else
          v-model="totalPriceText"
          label="Prix total du lot"
        />
        <v-select
          v-model="purchaseLocationId"
          label="Lieu"
          :items="locationOptions"
          clearable
          hide-details
        />
      </div>

      <div class="purchase-form__switches">
        <v-switch
          v-model="isPricedPerLine"
          label="Prix par ligne"
          color="primary"
          hide-details
        />
        <v-switch
          v-model="isInTransit"
          label="En livraison"
          color="primary"
          hide-details
        />
      </div>
      <v-text-field
        v-if="isInTransit"
        v-model="trackingReference"
        label="Référence de suivi"
      />

      <v-expansion-panels
        class="purchase-form__more-options"
        variant="accordion"
        flat
      >
        <v-expansion-panel title="Plus d’options">
          <v-expansion-panel-text>
            <div class="purchase-form__grid">
              <v-text-field
                v-model="sellerLabel"
                label="Vendeur"
                hide-details
              />
              <MoneyField
                v-model="feesText"
                label="Frais"
              />
              <v-select
                v-model="advancedByPersonId"
                label="Avancé par"
                :items="personOptions"
                clearable
                hide-details
              />
              <MoneyField
                v-if="advancedByPersonId"
                v-model="advancedAmountText"
                label="Montant avancé"
              />
            </div>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>

      <v-alert
        v-if="isLocked"
        type="info"
        class="my-4"
      >
        Achat enregistré — seule la dette reste à créer.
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
        {{ isLocked ? "Réessayer de créer la dette" : "Enregistrer l’achat" }}
      </v-btn>
    </v-form>
  </v-card>
</template>

<script setup lang="ts">
const {
  lines,
  unitCount,
  purchasedOn,
  purchaseLocationId,
  sellerLabel,
  totalPriceText,
  feesText,
  isPricedPerLine,
  linesTotalText,
  isInTransit,
  trackingReference,
  advancedByPersonId,
  advancedAmountText,
  errorMessage,
  isSubmitting,
  isPurchaseConfirmed,
  locations,
  persons,
  gradingCompanySuggestions,
  addLine,
  removeLine,
  incrementQuantity,
  decrementQuantity,
  removeLatestLineOfProduct,
  conditionOptionsFor,
  isGradedLine,
  unitCostPreviewOf,
  submitPurchase,
  isLocked,
} = usePurchaseForm()

const emit = defineEmits<{ purchaseRecorded: [productIds: string[]] }>()

const locationOptions = computed(() => locations.value.map(location => ({ value: location.id, title: location.label })))
const personOptions = computed(() => persons.value.map(person => ({ value: person.id, title: person.name })))

const submitAndConfirm = async () => {
  const purchasedProductIds = await submitPurchase()
  if (purchasedProductIds !== null) {
    emit('purchaseRecorded', purchasedProductIds)
  }
}

defineExpose({ addLine, removeLatestLineOfProduct })
</script>

<style scoped>
.purchase-form {
  padding: 18px;
}

.purchase-form__title {
  align-items: center;
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.purchase-form__confirmation {
  margin-bottom: 12px;
}

.purchase-form__confirmation-content {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.purchase-form__empty {
  color: var(--kairos-text-secondary);
  margin: 0;
}

.purchase-form__grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  margin-bottom: 12px;
}

.purchase-form__switches {
  display: flex;
  flex-wrap: wrap;
  gap: 0 24px;
}

.purchase-form__more-options {
  margin-top: 8px;
}
</style>
