import { startEndToEndServer, $fetch, fetch } from '../support/end-to-end-server.ts'
import { logIn, seedAccounts } from '../support/end-to-end-accounts.ts'

const firstPassword = 'first-user-password'
const secondPassword = 'second-user-password'

const sendJson = (path: string, method: string, cookie: string, body?: unknown) =>
  fetch(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'content-type': 'application/json', cookie },
  })

type IncomingParcel = {
  purchaseId: string
  sellerLabel: string | null
  products: { productName: string, unitCount: number }[]
  unitCount: number
}

describe('deliveries', async () => {
  const databaseUrl = await seedAccounts([
    { email: 'first@example.com', displayName: 'First', password: firstPassword, isAdmin: false },
    { email: 'second@example.com', displayName: 'Second', password: secondPassword, isAdmin: false },
  ])
  await startEndToEndServer(databaseUrl)

  it('receives a multi-unit parcel at once on a chosen date', async () => {
    const firstCookie = await logIn('first@example.com', firstPassword)
    const secondCookie = await logIn('second@example.com', secondPassword)
    const elitTrainerBox = await $fetch<{ id: string }>('/api/products', {
      method: 'POST',
      body: { name: 'ETB Zygarde', category: 'pokemon-sealed' },
      headers: { cookie: firstCookie },
    })
    const display = await $fetch<{ id: string }>('/api/products', {
      method: 'POST',
      body: { name: 'Display Aquali', category: 'pokemon-sealed' },
      headers: { cookie: firstCookie },
    })
    const created = await $fetch<{ purchase: { id: string }, stockItems: { id: string }[] }>('/api/purchases', {
      method: 'POST',
      body: {
        purchasedOn: '2026-11-02',
        sellerLabel: 'Boutique du coin',
        totalPriceCents: 20000,
        inTransit: true,
        trackingReference: 'LP4242',
        lines: [
          { productId: elitTrainerBox.id, condition: 'sealed-new' },
          { productId: elitTrainerBox.id, condition: 'sealed-new' },
          { productId: elitTrainerBox.id, condition: 'sealed-new' },
          { productId: display.id, condition: 'sealed-new' },
        ],
      },
      headers: { cookie: firstCookie },
    })
    const receivePath = `/api/purchases/${created.purchase.id}/receive`

    const pendingDeliveries = await $fetch<{ incoming: IncomingParcel[] }>('/api/deliveries', { headers: { cookie: firstCookie } })
    const deliveriesPage = await fetch('/livraisons', { headers: { cookie: firstCookie } })
    const deliveriesPageHtml = await deliveriesPage.text()
    const foreignReceive = await sendJson(receivePath, 'POST', secondCookie, { receivedOn: '2026-11-04' })
    const unknownReceive = await sendJson('/api/purchases/00000000-0000-4000-8000-000000000000/receive', 'POST', firstCookie, {
      receivedOn: '2026-11-04',
    })
    const tooEarlyReceive = await sendJson(receivePath, 'POST', firstCookie, { receivedOn: '2026-11-01' })
    const futureReceive = await sendJson(receivePath, 'POST', firstCookie, { receivedOn: '2999-01-01' })
    const receivedUnits = await $fetch<{ status: string, receivedOn: string }[]>(receivePath, {
      method: 'POST',
      body: { receivedOn: '2026-11-04' },
      headers: { cookie: firstCookie },
    })
    const receivedAgain = await sendJson(receivePath, 'POST', firstCookie, { receivedOn: '2026-11-05' })
    const receivedDeliveries = await $fetch<{ incoming: IncomingParcel[] }>('/api/deliveries', { headers: { cookie: firstCookie } })
    const firstUnit = await $fetch<{ status: string, receivedOn: string }>(`/api/stock-items/${created.stockItems[0]!.id}`, {
      headers: { cookie: firstCookie },
    })

    expect(pendingDeliveries.incoming).toHaveLength(1)
    expect(pendingDeliveries.incoming[0]).toMatchObject({
      purchaseId: created.purchase.id,
      sellerLabel: 'Boutique du coin',
      unitCount: 4,
      products: [{ productName: 'Display Aquali', unitCount: 1 }, { productName: 'ETB Zygarde', unitCount: 3 }],
    })
    expect(deliveriesPage.status).toBe(200)
    expect(deliveriesPageHtml).toContain('Colis de Boutique du coin')
    expect(deliveriesPageHtml).toContain('ETB Zygarde ×3')
    expect(deliveriesPageHtml).toContain('LP4242')
    expect(deliveriesPageHtml).toContain('Autre date')
    expect(foreignReceive.status).toBe(404)
    expect(unknownReceive.status).toBe(404)
    expect(tooEarlyReceive.status).toBe(422)
    expect(futureReceive.status).toBe(422)
    expect(receivedUnits).toHaveLength(4)
    expect(receivedUnits.every(receivedUnit => receivedUnit.status === 'in-stock' && receivedUnit.receivedOn === '2026-11-04')).toBe(true)
    expect(receivedAgain.status).toBe(409)
    expect(receivedDeliveries.incoming).toEqual([])
    expect(firstUnit).toMatchObject({ status: 'in-stock', receivedOn: '2026-11-04' })
  })

  it('marks a sale delivered on another date than today and refuses a future one', async () => {
    const firstCookie = await logIn('first@example.com', firstPassword)
    const product = await $fetch<{ id: string }>('/api/products', {
      method: 'POST',
      body: { name: 'Coffret Ectoplasma', category: 'pokemon-sealed' },
      headers: { cookie: firstCookie },
    })
    const purchase = await $fetch<{ stockItems: { id: string }[] }>('/api/purchases', {
      method: 'POST',
      body: {
        purchasedOn: '2026-11-02',
        totalPriceCents: 3000,
        lines: [{ productId: product.id, condition: 'sealed-new' }],
      },
      headers: { cookie: firstCookie },
    })
    const created = await $fetch<{ sale: { id: string } }>('/api/sales', {
      method: 'POST',
      body: {
        soldOn: '2026-11-03',
        platform: 'Vinted',
        totalPriceCents: 5000,
        trackingReference: 'LP5151',
        stockItemIds: purchase.stockItems.map(stockItem => stockItem.id),
      },
      headers: { cookie: firstCookie },
    })
    const deliveredPath = `/api/sales/${created.sale.id}/delivered`

    const futureDelivered = await sendJson(deliveredPath, 'POST', firstCookie, { deliveredOn: '2999-01-01' })
    const tooEarlyDelivered = await sendJson(deliveredPath, 'POST', firstCookie, { deliveredOn: '2026-11-02' })
    const delivered = await $fetch<{ deliveredOn: string }>(deliveredPath, {
      method: 'POST',
      body: { deliveredOn: '2026-11-06' },
      headers: { cookie: firstCookie },
    })

    expect(futureDelivered.status).toBe(422)
    expect(tooEarlyDelivered.status).toBe(422)
    expect(delivered.deliveredOn).toBe('2026-11-06')
  })
})
