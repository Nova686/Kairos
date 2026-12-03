import { novawaSignInPath } from '~~/shared/accounts/novawa-sign-in'

type NovawaIdentityResponse = { linkedAt: string | null }

const settingsPath = '/reglages'

export const useNovawaAccountLink = () => {
  const route = useRoute()
  const { isNovawaSignInAvailable } = useNovawaSignInAvailability()
  const { data: novawaIdentity, refresh: refreshNovawaIdentity } = useFetch<NovawaIdentityResponse>('/api/auth/novawa/identity', {
    key: 'novawa-identity',
    headers: useRequestHeaders(['cookie']),
    immediate: isNovawaSignInAvailable.value,
  })
  const isUnlinking = ref(false)
  const unlinkErrorMessage = ref('')
  const linkedAt = computed(() => novawaIdentity.value?.linkedAt ?? null)
  const linkNovawaHref = novawaSignInPath(settingsPath, false)
  const linkFailureMessage = computed(() => describeNovawaSignInFailure(route.query.novawa))

  const unlinkNovawaAccount = async () => {
    isUnlinking.value = true
    unlinkErrorMessage.value = ''
    try {
      await $fetch('/api/auth/novawa/identity', { method: 'DELETE' })
      await refreshNovawaIdentity()
    }
    catch (failure) {
      unlinkErrorMessage.value = describeRequestFailure(failure)
    }
    finally {
      isUnlinking.value = false
    }
  }

  return {
    isNovawaSignInAvailable,
    linkedAt,
    linkNovawaHref,
    linkFailureMessage,
    isUnlinking,
    unlinkErrorMessage,
    unlinkNovawaAccount,
  }
}
