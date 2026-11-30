import { conditionCodesFor, conditionLabel, type ConditionCode } from '~~/shared/catalogue/condition-scale'
import type { ProductReference } from '~~/shared/catalogue/product-reference'
import type { LocationRow, PersonRow } from '~~/shared/stock/stock-item-row'
import type { PurchaseSubmissionInput, PurchaseSubmissionLine, SendRequest, SubmissionProgress } from '~/utils/submit-purchase'
import type { AllocationPreviewRequest } from '~/utils/purchase-allocation-preview'

export interface PurchaseFormLine {
  lineKey: number
  product: ProductReference
  quantity: number
  condition: ConditionCode
  gradingCompany: string
  grade: string
  certificateNumber: string
  locationId: string | null
  unitPriceText: string
}

const allocationPreviewDebounceMilliseconds = 400

export const usePurchaseForm = () => {
  const lines = ref<PurchaseFormLine[]>([])
  const purchasedOn = ref(todayAsLocalCalendarDate())
  const purchaseLocationId = ref<string | null>(null)
  const sellerLabel = ref('')
  const totalPriceText = ref('')
  const feesText = ref('')
  const isPricedPerLine = ref(false)
  const isInTransit = ref(false)
  const trackingReference = ref('')
  const advancedByPersonId = ref<string | null>(null)
  const advancedAmountText = ref('')
  const errorMessage = ref('')
  const isSubmitting = ref(false)
  const isPurchaseConfirmed = ref(false)
  const unitCostPreviews = ref<Record<number, number>>({})
  let nextLineKey = 0
  let latestPreviewNumber = 0
  let pendingPreview: ReturnType<typeof setTimeout> | undefined
  const submissionProgress = reactive<SubmissionProgress>({ purchaseId: null })
  const isLocked = computed(() => isPurchaseRecorded(submissionProgress))
  const runExclusively = createExclusiveRunner()
  const sendRequest = $fetch as SendRequest

  const { data: fetchedLocations } = useFetch<LocationRow[]>('/api/locations', { default: () => [] })
  const { data: fetchedPersons } = useFetch<PersonRow[]>('/api/persons', { default: () => [] })
  const { data: fetchedGradingCompanies, refresh: refreshGradingCompanies } = useFetch<string[]>(
    '/api/stock-items/grading-companies',
    { default: () => [] },
  )
  const locations = computed<LocationRow[]>(() => fetchedLocations.value ?? [])
  const persons = computed<PersonRow[]>(() => fetchedPersons.value ?? [])
  const gradingCompanySuggestions = computed<string[]>(() => fetchedGradingCompanies.value ?? [])

  const isGradedLine = (line: PurchaseFormLine): boolean => line.product.category === 'graded-card'

  const unitCount = computed(() => lines.value.reduce((count, line) => count + line.quantity, 0))

  const addLine = (product: ProductReference) => {
    if (isLocked.value) {
      return
    }
    const mergeableLine = product.category === 'graded-card'
      ? undefined
      : lines.value.findLast(line => line.product.id === product.id)
    if (mergeableLine) {
      mergeableLine.quantity += 1
      return
    }
    nextLineKey += 1
    lines.value.push({
      lineKey: nextLineKey,
      product,
      quantity: 1,
      condition: conditionCodesFor(product.category)[0]!,
      gradingCompany: '',
      grade: '',
      certificateNumber: '',
      locationId: null,
      unitPriceText: '',
    })
  }

  const removeLine = (lineKey: number) => {
    lines.value = lines.value.filter(line => line.lineKey !== lineKey)
  }

  const incrementQuantity = (line: PurchaseFormLine) => {
    if (!isLocked.value && !isGradedLine(line)) {
      line.quantity += 1
    }
  }

  const decrementQuantity = (line: PurchaseFormLine) => {
    if (isLocked.value) {
      return
    }
    if (line.quantity > 1) {
      line.quantity -= 1
      return
    }
    removeLine(line.lineKey)
  }

  const removeLatestLineOfProduct = (productId: string) => {
    const latestLine = lines.value.findLast(line => line.product.id === productId)
    if (latestLine) {
      decrementQuantity(latestLine)
    }
  }

  const conditionOptionsFor = (line: PurchaseFormLine) =>
    conditionCodesFor(line.product.category).map(code => ({ value: code, title: conditionLabel(code) }))

  const submissionLineOf = (line: PurchaseFormLine): PurchaseSubmissionLine => ({
    productId: line.product.id,
    condition: line.condition,
    isGraded: isGradedLine(line),
    gradingCompany: line.gradingCompany ?? '',
    grade: line.grade,
    certificateNumber: line.certificateNumber,
    locationId: line.locationId ?? purchaseLocationId.value,
    quantity: line.quantity,
    unitPriceText: line.unitPriceText,
  })

  const submissionInput = (): PurchaseSubmissionInput => ({
    purchasedOn: purchasedOn.value,
    sellerLabel: sellerLabel.value,
    totalPriceText: totalPriceText.value,
    feesText: feesText.value,
    isInTransit: isInTransit.value,
    trackingReference: trackingReference.value,
    advancedByPersonId: advancedByPersonId.value,
    advancedAmountText: advancedAmountText.value,
    isPricedPerLine: isPricedPerLine.value,
    lines: lines.value.map(submissionLineOf),
  })

  const linesTotalText = computed(() => {
    const linesTotalCents = sumLinePricesCents(lines.value.map(submissionLineOf))
    return linesTotalCents === null ? '' : formatEuros(linesTotalCents)
  })

  const allocationPreviewRequest = computed<AllocationPreviewRequest | null>(() =>
    isPricedPerLine.value
      ? null
      : buildAllocationPreviewRequest(
          lines.value.map(line => ({ ...submissionLineOf(line), lineKey: line.lineKey })),
          totalPriceText.value,
          feesText.value,
        ),
  )

  const allocationPreviewSignature = computed(() => JSON.stringify(allocationPreviewRequest.value))

  const fetchAllocationPreview = async (previewRequest: AllocationPreviewRequest, previewNumber: number) => {
    try {
      const preview = await $fetch<{ allocatedPurchaseCents: number[] }>('/api/purchases/allocation-preview', {
        method: 'POST',
        body: previewRequest.body,
      })
      if (previewNumber === latestPreviewNumber) {
        unitCostPreviews.value = firstUnitCostByLineKey(previewRequest.unitLineKeys, preview.allocatedPurchaseCents)
      }
    }
    catch {
      if (previewNumber === latestPreviewNumber) {
        unitCostPreviews.value = {}
      }
    }
  }

  watch(allocationPreviewSignature, () => {
    clearTimeout(pendingPreview)
    latestPreviewNumber += 1
    const previewNumber = latestPreviewNumber
    const previewRequest = allocationPreviewRequest.value
    if (previewRequest === null) {
      unitCostPreviews.value = {}
      return
    }
    pendingPreview = setTimeout(() => fetchAllocationPreview(previewRequest, previewNumber), allocationPreviewDebounceMilliseconds)
  })

  onScopeDispose(() => clearTimeout(pendingPreview))

  const unitCostPreviewOf = (line: PurchaseFormLine): string | null => {
    const unitCostCents = unitCostPreviews.value[line.lineKey]
    return unitCostCents === undefined ? null : `≈ ${formatEuros(unitCostCents)} l’unité`
  }

  const resetAfterRecording = () => {
    lines.value = []
    sellerLabel.value = ''
    totalPriceText.value = ''
    feesText.value = ''
    isPricedPerLine.value = false
    isInTransit.value = false
    trackingReference.value = ''
    advancedByPersonId.value = null
    advancedAmountText.value = ''
    submissionProgress.purchaseId = null
  }

  const performPurchaseSubmission = async (): Promise<string[] | null> => {
    isPurchaseConfirmed.value = false
    errorMessage.value = validatePurchaseInput(submissionInput())
    if (errorMessage.value !== '') {
      return null
    }
    const purchasedProductIds = lines.value.map(line => line.product.id)
    isSubmitting.value = true
    try {
      await submitPurchaseWithAdvance(sendRequest, submissionInput(), submissionProgress)
      resetAfterRecording()
      isPurchaseConfirmed.value = true
      refreshGradingCompanies()
      return purchasedProductIds
    }
    catch (failure) {
      errorMessage.value = submissionProgress.purchaseId === null
        ? describeRequestFailure(failure)
        : `L’achat est enregistré, mais la dette n’a pas pu être créée : ${describeRequestFailure(failure)} Réessayez pour la créer.`
      return null
    }
    finally {
      isSubmitting.value = false
    }
  }

  const submitPurchase = async (): Promise<string[] | null> => (await runExclusively(performPurchaseSubmission)) ?? null

  return {
    isLocked,
    lines,
    unitCount,
    purchasedOn,
    purchaseLocationId,
    sellerLabel,
    totalPriceText,
    feesText,
    isPricedPerLine,
    linesTotalText,
    isInTransit,
    trackingReference,
    advancedByPersonId,
    advancedAmountText,
    errorMessage,
    isSubmitting,
    isPurchaseConfirmed,
    locations,
    persons,
    gradingCompanySuggestions,
    addLine,
    removeLine,
    incrementQuantity,
    decrementQuantity,
    removeLatestLineOfProduct,
    conditionOptionsFor,
    isGradedLine,
    unitCostPreviewOf,
    submitPurchase,
  }
}

export type PurchaseFormState = ReturnType<typeof usePurchaseForm>
