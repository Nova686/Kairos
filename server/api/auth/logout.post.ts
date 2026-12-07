import { buildEndSessionUrl } from 'openid-client'

export default defineEventHandler(async (event) => {
  const { novawaIdToken } = (await getUserSession(event)).secure ?? {}
  await clearUserSession(event)
  const novawaSettings = readNovawaSettingsOf(event)
  if (!novawaSettings) {
    return { endSessionUrl: null }
  }
  setNovawaSilentGuard(event)
  const configuration = novawaIdToken ? await loadNovawaConfiguration(novawaSettings).catch(() => null) : null
  if (!configuration?.serverMetadata().end_session_endpoint) {
    return { endSessionUrl: null }
  }
  const endSessionUrl = buildEndSessionUrl(configuration, {
    id_token_hint: novawaIdToken ?? '',
    post_logout_redirect_uri: `${readPublicOrigin(event)}/`,
  })
  return { endSessionUrl: endSessionUrl.href }
})
