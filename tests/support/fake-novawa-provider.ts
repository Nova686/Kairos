import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'

export type FakeNovawaIdentity = { sub: string, name: string, email: string }

type IssuedCode = {
  identity: FakeNovawaIdentity
  nonce: string
  codeChallenge: string
  redirectUri: string
}

const signingKeyId = 'fake-novawa-key'
const idTokenLifetimeSeconds = 300

const toBase64Url = (content: string | Buffer): string => Buffer.from(content).toString('base64url')

const decodeFormComponent = (encodedComponent: string): string => decodeURIComponent(encodedComponent.replaceAll('+', ' '))

const readRequestBody =async (request: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = []
  for await (const chunk of request) {
    chunks.push(chunk as Buffer)
  }
  return Buffer.concat(chunks).toString()
}

const answerJson = (response: ServerResponse, statusCode: number, body: unknown): void => {
  response.writeHead(statusCode, { 'content-type': 'application/json', 'cache-control': 'no-store' })
  response.end(JSON.stringify(body))
}

export const startFakeNovawaProvider = async (clientId: string, clientSecret: string) => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const publicJwk = { ...publicKey.export({ format: 'jwk' }), kid: signingKeyId, alg: 'RS256', use: 'sig' }
  const issuedCodes = new Map<string, IssuedCode>()
  let issuer = ''

  const hasValidClientCredentials = (authorizationHeader: string | undefined): boolean => {
    const [scheme, encodedCredentials = ''] = (authorizationHeader ?? '').split(' ')
    const [encodedClientId = '', encodedClientSecret = ''] = Buffer.from(encodedCredentials, 'base64').toString().split(':')
    return scheme === 'Basic'
      && decodeFormComponent(encodedClientId) === clientId
      && decodeFormComponent(encodedClientSecret) === clientSecret
  }

  const signIdToken =(identity: FakeNovawaIdentity, nonce: string): string => {
    const issuedAt = Math.floor(Date.now() / 1000)
    const header = toBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: signingKeyId }))
    const payload = toBase64Url(JSON.stringify({
      iss: issuer,
      aud: clientId,
      iat: issuedAt,
      exp: issuedAt + idTokenLifetimeSeconds,
      nonce,
      sub: identity.sub,
      name: identity.name,
      email: identity.email,
      email_verified: false,
    }))
    const signature = sign('sha256', Buffer.from(`${header}.${payload}`), privateKey)
    return `${header}.${payload}.${toBase64Url(signature)}`
  }

  const answerTokenRequest = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (!hasValidClientCredentials(request.headers.authorization)) {
      answerJson(response, 401, { error: 'invalid_client' })
      return
    }
    const tokenRequest = new URLSearchParams(await readRequestBody(request))
    const issuedCode = issuedCodes.get(tokenRequest.get('code') ?? '')
    issuedCodes.delete(tokenRequest.get('code') ?? '')
    const verifierChallenge = createHash('sha256').update(tokenRequest.get('code_verifier') ?? '').digest('base64url')
    if (
      !issuedCode
      || tokenRequest.get('grant_type') !== 'authorization_code'
      || tokenRequest.get('redirect_uri') !== issuedCode.redirectUri
      || verifierChallenge !== issuedCode.codeChallenge
    ) {
      answerJson(response, 400, { error: 'invalid_grant' })
      return
    }
    answerJson(response, 200, {
      access_token: randomBytes(16).toString('hex'),
      token_type: 'Bearer',
      expires_in: idTokenLifetimeSeconds,
      id_token: signIdToken(issuedCode.identity, issuedCode.nonce),
    })
  }

  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', issuer)
    if (pathname === '/oidc/.well-known/openid-configuration') {
      answerJson(response, 200, {
        issuer,
        authorization_endpoint: `${issuer}/auth`,
        token_endpoint: `${issuer}/token`,
        jwks_uri: `${issuer}/jwks`,
        end_session_endpoint: `${issuer}/session/end`,
        response_types_supported: ['code'],
        subject_types_supported: ['public'],
        id_token_signing_alg_values_supported: ['RS256'],
        code_challenge_methods_supported: ['S256'],
        token_endpoint_auth_methods_supported: ['client_secret_basic'],
        scopes_supported: ['openid', 'profile', 'email'],
      })
      return
    }
    if (pathname === '/oidc/jwks') {
      answerJson(response, 200, { keys: [publicJwk] })
      return
    }
    if (pathname === '/oidc/token' && request.method === 'POST') {
      void answerTokenRequest(request, response)
      return
    }
    answerJson(response, 404, { error: 'not_found' })
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  issuer = `http://127.0.0.1:${(server.address() as AddressInfo).port}/oidc`
  afterAll(() => new Promise<void>(resolve => server.close(() => resolve())))

  const readAuthorizationRequest = (authorizationUrl: string): URLSearchParams => {
    const requestedUrl = new URL(authorizationUrl)
    if (`${requestedUrl.origin}${requestedUrl.pathname}` !== `${issuer}/auth`) {
      throw new Error(`Unexpected authorization endpoint ${authorizationUrl}`)
    }
    return requestedUrl.searchParams
  }

  const callbackPathOf = (authorizationParameters: URLSearchParams, answer: Record<string, string>): string => {
    const callbackUrl = new URL(authorizationParameters.get('redirect_uri') ?? '')
    const callbackQuery = new URLSearchParams({ ...answer, state: authorizationParameters.get('state') ?? '' })
    return `${callbackUrl.pathname}?${callbackQuery.toString()}`
  }

  const approve = (authorizationUrl: string, identity: FakeNovawaIdentity): string => {
    const authorizationParameters = readAuthorizationRequest(authorizationUrl)
    if (
      authorizationParameters.get('client_id') !== clientId
      || authorizationParameters.get('response_type') !== 'code'
      || authorizationParameters.get('code_challenge_method') !== 'S256'
    ) {
      throw new Error(`Unexpected authorization request ${authorizationUrl}`)
    }
    const code = randomBytes(16).toString('hex')
    issuedCodes.set(code, {
      identity,
      nonce: authorizationParameters.get('nonce') ?? '',
      codeChallenge: authorizationParameters.get('code_challenge') ?? '',
      redirectUri: authorizationParameters.get('redirect_uri') ?? '',
    })
    return callbackPathOf(authorizationParameters, { code })
  }

  const refuseWithoutPortalSession = (authorizationUrl: string): string =>
    callbackPathOf(readAuthorizationRequest(authorizationUrl), { error: 'login_required' })

  return {
    issuer: () => issuer,
    approve,
    refuseWithoutPortalSession,
    readAuthorizationRequest,
  }
}
