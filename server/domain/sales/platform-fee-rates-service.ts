import { and, asc, eq, sql } from 'drizzle-orm'
import type { KairosDatabase } from '../../database/open-database.ts'
import { platformFeeRates } from '../../database/schema/index.ts'
import type { PlatformFeeRateDraft, PlatformFeeRateRow } from '../../../shared/sales/platform-fee-rate-schema.ts'
import { findOwnedOr404 } from '../ownership/find-owned-or-404.ts'

const platformFeeRateColumns = {
  id: platformFeeRates.id,
  platform: platformFeeRates.platform,
  feeBasisPoints: platformFeeRates.feeBasisPoints,
  fixedFeeCents: platformFeeRates.fixedFeeCents,
}

const trimmedDraft = (draft: PlatformFeeRateDraft): PlatformFeeRateDraft => ({ ...draft, platform: draft.platform.trim() })

export const listPlatformFeeRates = (database: KairosDatabase, ownerId: string): Promise<PlatformFeeRateRow[]> =>
  database
    .select(platformFeeRateColumns)
    .from(platformFeeRates)
    .where(eq(platformFeeRates.ownerId, ownerId))
    .orderBy(asc(sql`lower(${platformFeeRates.platform})`))

export const savePlatformFeeRate = async (
  database: KairosDatabase,
  ownerId: string,
  draft: PlatformFeeRateDraft,
): Promise<PlatformFeeRateRow> => {
  const savedDraft = trimmedDraft(draft)
  const [updatedRate] = await database
    .update(platformFeeRates)
    .set(savedDraft)
    .where(and(
      eq(platformFeeRates.ownerId, ownerId),
      sql`lower(${platformFeeRates.platform}) = lower(${savedDraft.platform})`,
    ))
    .returning(platformFeeRateColumns)
  if (updatedRate) {
    return updatedRate
  }
  const [createdRate] = await database
    .insert(platformFeeRates)
    .values({ ownerId, ...savedDraft })
    .returning(platformFeeRateColumns)
  return createdRate!
}

export const updatePlatformFeeRate = async (
  database: KairosDatabase,
  ownerId: string,
  rateId: string,
  draft: PlatformFeeRateDraft,
): Promise<PlatformFeeRateRow> => {
  await findOwnedOr404(database, platformFeeRates, rateId, ownerId)
  const [updatedRate] = await database
    .update(platformFeeRates)
    .set(trimmedDraft(draft))
    .where(and(eq(platformFeeRates.id, rateId), eq(platformFeeRates.ownerId, ownerId)))
    .returning(platformFeeRateColumns)
  return updatedRate!
}

export const deletePlatformFeeRate = async (database: KairosDatabase, ownerId: string, rateId: string): Promise<void> => {
  await findOwnedOr404(database, platformFeeRates, rateId, ownerId)
  await database
    .delete(platformFeeRates)
    .where(and(eq(platformFeeRates.id, rateId), eq(platformFeeRates.ownerId, ownerId)))
}
