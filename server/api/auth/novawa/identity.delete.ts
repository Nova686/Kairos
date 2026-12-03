import { unlinkNovawaIdentity } from '../../../domain/accounts/novawa-identities.ts'

export default defineEventHandler(async (event) => {
  requireNovawaSettings(event)
  const sessionUser = await requireSessionUser(event)
  await unlinkNovawaIdentity(await useDatabase(), sessionUser.id)
  setResponseStatus(event, 204)
  return null
})
