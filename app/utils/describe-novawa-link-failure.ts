import { describeLoginFailure } from './describe-login-failure.ts'

type NovawaLinkFailure = { statusCode?: number, data?: { statusMessage?: string } }

const expiredLinkStatusCode = 410
const alreadyLinkedStatusCode = 409

export const describeNovawaLinkFailure = (failure: unknown): string => {
  const linkFailure = failure as NovawaLinkFailure
  if ((linkFailure.statusCode === expiredLinkStatusCode || linkFailure.statusCode === alreadyLinkedStatusCode) && linkFailure.data?.statusMessage) {
    return linkFailure.data.statusMessage
  }
  return describeLoginFailure(failure)
}
