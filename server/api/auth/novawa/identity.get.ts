import { findNovawaLinkDate } from '../../../domain/accounts/novawa-identities.ts'

export default defineEventHandler(async (event) => {
  requireNovawaSettings(event)
  const sessionUser = await requireSessionUser(event)
  const linkedAt = await findNovawaLinkDate(await useDatabase(), sessionUser.id)
  return { linkedAt: linkedAt?.toISOString() ?? null }
})
