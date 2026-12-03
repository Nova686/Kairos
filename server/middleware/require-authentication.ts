const publicLoginPattern = /^\/api\/auth\/(login|logout|novawa\/link)$/
const publicPendingNovawaLinkPattern = /^\/api\/auth\/novawa\/pending$/
const publicInvitationLookupPattern = /^\/api\/invitations\/[^/]+$/
const publicInvitationAcceptancePattern = /^\/api\/invitations\/[^/]+\/accept$/
const libraryOwnSessionPattern = /^\/api\/_auth\/session$/
const publicHealthPattern = /^\/api\/health$/
const ebayAccountDeletionPattern = /^\/api\/ebay\/account-deletion$/

export default defineEventHandler(async (event) => {
  const { pathname } = getRequestURL(event)
  if (!pathname.startsWith('/api/')) {
    return
  }
  const isPublicLogin = event.method === 'POST' && publicLoginPattern.test(pathname)
  const isPublicPendingNovawaLink = event.method === 'GET' && publicPendingNovawaLinkPattern.test(pathname)
  const isPublicInvitationLookup = event.method === 'GET' && publicInvitationLookupPattern.test(pathname)
  const isPublicInvitationAcceptance = event.method === 'POST' && publicInvitationAcceptancePattern.test(pathname)
  const isLibraryOwnSessionAccess = ['GET', 'DELETE'].includes(event.method) && libraryOwnSessionPattern.test(pathname)
  const isPublicHealth = event.method === 'GET' && publicHealthPattern.test(pathname)
  const isEbayAccountDeletionNotice = ['GET', 'POST'].includes(event.method) && ebayAccountDeletionPattern.test(pathname)
  if (isEbayAccountDeletionNotice || isPublicHealth || isPublicLogin || isPublicPendingNovawaLink || isPublicInvitationLookup || isPublicInvitationAcceptance || isLibraryOwnSessionAccess) {
    return
  }
  await requireSessionUser(event)
  await renewUserSessionWhenDue(event)
})
