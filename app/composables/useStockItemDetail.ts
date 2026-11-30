import { conditionCodesFor, conditionLabel, type ConditionCode } from '~~/shared/catalogue/condition-scale'
import { isProductCategory } from '~~/shared/catalogue/product-category'
import type { LocationRow, StockItemDetailRow } from '~~/shared/stock/stock-item-row'
import { heldStockItemStatuses } from '~~/shared/stock/stock-item-status'
import { buildSaleCreationPath } from '~/utils/sale-preselection'
import { buildStockItemChanges } from '~/utils/stock-item-changes'

export interface ProductChangeRow {
  id: string
  fieldName: string
  previousValue: unknown
  newValue: unknown
  changedAt: string
}

interface StockItemDetail {
  stockItem: StockItemDetailRow
  changes: ProductChangeRow[] | null
}

export const useStockItemDetail = async (stockItemId: string) => {
  const requestFetch = useRequestFetch()
  const sendRequest = $fetch as (path: string, options: { method: string, body?: unknown }) => Promise<unknown>
  const { data: fetchedLocations } = useFetch<LocationRow[]>('/api/locations', { default: () => [] })
  const { data: fetchedGradingCompanies } = useFetch<string[]>('/api/stock-items/grading-companies', { default: () => [] })
  const editedCondition = ref<ConditionCode | null>(null)
  const editedLocationId = ref<string | null>(null)
  const editedNotes = ref('')
  const editedGradingCompany = ref<string | null>(null)
  const editedGrade = ref('')
  const editedCertificateNumber = ref('')
  const errorMessage = ref('')

  const { data: detail, refresh: refreshDetail } = await useAsyncData<StockItemDetail>(
    `stock-item-${stockItemId}`,
    async () => {
      const stockItem = await requestFetch<StockItemDetailRow>(`/api/stock-items/${stockItemId}`)
      const changes = await requestFetch<ProductChangeRow[]>(`/api/products/${stockItem.productId}/changes`).catch(() => null)
      return { stockItem, changes }
    },
  )

  const stockItem = computed(() => detail.value?.stockItem ?? null)
  const changes = computed<ProductChangeRow[]>(() => detail.value?.changes ?? [])
  const areChangesUnavailable = computed(() => detail.value?.changes === null)
  const purchaseTrackingReference = computed(() => stockItem.value?.purchaseTrackingReference ?? null)
  const locations = computed<LocationRow[]>(() => fetchedLocations.value ?? [])
  const locationLabel = computed(() =>
    locations.value.find(location => location.id === stockItem.value?.locationId)?.label ?? '—')
  const gradingCompanySuggestions = computed<string[]>(() => fetchedGradingCompanies.value ?? [])
  const isInTransit = computed(() => stockItem.value?.status === 'in-transit')
  const isInStock = computed(() => stockItem.value?.status === 'in-stock')
  const isHeld = computed(() => stockItem.value !== null && heldStockItemStatuses.includes(stockItem.value.status))
  const isGradedCard = computed(() => stockItem.value?.productCategory === 'graded-card')
  const saleCreationPath = buildSaleCreationPath([stockItemId])

  const conditionOptions = computed(() => {
    const category = stockItem.value?.productCategory ?? 'other'
    return conditionCodesFor(isProductCategory(category) ? category : 'other')
      .map(code => ({ value: code, title: conditionLabel(code) }))
  })

  const loadEditedValues = () => {
    if (stockItem.value === null) {
      return
    }
    editedCondition.value = stockItem.value.condition as ConditionCode
    editedLocationId.value = stockItem.value.locationId
    editedNotes.value = stockItem.value.notes ?? ''
    editedGradingCompany.value = stockItem.value.gradingCompany
    editedGrade.value = stockItem.value.grade ?? ''
    editedCertificateNumber.value = stockItem.value.certificateNumber ?? ''
  }

  const runMutation = async (mutation: () => Promise<unknown>, afterRefresh: () => void = () => undefined): Promise<void> => {
    errorMessage.value = ''
    try {
      await mutation()
      await refreshDetail()
      afterRefresh()
    }
    catch (failure) {
      errorMessage.value = describeRequestFailure(failure)
    }
  }

  const saveChanges = () =>
    runMutation(() => sendRequest(`/api/stock-items/${stockItemId}`, {
      method: 'PATCH',
      body: buildStockItemChanges({
        condition: editedCondition.value,
        locationId: editedLocationId.value,
        notes: editedNotes.value,
        gradingCompany: editedGradingCompany.value,
        grade: editedGrade.value,
        certificateNumber: editedCertificateNumber.value,
      }, isGradedCard.value),
    }), loadEditedValues)

  const receiveStockItem = () =>
    runMutation(() => sendRequest(`/api/stock-items/${stockItemId}/receive`, {
      method: 'POST',
      body: { receivedOn: todayAsLocalCalendarDate() },
    }))

  loadEditedValues()

  return {
    stockItem,
    locations,
    changes,
    areChangesUnavailable,
    purchaseTrackingReference,
    locationLabel,
    editedCondition,
    editedLocationId,
    editedNotes,
    editedGradingCompany,
    editedGrade,
    editedCertificateNumber,
    gradingCompanySuggestions,
    conditionOptions,
    isInTransit,
    isInStock,
    isHeld,
    isGradedCard,
    saleCreationPath,
    errorMessage,
    saveChanges,
    receiveStockItem,
  }
}
