<template>
  <p
    v-if="sales.length === 0"
    class="kairos-empty"
  >
    Aucune vente pour le moment.
  </p>
  <div
    v-else
    class="sale-list"
  >
    <v-card
      v-for="sale in sales"
      :key="sale.id"
      class="kairos-row-card"
    >
      <div>
        <div class="kairos-row-card__title">
          {{ sale.platform }} · {{ sale.soldOn }}
        </div>
        <div class="kairos-row-card__detail">
          {{ describeSoldProducts(sale.items.map(saleItem => saleItem.productName)) }}
        </div>
        <div class="kairos-row-card__detail">
          {{ sale.items.length }} exemplaire(s) · <span class="kairos-figure">{{ formatEuros(sale.totalPriceCents) }}</span>
        </div>
        <div v-if="sale.trackingReference">
          <TrackingReference :tracking-reference="sale.trackingReference" />
        </div>
      </div>
      <div class="sale-list__side">
        <div class="kairos-label">
          Bénéfice net
        </div>
        <SignedAmount
          class="sale-list__profit"
          :cents="sale.netProfitCents"
        />
        <v-btn
          variant="text"
          color="error"
          size="small"
          class="sale-list__cancel"
          @click="emit('cancelSale', sale)"
        >
          Annuler la vente
        </v-btn>
      </div>
    </v-card>
  </div>
</template>

<script setup lang="ts">
import type { SaleListRow } from '~/composables/useSales'

defineProps({
  sales: { type: Array as PropType<SaleListRow[]>, required: true },
})

const emit = defineEmits<{ cancelSale: [sale: SaleListRow] }>()
</script>

<style scoped>
.sale-list {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
}

.sale-list__side {
  display: grid;
  justify-items: end;
  align-content: start;
  gap: 2px;
  text-align: right;
}

.sale-list__profit {
  font-size: 18px;
}

.sale-list__cancel {
  margin-top: 6px;
  margin-right: -8px;
}
</style>
