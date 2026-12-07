type SignOutResponse = { endSessionUrl: string | null }

export const useSignOut = () => {
  const { clear: clearUserSession } = useUserSession()

  const signOut = async () => {
    const { endSessionUrl } = await $fetch<SignOutResponse>('/api/auth/logout', { method: 'POST' })
    await clearUserSession()
    if (endSessionUrl) {
      await navigateTo(endSessionUrl, { external: true })
      return
    }
    await navigateTo('/connexion')
  }

  return { signOut }
}
