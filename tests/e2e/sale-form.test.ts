import { startEndToEndServer, $fetch, fetch } from '../support/end-to-end-server.ts'
import { formatEuros } from '../../app/utils/format-euros.ts'
import { logIn, seedAccounts } from '../support/end-to-end-accounts.ts'

const sellerPassword = 'seller-user-password'

describe('new sale form', async () => {
  const databaseUrl = await seedAccounts([
    { email: 'seller@example.com', displayName: 'Seller', password: sellerPassword, isAdmin: false },
  ])
  await startEndToEndServer(databaseUrl)

  it('preselects the linked stock items as one row per product and suggests the last packaging cost', async () => {
    const cookie = await logIn('seller@example.com', sellerPassword)
    const product = await $fetch<{ id: string }>('/api/products', {
      method: 'POST',
      body: { name: 'Display Zygarde', category: 'pokemon-sealed' },
      headers: { cookie },
    })
    const purchase = await $fetch<{ stockItems: { id: string }[] }>('/api/purchases', {
      method: 'POST',
      body: {
        purchasedOn: '2026-11-02',
        totalPriceCents: 4000,
        lines: [
          { productId: product.id, condition: 'sealed-new', allocatedPurchaseCents: 1000 },
          { productId: product.id, condition: 'sealed-new', allocatedPurchaseCents: 1000 },
          { productId: product.id, condition: 'sealed-new', allocatedPurchaseCents: 1000 },
          { productId: product.id, condition: 'sealed-new', allocatedPurchaseCents: 1000 },
        ],
      },
      headers: { cookie },
    })
    const [soldStockItem, firstLinkedStockItem, secondLinkedStockItem] = purchase.stockItems
    const packagingCostBeforeAnySale = await $fetch<{ packagingCostCents: number | null }>('/api/sales/latest-packaging-cost', { headers: { cookie } })
    await $fetch('/api/sales', {
      method: 'POST',
      body: {
        soldOn: '2026-11-03',
        platform: 'Vinted',
        totalPriceCents: 2000,
        packagingCostCents: 50,
        stockItemIds: [soldStockItem!.id],
      },
      headers: { cookie },
    })
    const packagingCostAfterSale = await $fetch<{ packagingCostCents: number | null }>('/api/sales/latest-packaging-cost', { headers: { cookie } })

    const saleFormPage = await fetch(
      `/ventes/nouvelle?exemplaires=${firstLinkedStockItem!.id},${soldStockItem!.id},${secondLinkedStockItem!.id}`,
      { headers: { cookie } },
    )
    const saleFormPageHtml = await saleFormPage.text()

    expect(packagingCostBeforeAnySale).toEqual({ packagingCostCents: null })
    expect(packagingCostAfterSale).toEqual({ packagingCostCents: 50 })
    expect(saleFormPage.status).toBe(200)
    expect(saleFormPageHtml).toContain('Display Zygarde · neuf scellé')
    expect(saleFormPageHtml).toMatch(/class="sale-stock-picker__quantity"[^>]*>2</)
    expect(saleFormPageHtml).toContain('Plus d’options')
    expect(saleFormPageHtml).toContain(`Emballage ${formatEuros(50)}`)
  })
})
