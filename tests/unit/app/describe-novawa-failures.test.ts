import { describeNovawaLinkFailure } from '../../../app/utils/describe-novawa-link-failure.ts'
import { describeNovawaSignInFailure } from '../../../app/utils/describe-novawa-sign-in-failure.ts'

describe('describeNovawaSignInFailure', () => {
  it('says nothing without a Novawa failure in the address', () => {
    expect(describeNovawaSignInFailure(undefined)).toBe('')
    expect(describeNovawaSignInFailure('autre')).toBe('')
  })

  it('explains a failed Novawa sign in', () => {
    expect(describeNovawaSignInFailure('echec')).toBe('La connexion avec Novawa a échoué. Réessayez, ou connectez-vous avec votre email.')
  })

  it('explains a Novawa identity already linked elsewhere', () => {
    expect(describeNovawaSignInFailure('deja-lie')).toContain('déjà lié')
  })
})

describe('describeNovawaLinkFailure', () => {
  it('shows the server message for an expired or conflicting link', () => {
    expect(describeNovawaLinkFailure({ statusCode: 410, data: { statusMessage: 'Expirée' } })).toBe('Expirée')
    expect(describeNovawaLinkFailure({ statusCode: 409, data: { statusMessage: 'Déjà lié' } })).toBe('Déjà lié')
  })

  it('describes wrong credentials like the login form does', () => {
    expect(describeNovawaLinkFailure({ statusCode: 401 })).toBe('Email ou mot de passe incorrect.')
  })
})
