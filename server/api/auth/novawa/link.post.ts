import { isStillValid } from '../../../../shared/accounts/novawa-sign-in.ts'
import { linkNovawaIdentity, NovawaIdentityAlreadyLinkedError } from '../../../domain/accounts/novawa-identities.ts'

export default defineEventHandler(async (event) => {
  requireNovawaSettings(event)
  const { email, password } = await readBodyOr422(event, loginCredentialsSchema)
  const { pendingNovawaLink } = (await getUserSession(event)).secure ?? {}
  if (!pendingNovawaLink || !isStillValid(pendingNovawaLink.expiresAt, Date.now())) {
    throw createError({ statusCode: 410, statusMessage: 'La liaison avec Novawa a expiré. Reconnectez-vous avec Novawa.' })
  }
  const sessionUser = await authenticateLoginAttempt(event, email, password)
  await linkNovawaIdentity(await useDatabase(), pendingNovawaLink.sub, sessionUser.id).catch((linkFailure: unknown) => {
    if (linkFailure instanceof NovawaIdentityAlreadyLinkedError) {
      throw createError({ statusCode: 409, statusMessage: 'Ce compte Kairos est déjà lié à un autre compte Novawa.' })
    }
    throw linkFailure
  })
  await replaceUserSession(event, { user: sessionUser, secure: { novawaIdToken: pendingNovawaLink.idToken } })
  return { user: sessionUser, returnPath: pendingNovawaLink.returnPath }
})
