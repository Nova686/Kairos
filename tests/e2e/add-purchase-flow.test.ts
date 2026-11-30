import { startEndToEndServer, $fetch, fetch } from '../support/end-to-end-server.ts'
import { logIn, seedAccounts } from '../support/end-to-end-accounts.ts'

const buyerPassword = 'buyer-user-password'

describe('add purchase flow', async () => {
  const databaseUrl = await seedAccounts([
    { email: 'buyer@example.com', displayName: 'Buyer', password: buyerPassword, isAdmin: false },
  ])
  await startEndToEndServer(databaseUrl)

  it('lists the products of a two-line purchase on the stock page', async () => {
    const buyerCookie = await logIn('buyer@example.com', buyerPassword)
    const createProduct = (name: string) =>
      $fetch<{ id: string }>('/api/products', {
        method: 'POST',
        body: { name, category: 'pokemon-sealed' },
        headers: { cookie: buyerCookie },
      })
    const firstProduct = await createProduct('Display Écarlate et Violet')
    const secondProduct = await createProduct('Coffret Dresseur d’élite')

    await $fetch('/api/purchases', {
      method: 'POST',
      body: {
        purchasedOn: '2026-11-02',
        totalPriceCents: 15000,
        feesCents: 0,
        inTransit: false,
        lines: [
          { productId: firstProduct.id, condition: 'sealed-new' },
          { productId: secondProduct.id, condition: 'sealed-new' },
        ],
      },
      headers: { cookie: buyerCookie },
    })

    const stockPage = await fetch('/stock', { headers: { cookie: buyerCookie } })
    const stockPageHtml = await stockPage.text()

    expect(stockPage.status).toBe(200)
    expect(stockPageHtml).toContain('Display Écarlate et Violet')
    expect(stockPageHtml).toContain('Coffret Dresseur d’élite')
  })

  it('previews the split of a lot per unit without recording anything', async () => {
    const buyerCookie = await logIn('buyer@example.com', buyerPassword)
    const product = await $fetch<{ id: string }>('/api/products', {
      method: 'POST',
      body: { name: 'Booster Flammes Obsidiennes', category: 'pokemon-sealed' },
      headers: { cookie: buyerCookie },
    })
    const purchasesBefore = await $fetch<unknown[]>('/api/purchases', { headers: { cookie: buyerCookie } })

    const preview = await $fetch<{ allocatedPurchaseCents: number[] }>('/api/purchases/allocation-preview', {
      method: 'POST',
      body: {
        totalPriceCents: 1000,
        feesCents: 1,
        lines: [
          { productId: product.id, condition: 'sealed-new' },
          { productId: product.id, condition: 'sealed-new' },
        ],
      },
      headers: { cookie: buyerCookie },
    })
    const purchasesAfter = await $fetch<unknown[]>('/api/purchases', { headers: { cookie: buyerCookie } })

    expect(preview.allocatedPurchaseCents).toEqual([501, 500])
    expect(purchasesAfter).toHaveLength(purchasesBefore.length)
  })

  it('refuses the allocation preview to a visitor and an empty lot', async () => {
    const buyerCookie = await logIn('buyer@example.com', buyerPassword)

    const anonymousPreview = await fetch('/api/purchases/allocation-preview', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ totalPriceCents: 1000, lines: [] }),
    })
    const emptyPreview = await fetch('/api/purchases/allocation-preview', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cookie': buyerCookie },
      body: JSON.stringify({ totalPriceCents: 1000, lines: [] }),
    })

    expect(anonymousPreview.status).toBe(401)
    expect(emptyPreview.status).toBe(422)
  })

  it('suggests the grading companies already used by the buyer', async () => {
    const buyerCookie = await logIn('buyer@example.com', buyerPassword)
    const gradedCard = await $fetch<{ id: string }>('/api/products', {
      method: 'POST',
      body: { name: 'Pikachu gradé', category: 'graded-card' },
      headers: { cookie: buyerCookie },
    })
    await $fetch('/api/purchases', {
      method: 'POST',
      body: {
        purchasedOn: '2026-11-02',
        totalPriceCents: 5000,
        lines: [
          { productId: gradedCard.id, condition: 'graded', gradingCompany: 'cgc', grade: '9.5' },
          { productId: gradedCard.id, condition: 'graded', gradingCompany: 'Collect Grade', grade: '10' },
        ],
      },
      headers: { cookie: buyerCookie },
    })

    const gradingCompanies = await $fetch<string[]>('/api/stock-items/grading-companies', { headers: { cookie: buyerCookie } })
    const anonymousResponse = await fetch('/api/stock-items/grading-companies')

    expect(gradingCompanies).toEqual(['CGC', 'Collect Grade'])
    expect(anonymousResponse.status).toBe(401)
  })
})
