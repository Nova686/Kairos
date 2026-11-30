import type { DeliveryDateKind } from '~/utils/delivery-date'
import type { ParcelProductCount } from '~/utils/incoming-parcel-view'

export interface IncomingParcelRow {
  purchaseId: string
  sellerLabel: string | null
  purchasedOn: string
  trackingReference: string | null
  products: ParcelProductCount[]
  unitCount: number
}

export interface OutgoingDeliveryRow {
  saleId: string
  productNames: string[]
  trackingReference: string | null
  soldOn: string
}

export interface DeliveryDateRequest {
  kind: DeliveryDateKind
  actionKey: string
  earliestDate: string
}

interface DeliveriesPayload {
  incoming: IncomingParcelRow[]
  outgoing: OutgoingDeliveryRow[]
}

export const isTrackingLink = (trackingReference: string): boolean => /^https?:\/\//i.test(trackingReference)

export const useDeliveries = () => {
  const { data: fetchedDeliveries, refresh, pending } = useFetch<DeliveriesPayload>('/api/deliveries', {
    default: () => ({ incoming: [], outgoing: [] }),
  })
  const incoming = computed<IncomingParcelRow[]>(() => fetchedDeliveries.value?.incoming ?? [])
  const outgoing = computed<OutgoingDeliveryRow[]>(() => fetchedDeliveries.value?.outgoing ?? [])
  const errorMessage = ref('')
  const sendRequest = $fetch as (path: string, options: { method: string, body: unknown }) => Promise<unknown>

  const pendingActionKeys = ref<string[]>([])
  const isActionPending = (actionKey: string): boolean => pendingActionKeys.value.includes(actionKey)

  const runAction = async (actionKey: string, path: string, body: Record<string, string>): Promise<boolean> => {
    if (isActionPending(actionKey)) {
      return false
    }
    pendingActionKeys.value.push(actionKey)
    errorMessage.value = ''
    try {
      await sendRequest(path, { method: 'POST', body })
      await refresh()
      return true
    }
    catch (failure) {
      errorMessage.value = describeRequestFailure(failure)
      return false
    }
    finally {
      pendingActionKeys.value = pendingActionKeys.value.filter(pendingKey => pendingKey !== actionKey)
    }
  }

  const markParcelReceived = (purchaseId: string, receivedOn = todayAsLocalCalendarDate()) =>
    runAction(purchaseId, `/api/purchases/${purchaseId}/receive`, { receivedOn })

  const markDelivered = (saleId: string, deliveredOn = todayAsLocalCalendarDate()) =>
    runAction(saleId, `/api/sales/${saleId}/delivered`, { deliveredOn })

  const deliveryDateRequest = ref<DeliveryDateRequest | null>(null)

  const isDeliveryDateDialogOpen = computed({
    get: () => deliveryDateRequest.value !== null,
    set: (isOpen: boolean) => {
      if (!isOpen) {
        deliveryDateRequest.value = null
      }
    },
  })

  const isDeliveryDateConfirming = computed(() =>
    deliveryDateRequest.value !== null && isActionPending(deliveryDateRequest.value.actionKey),
  )

  const askReceptionDate = (incomingParcel: IncomingParcelRow) => {
    errorMessage.value = ''
    deliveryDateRequest.value = { kind: 'reception', actionKey: incomingParcel.purchaseId, earliestDate: incomingParcel.purchasedOn }
  }

  const askDeliveryDate = (outgoingDelivery: OutgoingDeliveryRow) => {
    errorMessage.value = ''
    deliveryDateRequest.value = { kind: 'delivery', actionKey: outgoingDelivery.saleId, earliestDate: outgoingDelivery.soldOn }
  }

  const confirmDeliveryDate = async (chosenDate: string) => {
    const answeredRequest = deliveryDateRequest.value
    if (answeredRequest === null) {
      return
    }
    const hasSucceeded = answeredRequest.kind === 'reception'
      ? await markParcelReceived(answeredRequest.actionKey, chosenDate)
      : await markDelivered(answeredRequest.actionKey, chosenDate)
    if (hasSucceeded && deliveryDateRequest.value === answeredRequest) {
      deliveryDateRequest.value = null
    }
  }

  return {
    incoming,
    outgoing,
    pending,
    errorMessage,
    isActionPending,
    markParcelReceived,
    markDelivered,
    deliveryDateRequest,
    isDeliveryDateDialogOpen,
    isDeliveryDateConfirming,
    askReceptionDate,
    askDeliveryDate,
    confirmDeliveryDate,
  }
}
