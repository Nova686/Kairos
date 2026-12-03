import { createUser, type PasswordHasher } from '../../../server/domain/accounts/accounts-service.ts'
import {
  findNovawaLinkDate,
  findUserLinkedToNovawa,
  linkNovawaIdentity,
  NovawaIdentityAlreadyLinkedError,
  unlinkNovawaIdentity,
} from '../../../server/domain/accounts/novawa-identities.ts'
import { createTestDatabase } from '../../support/create-test-database.ts'

const fakePasswordHasher: PasswordHasher = {
  hashPassword: async plainPassword => `hashed:${plainPassword}`,
  verifyPassword: async (hashedPassword, plainPassword) => hashedPassword === `hashed:${plainPassword}`,
}

const novawaSub = '6f1c2f0e-3d4b-4a8e-9a57-1b2c3d4e5f60'
const otherNovawaSub = '0a9b8c7d-6e5f-4a3b-8c2d-1e0f9a8b7c6d'

const createMember = (database: Awaited<ReturnType<typeof createTestDatabase>>, email: string) =>
  createUser(database, { email, displayName: email, password: 'long-enough-password', isAdmin: false }, fakePasswordHasher)

describe('novawa identities', () => {
  it('finds nobody for a Novawa identity never linked', async () => {
    const database = await createTestDatabase()

    expect(await findUserLinkedToNovawa(database, novawaSub)).toBeNull()
  })

  it('finds the linked Kairos user and when the link was made', async () => {
    const database = await createTestDatabase()
    const member = await createMember(database, 'member@example.com')

    await linkNovawaIdentity(database, novawaSub, member.id)

    expect(await findUserLinkedToNovawa(database, novawaSub)).toEqual(member)
    expect(await findNovawaLinkDate(database, member.id)).toBeInstanceOf(Date)
  })

  it('refuses to link one Novawa identity to a second user', async () => {
    const database = await createTestDatabase()
    const member = await createMember(database, 'member@example.com')
    const otherMember = await createMember(database, 'other@example.com')
    await linkNovawaIdentity(database, novawaSub, member.id)

    await expect(linkNovawaIdentity(database, novawaSub, otherMember.id)).rejects.toBeInstanceOf(NovawaIdentityAlreadyLinkedError)
  })

  it('refuses to link a second Novawa identity to one user', async () => {
    const database = await createTestDatabase()
    const member = await createMember(database, 'member@example.com')
    await linkNovawaIdentity(database, novawaSub, member.id)

    await expect(linkNovawaIdentity(database, otherNovawaSub, member.id)).rejects.toBeInstanceOf(NovawaIdentityAlreadyLinkedError)
  })

  it('forgets the link on unlink, so the identity can be linked again', async () => {
    const database = await createTestDatabase()
    const member = await createMember(database, 'member@example.com')
    await linkNovawaIdentity(database, novawaSub, member.id)

    await unlinkNovawaIdentity(database, member.id)

    expect(await findUserLinkedToNovawa(database, novawaSub)).toBeNull()
    expect(await findNovawaLinkDate(database, member.id)).toBeNull()
    await linkNovawaIdentity(database, novawaSub, member.id)
    expect(await findUserLinkedToNovawa(database, novawaSub)).toEqual(member)
  })
})
