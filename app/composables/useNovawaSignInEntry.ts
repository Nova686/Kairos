import { novawaSignInPath } from '~~/shared/accounts/novawa-sign-in'

export const useNovawaSignInEntry = () => {
  const route = useRoute()
  const { isNovawaSignInAvailable } = useNovawaSignInAvailability()
  const novawaSignInHref = novawaSignInPath('/', false)
  const novawaFailureMessage = computed(() => describeNovawaSignInFailure(route.query.novawa))

  return { isNovawaSignInAvailable, novawaSignInHref, novawaFailureMessage }
}
