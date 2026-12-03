import { novawaSignInPath } from '~~/shared/accounts/novawa-sign-in'

const publicPathPattern = /^\/(connexion|lier-novawa|confidentialite|conditions-utilisation|invitation\/[^/]+)\/?$/

export default defineNuxtRouteMiddleware((destination) => {
  const { loggedIn } = useUserSession()
  const { isNovawaSignInAvailable } = useNovawaSignInAvailability()
  const isPublicDestination = publicPathPattern.test(destination.path)
  if (!loggedIn.value && !isPublicDestination) {
    if (isNovawaSignInAvailable.value) {
      return navigateTo(novawaSignInPath(destination.fullPath, true), { external: true })
    }
    return navigateTo('/connexion')
  }
  if (loggedIn.value && destination.path === '/connexion') {
    return navigateTo('/')
  }
})
