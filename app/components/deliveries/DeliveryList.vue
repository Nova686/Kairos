<template>
  <div class="delivery-list">
    <v-alert
      v-if="errorMessage"
      type="error"
      class="mb-4"
      role="alert"
    >
      {{ errorMessage }}
    </v-alert>
    <v-progress-linear
      v-if="pending"
      indeterminate
    />

    <h2 class="kairos-label">
      À recevoir
    </h2>
    <p
      v-if="incoming.length === 0"
      class="kairos-empty"
    >
      Aucun colis en attente de réception.
    </p>
    <v-card
      v-for="incomingParcel in incoming"
      :key="incomingParcel.purchaseId"
      class="kairos-row-card delivery-list__card"
    >
      <div class="delivery-list__summary">
        <div class="kairos-row-card__title">
          {{ describeParcelHeading(incomingParcel.sellerLabel) }}
        </div>
        <div class="kairos-row-card__detail">
          Acheté le {{ incomingParcel.purchasedOn }} · {{ pluralizeFrench(incomingParcel.unitCount, 'article') }}
        </div>
        <ul class="delivery-list__products">
          <li
            v-for="parcelProduct in incomingParcel.products"
            :key="parcelProduct.productId"
          >
            {{ describeParcelProduct(parcelProduct) }}
          </li>
        </ul>
        <TrackingReference :tracking-reference="incomingParcel.trackingReference" />
      </div>
      <div class="delivery-list__actions">
        <v-btn
          class="delivery-list__action"
          color="primary"
          :loading="isActionPending(incomingParcel.purchaseId)"
          @click="markParcelReceived(incomingParcel.purchaseId)"
        >
          Reçu
        </v-btn>
        <v-btn
          class="delivery-list__action"
          variant="text"
          size="small"
          :disabled="isActionPending(incomingParcel.purchaseId)"
          @click="askReceptionDate(incomingParcel)"
        >
          Autre date
        </v-btn>
      </div>
    </v-card>

    <h2 class="kairos-label delivery-list__section">
      À livrer
    </h2>
    <p
      v-if="outgoing.length === 0"
      class="kairos-empty"
    >
      Aucun colis en cours de livraison.
    </p>
    <v-card
      v-for="outgoingDelivery in outgoing"
      :key="outgoingDelivery.saleId"
      class="kairos-row-card delivery-list__card"
    >
      <div class="delivery-list__summary">
        <div class="kairos-row-card__title">
          {{ outgoingDelivery.productNames.join(', ') }}
        </div>
        <div class="kairos-row-card__detail">
          Vendu le {{ outgoingDelivery.soldOn }}
        </div>
        <TrackingReference :tracking-reference="outgoingDelivery.trackingReference" />
      </div>
      <div class="delivery-list__actions">
        <v-btn
          class="delivery-list__action"
          color="primary"
          :loading="isActionPending(outgoingDelivery.saleId)"
          @click="markDelivered(outgoingDelivery.saleId)"
        >
          Livré
        </v-btn>
        <v-btn
          class="delivery-list__action"
          variant="text"
          size="small"
          :disabled="isActionPending(outgoingDelivery.saleId)"
          @click="askDeliveryDate(outgoingDelivery)"
        >
          Autre date
        </v-btn>
      </div>
    </v-card>

    <DeliveryDateDialog
      v-model="isDeliveryDateDialogOpen"
      :kind="deliveryDateRequest?.kind ?? 'reception'"
      :earliest-date="deliveryDateRequest?.earliestDate ?? ''"
      :is-confirming="isDeliveryDateConfirming"
      :error-message="errorMessage"
      @confirm="confirmDeliveryDate"
    />
  </div>
</template>

<script setup lang="ts">
const {
  incoming,
  outgoing,
  pending,
  errorMessage,
  isActionPending,
  markParcelReceived,
  markDelivered,
  deliveryDateRequest,
  isDeliveryDateDialogOpen,
  isDeliveryDateConfirming,
  askReceptionDate,
  askDeliveryDate,
  confirmDeliveryDate,
} = useDeliveries()
</script>

<style scoped>
.delivery-list {
  display: grid;
  gap: 12px;
}

.delivery-list__section {
  margin-top: 8px;
}

.delivery-list__card {
  align-items: flex-start;
}

.delivery-list__summary {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.delivery-list__products {
  margin: 0;
  padding-left: 18px;
}

.delivery-list__actions {
  display: grid;
  flex-shrink: 0;
  gap: 4px;
  justify-items: stretch;
}

.delivery-list__action {
  min-height: 44px;
}
</style>
