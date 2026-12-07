import { startEndToEndServer, fetch } from '../support/end-to-end-server.ts'
import { seedAccounts } from '../support/end-to-end-accounts.ts'
import { startFakeNovawaProvider, type FakeNovawaIdentity } from '../support/fake-novawa-provider.ts'

const novawaClientId = 'kairos'
const novawaClientSecret = 'kairos-client-secret'
const novawaVariableNames = ['NUXT_NOVAWA_ISSUER', 'NUXT_NOVAWA_CLIENT_ID', 'NUXT_NOVAWA_CLIENT_SECRET'] as const

const firstMemberEmail = 'first@example.com'
const firstMemberPassword = 'first-member-password'
const secondMemberEmail = 'second@example.com'
const secondMemberPassword = 'second-member-password'
const thirdMemberEmail = 'third@example.com'
const thirdMemberPassword = 'third-member-password'

const firstNovawaIdentity: FakeNovawaIdentity = { sub: 'novawa-first', name: 'Première Personne', email: firstMemberEmail }
const secondNovawaIdentity: FakeNovawaIdentity = { sub: 'novawa-second', name: 'Deuxième Personne', email: secondMemberEmail }

const createBrowser = () => {
  const cookies = new Map<string, string>()

  const rememberCookies = (response: Response): void => {
    for (const setCookie of response.headers.getSetCookie()) {
      const [nameAndValue = '', ...attributes] = setCookie.split(';')
      const separatorIndex = nameAndValue.indexOf('=')
      const cookieName = nameAndValue.slice(0, separatorIndex).trim()
      const cookieValue = nameAndValue.slice(separatorIndex + 1).trim()
      const isExpired = attributes.some(attribute => /^\s*max-age=0\s*$/i.test(attribute)) || cookieValue === ''
      if (isExpired) cookies.delete(cookieName)
      else cookies.set(cookieName, cookieValue)
    }
  }

  const request = async (path: string, init: RequestInit = {}): Promise<Response> => {
    const headers = new Headers(init.headers)
    if (cookies.size > 0) {
      headers.set('cookie', [...cookies].map(([cookieName, cookieValue]) => `${cookieName}=${cookieValue}`).join('; '))
    }
    const response = await fetch(path, { ...init, headers, redirect: 'manual' })
    rememberCookies(response)
    return response
  }

  const postJson = (path: string, body: unknown): Promise<Response> =>
    request(path, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } })

  return { request, postJson, hasCookie: (cookieName: string) => cookies.has(cookieName) }
}

type Browser = ReturnType<typeof createBrowser>

const locationOf = (response: Response): string => {
  expect(response.status).toBeGreaterThanOrEqual(300)
  expect(response.status).toBeLessThan(400)
  return response.headers.get('location') ?? ''
}

const currentUserEmail = async (browser: Browser): Promise<string | null> => {
  const response = await browser.request('/api/auth/me')
  if (response.status !== 200) return null
  return (await response.json()).email
}

describe('Novawa sign in', async () => {
  const previousNovawaVariables = novawaVariableNames.map(variableName => process.env[variableName])
  const novawaProvider = await startFakeNovawaProvider(novawaClientId, novawaClientSecret)
  process.env.NUXT_NOVAWA_ISSUER = novawaProvider.issuer()
  process.env.NUXT_NOVAWA_CLIENT_ID = novawaClientId
  process.env.NUXT_NOVAWA_CLIENT_SECRET = novawaClientSecret
  const databaseUrl = await seedAccounts([
    { email: firstMemberEmail, displayName: 'First', password: firstMemberPassword, isAdmin: false },
    { email: secondMemberEmail, displayName: 'Second', password: secondMemberPassword, isAdmin: false },
    { email: thirdMemberEmail, displayName: 'Third', password: thirdMemberPassword, isAdmin: false },
  ])
  await startEndToEndServer(databaseUrl)
  afterAll(() => {
    novawaVariableNames.forEach((variableName, variableIndex) => {
      const previousValue = previousNovawaVariables[variableIndex]
      if (previousValue === undefined) Reflect.deleteProperty(process.env, variableName)
      else process.env[variableName] = previousValue
    })
  })

  const signInWithNovawa = async (browser: Browser, identity: FakeNovawaIdentity, startPath = '/auth/novawa/login'): Promise<Response> => {
    const authorizationUrl = locationOf(await browser.request(startPath))
    return browser.request(novawaProvider.approve(authorizationUrl, identity))
  }

  it('asks the provider for a PKCE S256 code with the OpenID scopes and the Kairos callback', async () => {
    const browser = createBrowser()

    const authorizationParameters = novawaProvider.readAuthorizationRequest(locationOf(await browser.request('/auth/novawa/login')))

    expect(authorizationParameters.get('scope')).toBe('openid profile email')
    expect(authorizationParameters.get('code_challenge_method')).toBe('S256')
    expect(authorizationParameters.get('redirect_uri')).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/auth\/novawa\/callback$/)
    expect(authorizationParameters.get('nonce')).toBeTruthy()
    expect(authorizationParameters.get('prompt')).toBeNull()
  })

  it('shows the Novawa button on the login page', async () => {
    const loginPage = await (await fetch('/connexion')).text()

    expect(loginPage).toContain('Se connecter avec Novawa')
  })

  it('never links an unknown Novawa identity by email, and links it once the Kairos password is given', async () => {
    const browser = createBrowser()

    const callbackResponse = await signInWithNovawa(browser, firstNovawaIdentity)

    expect(locationOf(callbackResponse)).toBe('/lier-novawa')
    expect(await currentUserEmail(browser)).toBeNull()
    expect(await (await browser.request('/api/auth/novawa/pending')).json()).toEqual({ displayName: 'Première Personne' })

    const wrongPassword = await browser.postJson('/api/auth/novawa/link', { email: firstMemberEmail, password: 'not-the-password' })
    expect(wrongPassword.status).toBe(401)

    const linkResponse = await browser.postJson('/api/auth/novawa/link', { email: firstMemberEmail, password: firstMemberPassword })
    expect(linkResponse.status).toBe(200)
    expect((await linkResponse.json()).returnPath).toBe('/')
    expect(await currentUserEmail(browser)).toBe(firstMemberEmail)
  })

  it('opens the session of the linked user directly on the next Novawa sign in, back on the requested page', async () => {
    const browser = createBrowser()

    const callbackResponse = await signInWithNovawa(browser, firstNovawaIdentity, '/auth/novawa/login?returnTo=%2Fstock')

    expect(locationOf(callbackResponse)).toBe('/stock')
    expect(await currentUserEmail(browser)).toBe(firstMemberEmail)
  })

  it('drops a return address that would leave Kairos', async () => {
    const browser = createBrowser()

    const callbackResponse = await signInWithNovawa(browser, firstNovawaIdentity, '/auth/novawa/login?returnTo=%2F%2Fevil.example%2F')

    expect(locationOf(callbackResponse)).toBe('/')
  })

  it('refuses a callback whose state does not match the started sign in', async () => {
    const browser = createBrowser()
    const authorizationUrl = locationOf(await browser.request('/auth/novawa/login'))
    const callbackPath = novawaProvider.approve(authorizationUrl, firstNovawaIdentity).replace(/state=[^&]+/, 'state=forged')

    const callbackResponse = await browser.request(callbackPath)

    expect(locationOf(callbackResponse)).toBe('/connexion?novawa=echec')
    expect(await currentUserEmail(browser)).toBeNull()
  })

  it('links an unknown Novawa identity to the user already signed in, then unlinks it from the settings', async () => {
    const browser = createBrowser()
    await browser.postJson('/api/auth/login', { email: secondMemberEmail, password: secondMemberPassword })

    const callbackResponse = await signInWithNovawa(browser, secondNovawaIdentity, '/auth/novawa/login?returnTo=%2Freglages')

    expect(locationOf(callbackResponse)).toBe('/reglages')
    expect((await (await browser.request('/api/auth/novawa/identity')).json()).linkedAt).toBeTruthy()

    const unlinkResponse = await browser.request('/api/auth/novawa/identity', { method: 'DELETE' })
    expect(unlinkResponse.status).toBe(204)
    expect(await (await browser.request('/api/auth/novawa/identity')).json()).toEqual({ linkedAt: null })
    expect(locationOf(await signInWithNovawa(createBrowser(), secondNovawaIdentity))).toBe('/lier-novawa')
  })

  it('refuses a Novawa identity already linked to another user than the one signed in', async () => {
    const browser = createBrowser()
    await browser.postJson('/api/auth/login', { email: thirdMemberEmail, password: thirdMemberPassword })

    const callbackResponse = await signInWithNovawa(browser, firstNovawaIdentity)

    expect(locationOf(callbackResponse)).toBe('/reglages?novawa=deja-lie')
    expect(await currentUserEmail(browser)).toBe(thirdMemberEmail)
  })

  it('tries a silent sign in once, then falls back to the login page without a warning', async () => {
    const browser = createBrowser()

    const silentStart = await browser.request('/auth/novawa/login?silent=1&returnTo=%2Fstock')
    const authorizationUrl = locationOf(silentStart)

    expect(novawaProvider.readAuthorizationRequest(authorizationUrl).get('prompt')).toBe('none')
    expect(browser.hasCookie('kairos-novawa-silent-attempt')).toBe(true)
    expect(locationOf(await browser.request(novawaProvider.refuseWithoutPortalSession(authorizationUrl)))).toBe('/connexion')
    expect(locationOf(await browser.request('/auth/novawa/login?silent=1&returnTo=%2Fstock'))).toBe('/connexion')
  })

  it('sends an unauthenticated visitor of a protected page through a silent Novawa sign in', async () => {
    const pageResponse = await fetch('/stock', { redirect: 'manual' })

    expect(locationOf(pageResponse)).toBe('/auth/novawa/login?silent=1&returnTo=%2Fstock')
  })

  it('signs out of Novawa too after a Novawa sign in, and blocks the immediate silent sign in', async () => {
    const browser = createBrowser()
    await signInWithNovawa(browser, firstNovawaIdentity)

    const logoutResponse = await browser.request('/api/auth/logout', { method: 'POST' })
    const endSessionUrl = new URL((await logoutResponse.json()).endSessionUrl)

    expect(`${endSessionUrl.origin}${endSessionUrl.pathname}`).toBe(`${novawaProvider.issuer()}/session/end`)
    expect(endSessionUrl.searchParams.get('id_token_hint')).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/)
    expect(endSessionUrl.searchParams.get('post_logout_redirect_uri')).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/)
    expect(await currentUserEmail(browser)).toBeNull()
    expect(locationOf(await browser.request('/auth/novawa/login?silent=1'))).toBe('/connexion')
  })

  it('keeps the local sign out for a session opened with a password', async () => {
    const browser = createBrowser()
    await browser.postJson('/api/auth/login', { email: thirdMemberEmail, password: thirdMemberPassword })

    const logoutResponse = await browser.request('/api/auth/logout', { method: 'POST' })

    expect(await logoutResponse.json()).toEqual({ endSessionUrl: null })
  })
})
