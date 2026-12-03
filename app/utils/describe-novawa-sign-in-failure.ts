import { novawaAlreadyLinkedQueryValue, novawaSignInFailureQueryValue } from '../../shared/accounts/novawa-sign-in.ts'

export const describeNovawaSignInFailure = (novawaQueryValue: unknown): string => {
  if (novawaQueryValue === novawaSignInFailureQueryValue) {
    return 'La connexion avec Novawa a échoué. Réessayez, ou connectez-vous avec votre email.'
  }
  if (novawaQueryValue === novawaAlreadyLinkedQueryValue) {
    return 'Ce compte Novawa est déjà lié à un autre compte Kairos, ou votre compte Kairos à un autre compte Novawa.'
  }
  return ''
}
