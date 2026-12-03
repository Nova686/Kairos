import { isStillValid } from '../../../../shared/accounts/novawa-sign-in.ts'

export default defineEventHandler(async (event) => {
  requireNovawaSettings(event)
  const { pendingNovawaLink } = (await getUserSession(event)).secure ?? {}
  if (!pendingNovawaLink || !isStillValid(pendingNovawaLink.expiresAt, Date.now())) {
    throw createError({ statusCode: 404, statusMessage: 'Aucune liaison Novawa en cours' })
  }
  return { displayName: pendingNovawaLink.displayName }
})
