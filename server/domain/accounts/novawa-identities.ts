import { eq } from 'drizzle-orm'
import type { KairosDatabase } from '../../database/open-database.ts'
import { novawaIdentities, users } from '../../database/schema/index.ts'
import type { SessionUser } from './accounts-service.ts'

export class NovawaIdentityAlreadyLinkedError extends Error {
  constructor() {
    super('Novawa identity or Kairos account already linked')
    this.name = 'NovawaIdentityAlreadyLinkedError'
  }
}

export const findUserLinkedToNovawa = async (database: KairosDatabase, sub: string): Promise<SessionUser | null> => {
  const [linkedUser] = await database
    .select({ id: users.id, email: users.email, displayName: users.displayName, isAdmin: users.isAdmin })
    .from(novawaIdentities)
    .innerJoin(users, eq(users.id, novawaIdentities.userId))
    .where(eq(novawaIdentities.sub, sub))
  return linkedUser ?? null
}

export const linkNovawaIdentity = async (database: KairosDatabase, sub: string, userId: string): Promise<void> => {
  const linkedRows = await database
    .insert(novawaIdentities)
    .values({ sub, userId })
    .onConflictDoNothing()
    .returning({ id: novawaIdentities.id })
  if (linkedRows.length === 0) {
    throw new NovawaIdentityAlreadyLinkedError()
  }
}

export const findNovawaLinkDate = async (database: KairosDatabase, userId: string): Promise<Date | null> => {
  const [identity] = await database
    .select({ linkedAt: novawaIdentities.linkedAt })
    .from(novawaIdentities)
    .where(eq(novawaIdentities.userId, userId))
  return identity?.linkedAt ?? null
}

export const unlinkNovawaIdentity = async (database: KairosDatabase, userId: string): Promise<void> => {
  await database.delete(novawaIdentities).where(eq(novawaIdentities.userId, userId))
}
