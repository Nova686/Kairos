export type NovawaSettings = {
  issuer: string
  clientId: string
  clientSecret: string
}

export type NovawaCallbackOutcome =
  | 'sign-in-linked-user'
  | 'refuse-identity-linked-elsewhere'
  | 'link-current-user'
  | 'ask-local-sign-in'

export const novawaScope = 'openid profile email'
export const novawaCallbackPath = '/auth/novawa/callback'
export const novawaLinkPagePath = '/lier-novawa'
export const novawaSilentGuardCookieName = 'kairos-novawa-silent-attempt'
export const novawaSilentGuardSeconds = 5 * 60
export const novawaFlowLifetimeMilliseconds = 10 * 60 * 1000
export const novawaPendingLinkLifetimeMilliseconds = 10 * 60 * 1000
export const novawaSignInFailureQueryValue = 'echec'
export const novawaAlreadyLinkedQueryValue = 'deja-lie'
export const novawaAlreadyLinkedDestination = `/reglages?novawa=${novawaAlreadyLinkedQueryValue}`

const loopbackHostnames = new Set(['localhost', '127.0.0.1', '[::1]'])

export const readNovawaSettings = (rawSettings: Partial<Record<keyof NovawaSettings, unknown>> | undefined): NovawaSettings | null => {
  const issuer = String(rawSettings?.issuer ?? '').trim()
  const clientId = String(rawSettings?.clientId ?? '').trim()
  const clientSecret = String(rawSettings?.clientSecret ?? '')
  if (issuer === '' || clientId === '' || clientSecret === '') {
    return null
  }
  return { issuer, clientId, clientSecret }
}

export const isLoopbackHttpIssuer = (issuer: string): boolean => {
  const issuerUrl = new URL(issuer)
  return issuerUrl.protocol === 'http:' && loopbackHostnames.has(issuerUrl.hostname)
}

export const decideNovawaCallbackOutcome = (
  linkedUserId: string | null,
  currentUserId: string | null,
): NovawaCallbackOutcome => {
  if (linkedUserId !== null) {
    return currentUserId === null || currentUserId === linkedUserId ? 'sign-in-linked-user' : 'refuse-identity-linked-elsewhere'
  }
  return currentUserId === null ? 'ask-local-sign-in' : 'link-current-user'
}

const firstPrintableCharacterCode = 32

const containsControlCharacter = (text: string): boolean =>
  [...text].some(character => character.charCodeAt(0) < firstPrintableCharacterCode)

export const toSafeReturnPath = (requestedPath: unknown): string => {
  if (
    typeof requestedPath !== 'string'
    || !requestedPath.startsWith('/')
    || requestedPath.startsWith('//')
    || requestedPath.includes('\\')
    || containsControlCharacter(requestedPath)
  ) {
    return '/'
  }
  return requestedPath
}

export const isStillValid = (expiresAt: number | undefined, currentTime: number): boolean =>
  expiresAt !== undefined && currentTime < expiresAt

export const novawaSignInPath = (returnPath: string, isSilent: boolean): string => {
  const signInQuery = new URLSearchParams(isSilent ? { silent: '1' } : {})
  if (toSafeReturnPath(returnPath) !== '/') {
    signInQuery.set('returnTo', returnPath)
  }
  const queryText = signInQuery.toString()
  return queryText === '' ? '/auth/novawa/login' : `/auth/novawa/login?${queryText}`
}

export const failedNovawaSignInDestination =(wasSilent: boolean): string =>
  wasSilent ? '/connexion' : `/connexion?novawa=${novawaSignInFailureQueryValue}`
