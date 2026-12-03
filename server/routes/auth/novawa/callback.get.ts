import type { H3Event } from 'h3'
import type { SecureSessionData } from '#auth-utils'
import { authorizationCodeGrant } from 'openid-client'
import {
  decideNovawaCallbackOutcome,
  failedNovawaSignInDestination,
  isStillValid,
  novawaAlreadyLinkedDestination,
  novawaLinkPagePath,
  novawaPendingLinkLifetimeMilliseconds,
} from '../../../../shared/accounts/novawa-sign-in.ts'
import {
  findUserLinkedToNovawa,
  linkNovawaIdentity,
  NovawaIdentityAlreadyLinkedError,
} from '../../../domain/accounts/novawa-identities.ts'

type NovawaIdentityClaims = { sub: string, name?: unknown }
type NovawaSignInFlow = NonNullable<SecureSessionData['novawaSignInFlow']>

const exchangeAuthorizationCode = async (event: H3Event, signInFlow: NovawaSignInFlow) => {
  const configuration = await loadNovawaConfiguration(requireNovawaSettings(event))
  const callbackUrl = new URL(signInFlow.redirectUri)
  callbackUrl.search = getRequestURL(event).search
  const tokens = await authorizationCodeGrant(configuration, callbackUrl, {
    pkceCodeVerifier: signInFlow.codeVerifier,
    expectedState: signInFlow.state,
    expectedNonce: signInFlow.nonce,
    idTokenExpected: true,
  })
  const claims = tokens.claims() as NovawaIdentityClaims | undefined
  if (!claims || !tokens.id_token) {
    return null
  }
  return { claims, idToken: tokens.id_token }
}

export default defineEventHandler(async (event) => {
  requireNovawaSettings(event)
  const { user: currentUser, secure } = await getUserSession(event)
  const { novawaSignInFlow: signInFlow, ...remainingSecureData } = secure ?? {}
  await replaceUserSession(event, { user: currentUser, secure: remainingSecureData })
  if (!signInFlow || !isStillValid(signInFlow.expiresAt, Date.now())) {
    return sendRedirect(event, failedNovawaSignInDestination(false))
  }
  if (getQuery(event).error !== undefined) {
    return sendRedirect(event, failedNovawaSignInDestination(signInFlow.isSilent))
  }
  const signedInIdentity = await exchangeAuthorizationCode(event, signInFlow).catch(() => null)
  if (!signedInIdentity) {
    return sendRedirect(event, failedNovawaSignInDestination(signInFlow.isSilent))
  }
  const database = await useDatabase()
  const linkedUser = await findUserLinkedToNovawa(database, signedInIdentity.claims.sub)
  const outcome = decideNovawaCallbackOutcome(linkedUser?.id ?? null, currentUser?.id ?? null)
  if (outcome === 'sign-in-linked-user' && linkedUser) {
    await replaceUserSession(event, { user: linkedUser, secure: { novawaIdToken: signedInIdentity.idToken } })
    return sendRedirect(event, signInFlow.returnPath)
  }
  if (outcome === 'refuse-identity-linked-elsewhere') {
    return sendRedirect(event, novawaAlreadyLinkedDestination)
  }
  if (outcome === 'link-current-user' && currentUser) {
    const isLinked = await linkNovawaIdentity(database, signedInIdentity.claims.sub, currentUser.id).then(
      () => true,
      (linkFailure: unknown) => {
        if (linkFailure instanceof NovawaIdentityAlreadyLinkedError) return false
        throw linkFailure
      },
    )
    if (!isLinked) {
      return sendRedirect(event, novawaAlreadyLinkedDestination)
    }
    await setUserSession(event, { secure: { novawaIdToken: signedInIdentity.idToken } })
    return sendRedirect(event, signInFlow.returnPath)
  }
  await replaceUserSession(event, {
    secure: {
      pendingNovawaLink: {
        sub: signedInIdentity.claims.sub,
        displayName: typeof signedInIdentity.claims.name === 'string' ? signedInIdentity.claims.name : '',
        idToken: signedInIdentity.idToken,
        returnPath: signInFlow.returnPath,
        expiresAt: Date.now() + novawaPendingLinkLifetimeMilliseconds,
      },
    },
  })
  return sendRedirect(event, novawaLinkPagePath)
})
