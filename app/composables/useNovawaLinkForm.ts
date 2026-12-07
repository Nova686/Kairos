import { toSafeReturnPath } from '~~/shared/accounts/novawa-sign-in'

type PendingNovawaLinkResponse = { displayName: string }
type NovawaLinkResponse = { returnPath: string }

export const useNovawaLinkForm = async () => {
  const { fetch: refreshUserSession } = useUserSession()
  const { data: pendingNovawaLink } = await useFetch<PendingNovawaLinkResponse>('/api/auth/novawa/pending', {
    key: 'pending-novawa-link',
    headers: useRequestHeaders(['cookie']),
  })
  const email = ref('')
  const password = ref('')
  const errorMessage = ref('')
  const isSubmitting = ref(false)
  const hasPendingLink = computed(() => pendingNovawaLink.value !== null && pendingNovawaLink.value !== undefined)
  const novawaDisplayName = computed(() => pendingNovawaLink.value?.displayName ?? '')

  const submitNovawaLink = async (submitEvent?: Event) => {
    isSubmitting.value = true
    errorMessage.value = ''
    email.value = readSubmittedField(submitEvent, 'email', email.value)
    password.value = readSubmittedField(submitEvent, 'password', password.value)
    try {
      const { returnPath } = await $fetch<NovawaLinkResponse>('/api/auth/novawa/link', {
        method: 'POST',
        body: { email: email.value, password: password.value },
      })
      await refreshUserSession()
      await navigateTo(toSafeReturnPath(returnPath))
    }
    catch (failure) {
      errorMessage.value = describeNovawaLinkFailure(failure)
    }
    finally {
      isSubmitting.value = false
    }
  }

  return { email, password, errorMessage, isSubmitting, hasPendingLink, novawaDisplayName, submitNovawaLink }
}
