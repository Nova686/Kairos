export const useConfirmedDeletion = <Target>(
  deletionPathOf: (target: Target) => string,
  afterDeletion: () => Promise<unknown> | unknown,
) => {
  const sendRequest = $fetch as (path: string, options: { method: string }) => Promise<unknown>
  const pendingTarget = shallowRef<Target | null>(null)
  const isConfirmationOpen = ref(false)
  const isDeleting = ref(false)
  const deletionErrorMessage = ref('')

  const askDeletion = (target: Target) => {
    pendingTarget.value = target
    deletionErrorMessage.value = ''
    isConfirmationOpen.value = true
  }

  const confirmDeletion = async () => {
    if (pendingTarget.value === null) {
      return
    }
    isDeleting.value = true
    deletionErrorMessage.value = ''
    try {
      await sendRequest(deletionPathOf(pendingTarget.value), { method: 'DELETE' })
      isConfirmationOpen.value = false
      await afterDeletion()
    }
    catch (failure) {
      deletionErrorMessage.value = describeRequestFailure(failure)
    }
    finally {
      isDeleting.value = false
    }
  }

  return { pendingTarget, isConfirmationOpen, isDeleting, deletionErrorMessage, askDeletion, confirmDeletion }
}
