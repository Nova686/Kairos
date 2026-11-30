<template>
  <div class="kairos-page">
    <div class="kairos-page-heading">
      <h1 class="kairos-page-title">
        Ventes
      </h1>
      <v-btn
        color="primary"
        prepend-icon="mdi-plus"
        to="/ventes/nouvelle"
      >
        Nouvelle vente
      </v-btn>
    </div>
    <v-progress-linear
      v-if="pending"
      indeterminate
    />
    <SaleList
      :sales="sales"
      @cancel-sale="askDeletion"
    />
    <ConfirmationDialog
      v-model="isConfirmationOpen"
      title="Annuler la vente ?"
      :message="describeSaleCancellation(pendingTarget?.items.length ?? 0)"
      confirm-label="Annuler la vente"
      :is-confirming="isDeleting"
      :error-message="deletionErrorMessage"
      @confirm="confirmDeletion"
    />
  </div>
</template>

<script setup lang="ts">
import type { SaleListRow } from '~/composables/useSales'

const { sales, pending, refreshSales } = useSales()

const { pendingTarget, isConfirmationOpen, isDeleting, deletionErrorMessage, askDeletion, confirmDeletion } = useConfirmedDeletion<SaleListRow>(
  sale => `/api/sales/${sale.id}`,
  refreshSales,
)
</script>
