declare module '#auth-utils' {
  interface User {
    id: string
    email: string
    displayName: string
    isAdmin: boolean
  }

  interface SecureSessionData {
    sessionRenewedAt?: number
    novawaSignInFlow?: {
      state: string
      nonce: string
      codeVerifier: string
      redirectUri: string
      returnPath: string
      isSilent: boolean
      expiresAt: number
    }
    pendingNovawaLink?: {
      sub: string
      displayName: string
      idToken: string
      returnPath: string
      expiresAt: number
    }
    novawaIdToken?: string
  }
}

export {}
