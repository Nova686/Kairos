import type { KairosDatabase } from '../../../server/database/open-database.ts'
import { platformFeeRates, users } from '../../../server/database/schema/index.ts'
import {
  deletePlatformFeeRate,
  listPlatformFeeRates,
  savePlatformFeeRate,
  updatePlatformFeeRate,
} from '../../../server/domain/sales/platform-fee-rates-service.ts'
import { createTestDatabase } from '../../support/create-test-database.ts'

const insertOwner = async (database: KairosDatabase, email: string): Promise<string> => {
  const [owner] = await database.insert(users).values({ email, displayName: email, passwordHash: 'x' }).returning()
  return owner!.id
}

describe('savePlatformFeeRate', () => {
  it('creates a rate, then updates it when the same platform comes back with another case', async () => {
    const database = await createTestDatabase()
    const ownerId = await insertOwner(database, 'a@example.com')

    const createdRate = await savePlatformFeeRate(database, ownerId, { platform: ' Vinted ', feeBasisPoints: 500, fixedFeeCents: 70 })
    const updatedRate = await savePlatformFeeRate(database, ownerId, { platform: 'VINTED', feeBasisPoints: 800, fixedFeeCents: 0 })

    expect(createdRate).toMatchObject({ platform: 'Vinted', feeBasisPoints: 500, fixedFeeCents: 70 })
    expect(updatedRate).toEqual({ id: createdRate.id, platform: 'VINTED', feeBasisPoints: 800, fixedFeeCents: 0 })
    expect(await listPlatformFeeRates(database, ownerId)).toEqual([updatedRate])
  })

  it('keeps the rates of each owner apart', async () => {
    const database = await createTestDatabase()
    const ownerId = await insertOwner(database, 'a@example.com')
    const otherOwnerId = await insertOwner(database, 'b@example.com')

    await savePlatformFeeRate(database, ownerId, { platform: 'Vinted', feeBasisPoints: 500, fixedFeeCents: 70 })
    await savePlatformFeeRate(database, otherOwnerId, { platform: 'vinted', feeBasisPoints: 900, fixedFeeCents: 0 })

    expect(await listPlatformFeeRates(database, ownerId)).toMatchObject([{ platform: 'Vinted', feeBasisPoints: 500 }])
    expect(await listPlatformFeeRates(database, otherOwnerId)).toMatchObject([{ platform: 'vinted', feeBasisPoints: 900 }])
  })
})

describe('listPlatformFeeRates', () => {
  it('lists the platforms alphabetically whatever their case', async () => {
    const database = await createTestDatabase()
    const ownerId = await insertOwner(database, 'a@example.com')
    for (const platform of ['Vinted', 'eBay', 'Cardmarket']) {
      await savePlatformFeeRate(database, ownerId, { platform, feeBasisPoints: 100, fixedFeeCents: 0 })
    }

    const listedRates = await listPlatformFeeRates(database, ownerId)

    expect(listedRates.map(rate => rate.platform)).toEqual(['Cardmarket', 'eBay', 'Vinted'])
  })
})

describe('updatePlatformFeeRate', () => {
  it('renames and reprices a rate', async () => {
    const database = await createTestDatabase()
    const ownerId = await insertOwner(database, 'a@example.com')
    const createdRate = await savePlatformFeeRate(database, ownerId, { platform: 'Vintd', feeBasisPoints: 500, fixedFeeCents: 70 })

    const updatedRate = await updatePlatformFeeRate(database, ownerId, createdRate.id, { platform: 'Vinted ', feeBasisPoints: 450, fixedFeeCents: 0 })

    expect(updatedRate).toEqual({ id: createdRate.id, platform: 'Vinted', feeBasisPoints: 450, fixedFeeCents: 0 })
  })

  it('refuses a rename onto another platform of the owner, whatever its case', async () => {
    const database = await createTestDatabase()
    const ownerId = await insertOwner(database, 'a@example.com')
    await savePlatformFeeRate(database, ownerId, { platform: 'Vinted', feeBasisPoints: 500, fixedFeeCents: 0 })
    const ebayRate = await savePlatformFeeRate(database, ownerId, { platform: 'eBay', feeBasisPoints: 1290, fixedFeeCents: 0 })

    await expect(updatePlatformFeeRate(database, ownerId, ebayRate.id, { platform: 'vinted', feeBasisPoints: 1, fixedFeeCents: 0 }))
      .rejects.toMatchObject({ cause: { code: '23505', constraint: 'platform_fee_rates_owner_id_platform_unique' } })
  })

  it('answers 404 for the rate of another owner', async () => {
    const database = await createTestDatabase()
    const ownerId = await insertOwner(database, 'a@example.com')
    const otherOwnerId = await insertOwner(database, 'b@example.com')
    const createdRate = await savePlatformFeeRate(database, ownerId, { platform: 'Vinted', feeBasisPoints: 500, fixedFeeCents: 0 })

    await expect(updatePlatformFeeRate(database, otherOwnerId, createdRate.id, { platform: 'Vinted', feeBasisPoints: 0, fixedFeeCents: 0 }))
      .rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('deletePlatformFeeRate', () => {
  it('deletes the owner rate and answers 404 for another owner or a malformed id', async () => {
    const database = await createTestDatabase()
    const ownerId = await insertOwner(database, 'a@example.com')
    const otherOwnerId = await insertOwner(database, 'b@example.com')
    const createdRate = await savePlatformFeeRate(database, ownerId, { platform: 'Vinted', feeBasisPoints: 500, fixedFeeCents: 0 })

    await expect(deletePlatformFeeRate(database, otherOwnerId, createdRate.id)).rejects.toMatchObject({ statusCode: 404 })
    await expect(deletePlatformFeeRate(database, ownerId, 'not-a-uuid')).rejects.toMatchObject({ statusCode: 404 })
    await deletePlatformFeeRate(database, ownerId, createdRate.id)

    expect(await database.select().from(platformFeeRates)).toEqual([])
  })
})

describe('platform_fee_rates table', () => {
  it('refuses a rate above 100 % or a negative fixed fee', async () => {
    const database = await createTestDatabase()
    const ownerId = await insertOwner(database, 'a@example.com')

    await expect(database.insert(platformFeeRates).values({ ownerId, platform: 'A', feeBasisPoints: 10001 }))
      .rejects.toMatchObject({ cause: { code: '23514' } })
    await expect(database.insert(platformFeeRates).values({ ownerId, platform: 'B', fixedFeeCents: -1 }))
      .rejects.toMatchObject({ cause: { code: '23514' } })
  })
})
