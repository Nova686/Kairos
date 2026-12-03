import { buildAuthorizationUrl, calculatePKCECodeChallenge, randomNonce, randomPKCECodeVerifier, randomState } from 'openid-client'
import {
  failedNovawaSignInDestination,
  novawaCallbackPath,
  novawaFlowLifetimeMilliseconds,
  novawaScope,
  novawaSilentGuardCookieName,
  toSafeReturnPath,
} from '../../../../shared/accounts/novawa-sign-in.ts'

export default defineEventHandler(async (event) => {
  const novawaSettings = requireNovawaSettings(event)
  const query = getQuery(event)
  const isSilent = query.silent === '1'
  if (isSilent && getCookie(event, novawaSilentGuardCookieName)) {
    return sendRedirect(event, '/connexion')
  }
  const configuration = await loadNovawaConfiguration(novawaSettings).catch(() => null)
  if (!configuration) {
    return sendRedirect(event, failedNovawaSignInDestination(isSilent))
  }
  const signInFlow = {
    state: randomState(),
    nonce: randomNonce(),
    codeVerifier: randomPKCECodeVerifier(),
    redirectUri: `${readPublicOrigin(event)}${novawaCallbackPath}`,
    returnPath: toSafeReturnPath(query.returnTo),
    isSilent,
    expiresAt: Date.now() + novawaFlowLifetimeMilliseconds,
  }
  await setUserSession(event, { secure: { novawaSignInFlow: signInFlow } })
  if (isSilent) {
    setNovawaSilentGuard(event)
  }
  const authorizationUrl = buildAuthorizationUrl(configuration, {
    redirect_uri: signInFlow.redirectUri,
    scope: novawaScope,
    state: signInFlow.state,
    nonce: signInFlow.nonce,
    code_challenge: await calculatePKCECodeChallenge(signInFlow.codeVerifier),
    code_challenge_method: 'S256',
    ...(isSilent ? { prompt: 'none' } : {}),
  })
  return sendRedirect(event, authorizationUrl.href)
})
