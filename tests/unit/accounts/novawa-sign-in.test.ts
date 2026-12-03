import {
  decideNovawaCallbackOutcome,
  failedNovawaSignInDestination,
  isLoopbackHttpIssuer,
  isStillValid,
  novawaSignInPath,
  readNovawaSettings,
  toSafeReturnPath,
} from '../../../shared/accounts/novawa-sign-in.ts'

describe('readNovawaSettings', () => {
  it('disables Novawa sign in when the issuer is empty', () => {
    expect(readNovawaSettings({ issuer: '', clientId: 'kairos', clientSecret: 'secret' })).toBeNull()
    expect(readNovawaSettings(undefined)).toBeNull()
  })

  it('disables Novawa sign in when the client id or secret is missing', () => {
    expect(readNovawaSettings({ issuer: 'https://novawa.fr/oidc', clientId: '', clientSecret: 'secret' })).toBeNull()
    expect(readNovawaSettings({ issuer: 'https://novawa.fr/oidc', clientId: 'kairos', clientSecret: '' })).toBeNull()
  })

  it('reads a complete configuration with the issuer trimmed', () => {
    expect(readNovawaSettings({ issuer: ' https://novawa.fr/oidc ', clientId: 'kairos', clientSecret: 'secret' }))
      .toEqual({ issuer: 'https://novawa.fr/oidc', clientId: 'kairos', clientSecret: 'secret' })
  })
})

describe('isLoopbackHttpIssuer', () => {
  it('accepts plain http only on the local machine', () => {
    expect(isLoopbackHttpIssuer('http://localhost:3100/oidc')).toBe(true)
    expect(isLoopbackHttpIssuer('http://127.0.0.1:4000/oidc')).toBe(true)
    expect(isLoopbackHttpIssuer('http://[::1]:4000/oidc')).toBe(true)
  })

  it('refuses plain http on any other host, and never applies to https', () => {
    expect(isLoopbackHttpIssuer('http://novawa.fr/oidc')).toBe(false)
    expect(isLoopbackHttpIssuer('https://localhost/oidc')).toBe(false)
  })
})

describe('decideNovawaCallbackOutcome', () => {
  it('opens the session of the user the Novawa identity is linked to', () => {
    expect(decideNovawaCallbackOutcome('user-a', null)).toBe('sign-in-linked-user')
    expect(decideNovawaCallbackOutcome('user-a', 'user-a')).toBe('sign-in-linked-user')
  })

  it('refuses an identity linked to another user than the one signed in', () => {
    expect(decideNovawaCallbackOutcome('user-a', 'user-b')).toBe('refuse-identity-linked-elsewhere')
  })

  it('links an unknown identity to the user already signed in', () => {
    expect(decideNovawaCallbackOutcome(null, 'user-b')).toBe('link-current-user')
  })

  it('asks for a local sign in when the identity is unknown and nobody is signed in', () => {
    expect(decideNovawaCallbackOutcome(null, null)).toBe('ask-local-sign-in')
  })
})

describe('toSafeReturnPath', () => {
  it('keeps a path of this site', () => {
    expect(toSafeReturnPath('/stock?vue=liste')).toBe('/stock?vue=liste')
  })

  it('falls back to the home page for anything that could leave the site', () => {
    expect(toSafeReturnPath('https://evil.example/')).toBe('/')
    expect(toSafeReturnPath('//evil.example/')).toBe('/')
    expect(toSafeReturnPath('/\\evil.example/')).toBe('/')
    expect(toSafeReturnPath('/\t/evil.example/')).toBe('/')
    expect(toSafeReturnPath(undefined)).toBe('/')
    expect(toSafeReturnPath(['/stock'])).toBe('/')
  })
})

describe('novawaSignInPath', () => {
  it('starts an interactive sign in without parameters towards the home page', () => {
    expect(novawaSignInPath('/', false)).toBe('/auth/novawa/login')
  })

  it('starts a silent sign in that comes back to the requested page', () => {
    expect(novawaSignInPath('/stock?vue=liste', true)).toBe('/auth/novawa/login?silent=1&returnTo=%2Fstock%3Fvue%3Dliste')
  })

  it('drops a return path that could leave the site', () => {
    expect(novawaSignInPath('//evil.example/', true)).toBe('/auth/novawa/login?silent=1')
  })
})

describe('isStillValid', () => {
  it('accepts a deadline in the future only', () => {
    expect(isStillValid(2000, 1999)).toBe(true)
    expect(isStillValid(2000, 2000)).toBe(false)
    expect(isStillValid(undefined, 0)).toBe(false)
  })
})

describe('failedNovawaSignInDestination', () => {
  it('shows the plain login page after a silent attempt, with a warning after an interactive one', () => {
    expect(failedNovawaSignInDestination(true)).toBe('/connexion')
    expect(failedNovawaSignInDestination(false)).toBe('/connexion?novawa=echec')
  })
})
