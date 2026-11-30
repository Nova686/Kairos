import { startEndToEndServer, $fetch, fetch } from '../support/end-to-end-server.ts'
import { logIn, seedAccounts } from '../support/end-to-end-accounts.ts'

const sellerPassword = 'seller-user-password'
const otherSellerPassword = 'other-seller-password'

const sendJson = (path: string, method: string, cookie: string, body?: unknown) =>
  fetch(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'content-type': 'application/json', cookie },
  })

interface SavedPlatformFeeRate {
  id: string
  platform: string
  feeBasisPoints: number
  fixedFeeCents: number
}

describe('platform fee rates', async () => {
  const databaseUrl = await seedAccounts([
    { email: 'seller@example.com', displayName: 'Seller', password: sellerPassword, isAdmin: false },
    { email: 'other-seller@example.com', displayName: 'Other seller', password: otherSellerPassword, isAdmin: false },
  ])
  await startEndToEndServer(databaseUrl)

  it('answers 401 without a session', async () => {
    expect((await fetch('/api/platform-fee-rates')).status).toBe(401)
    expect((await fetch('/api/sales/latest-packaging-cost')).status).toBe(401)
  })

  it('saves a rate once per platform whatever its case, renames it and deletes it', async () => {
    const cookie = await logIn('seller@example.com', sellerPassword)
    const otherCookie = await logIn('other-seller@example.com', otherSellerPassword)

    const created = await $fetch<SavedPlatformFeeRate>('/api/platform-fee-rates', {
      method: 'POST',
      body: { platform: ' Vinted ', feeBasisPoints: 500, fixedFeeCents: 70 },
      headers: { cookie },
    })
    const upserted = await $fetch<SavedPlatformFeeRate>('/api/platform-fee-rates', {
      method: 'POST',
      body: { platform: 'vinted', feeBasisPoints: 800, fixedFeeCents: 0 },
      headers: { cookie },
    })
    const ebay = await $fetch<SavedPlatformFeeRate>('/api/platform-fee-rates', {
      method: 'POST',
      body: { platform: 'eBay', feeBasisPoints: 1290, fixedFeeCents: 0 },
      headers: { cookie },
    })
    const renamed = await sendJson(`/api/platform-fee-rates/${ebay.id}`, 'PATCH', cookie, { platform: 'Ebay.fr', feeBasisPoints: 1200, fixedFeeCents: 30 })
    const renameCollision = await sendJson(`/api/platform-fee-rates/${ebay.id}`, 'PATCH', cookie, { platform: 'VINTED', feeBasisPoints: 1, fixedFeeCents: 0 })
    const foreignPatch = await sendJson(`/api/platform-fee-rates/${ebay.id}`, 'PATCH', otherCookie, { platform: 'eBay', feeBasisPoints: 0, fixedFeeCents: 0 })
    const foreignDelete = await sendJson(`/api/platform-fee-rates/${ebay.id}`, 'DELETE', otherCookie)
    const invalidRate = await sendJson('/api/platform-fee-rates', 'POST', cookie, { platform: 'Vinted', feeBasisPoints: 10001, fixedFeeCents: 0 })
    const listedRates = await $fetch<SavedPlatformFeeRate[]>('/api/platform-fee-rates', { headers: { cookie } })
    const otherListedRates = await $fetch<SavedPlatformFeeRate[]>('/api/platform-fee-rates', { headers: { cookie: otherCookie } })
    const deletion = await sendJson(`/api/platform-fee-rates/${created.id}`, 'DELETE', cookie)
    const ratesAfterDeletion = await $fetch<SavedPlatformFeeRate[]>('/api/platform-fee-rates', { headers: { cookie } })

    expect(created).toMatchObject({ platform: 'Vinted', feeBasisPoints: 500, fixedFeeCents: 70 })
    expect(upserted).toEqual({ id: created.id, platform: 'vinted', feeBasisPoints: 800, fixedFeeCents: 0 })
    expect(renamed.status).toBe(200)
    expect(renameCollision.status).toBe(409)
    expect(foreignPatch.status).toBe(404)
    expect(foreignDelete.status).toBe(404)
    expect(invalidRate.status).toBe(422)
    expect(listedRates).toEqual([
      { id: ebay.id, platform: 'Ebay.fr', feeBasisPoints: 1200, fixedFeeCents: 30 },
      upserted,
    ])
    expect(otherListedRates).toEqual([])
    expect(deletion.status).toBe(204)
    expect(ratesAfterDeletion.map(rate => rate.platform)).toEqual(['Ebay.fr'])
  })

  it('lists the saved rates on the settings page', async () => {
    const cookie = await logIn('other-seller@example.com', otherSellerPassword)
    await $fetch('/api/platform-fee-rates', {
      method: 'POST',
      body: { platform: 'Cardmarket', feeBasisPoints: 550, fixedFeeCents: 0 },
      headers: { cookie },
    })

    const settingsPage = await fetch('/reglages', { headers: { cookie } })
    const settingsPageHtml = await settingsPage.text()

    expect(settingsPage.status).toBe(200)
    expect(settingsPageHtml).toContain('Plateformes de vente')
    expect(settingsPageHtml).toContain('Cardmarket')
    expect(settingsPageHtml).toContain('5,5 %')
  })
})
