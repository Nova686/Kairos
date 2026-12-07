import type { H3Event } from 'h3'
import { allowInsecureRequests, ClientSecretBasic, discovery, type Configuration } from 'openid-client'
import {
  isLoopbackHttpIssuer,
  novawaSilentGuardCookieName,
  novawaSilentGuardSeconds,
  readNovawaSettings,
  type NovawaSettings,
} from '../../shared/accounts/novawa-sign-in.ts'

const configurationByClient = new Map<string, Promise<Configuration>>()

export const readNovawaSettingsOf = (event: H3Event): NovawaSettings | null =>
  readNovawaSettings(useRuntimeConfig(event).novawa)

export const requireNovawaSettings = (event: H3Event): NovawaSettings => {
  const novawaSettings = readNovawaSettingsOf(event)
  if (!novawaSettings) {
    throw createError({ statusCode: 404, statusMessage: 'Connexion Novawa désactivée' })
  }
  return novawaSettings
}

export const loadNovawaConfiguration = (novawaSettings: NovawaSettings): Promise<Configuration> => {
  const clientKey = `${novawaSettings.issuer} ${novawaSettings.clientId}`
  const knownConfiguration = configurationByClient.get(clientKey)
  if (knownConfiguration) {
    return knownConfiguration
  }
  const discoveredConfiguration = discovery(
    new URL(novawaSettings.issuer),
    novawaSettings.clientId,
    undefined,
    ClientSecretBasic(novawaSettings.clientSecret),
    isLoopbackHttpIssuer(novawaSettings.issuer) ? { execute: [allowInsecureRequests] } : undefined,
  )
  configurationByClient.set(clientKey, discoveredConfiguration)
  discoveredConfiguration.catch(() => configurationByClient.delete(clientKey))
  return discoveredConfiguration
}

export const readPublicOrigin = (event: H3Event): string => {
  const trustsProxyHeaders = useRuntimeConfig(event).trustProxyHeaders === true
  return getRequestURL(event, { xForwardedHost: trustsProxyHeaders, xForwardedProto: trustsProxyHeaders }).origin
}

export const setNovawaSilentGuard = (event: H3Event): void => {
  setCookie(event, novawaSilentGuardCookieName, '1', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: novawaSilentGuardSeconds,
    secure: readPublicOrigin(event).startsWith('https:'),
  })
}
