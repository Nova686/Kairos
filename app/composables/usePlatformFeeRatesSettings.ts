import type { PlatformFeeRateRow } from '~~/shared/sales/platform-fee-rate-schema'

export const usePlatformFeeRatesSettings = () => {
  const {
    rows: platformFeeRates,
    createRow,
    updateRow,
    deleteRow,
    pending,
    errorMessage: requestErrorMessage,
  } = useOwnedCollection<PlatformFeeRateRow>('/api/platform-fee-rates')
  const platformText = ref<string | null>('')
  const feePercentText = ref('')
  const fixedFeeText = ref('')
  const editedRateId = ref<string | null>(null)
  const draftErrorMessage = ref('')
  const isSaving = ref(false)

  const errorMessage = computed(() => draftErrorMessage.value || requestErrorMessage.value)

  const describedRates = computed(() => platformFeeRates.value.map(platformFeeRate => ({
    id: platformFeeRate.id,
    platform: platformFeeRate.platform,
    description: describePlatformFeeRate(platformFeeRate),
  })))

  const resetDraft = () => {
    platformText.value = ''
    feePercentText.value = ''
    fixedFeeText.value = ''
    editedRateId.value = null
    draftErrorMessage.value = ''
  }

  const startEditing = (rateId: string) => {
    const editedRate = platformFeeRates.value.find(platformFeeRate => platformFeeRate.id === rateId)
    if (editedRate === undefined) {
      return
    }
    editedRateId.value = editedRate.id
    platformText.value = editedRate.platform
    feePercentText.value = formatFeePercentInput(editedRate.feeBasisPoints)
    fixedFeeText.value = editedRate.fixedFeeCents > 0 ? formatEuroInput(editedRate.fixedFeeCents) : ''
    draftErrorMessage.value = ''
  }

  const saveDraft = async () => {
    const { platformFeeRateDraft, errorMessage: invalidDraftMessage } = buildPlatformFeeRateDraft({
      platformText: platformText.value ?? '',
      feePercentText: feePercentText.value,
      fixedFeeText: fixedFeeText.value,
    })
    draftErrorMessage.value = invalidDraftMessage ?? ''
    if (platformFeeRateDraft === null) {
      return
    }
    isSaving.value = true
    const isSaved = editedRateId.value === null
      ? await createRow({ ...platformFeeRateDraft })
      : await updateRow(editedRateId.value, { ...platformFeeRateDraft })
    isSaving.value = false
    if (isSaved) {
      resetDraft()
    }
  }

  const deleteRate = (rateId: string) => {
    if (editedRateId.value === rateId) {
      resetDraft()
    }
    return deleteRow(rateId)
  }

  return {
    describedRates,
    platformText,
    feePercentText,
    fixedFeeText,
    editedRateId,
    errorMessage,
    isSaving,
    pending,
    startEditing,
    cancelEditing: resetDraft,
    saveDraft,
    deleteRate,
  }
}
