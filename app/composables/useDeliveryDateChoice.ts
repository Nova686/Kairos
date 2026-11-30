import type { DeliveryDateKind } from '~/utils/delivery-date'

export const useDeliveryDateChoice = (
  isOpen: Ref<boolean>,
  deliveryDateKind: Ref<DeliveryDateKind>,
  earliestDate: Ref<string>,
) => {
  const latestDate = ref(todayAsLocalCalendarDate())
  const chosenDate = ref(latestDate.value)

  watch(isOpen, (isNowOpen) => {
    if (isNowOpen) {
      latestDate.value = todayAsLocalCalendarDate()
      chosenDate.value = latestDate.value
    }
  })

  const wording = computed(() => describeDeliveryDateKind(deliveryDateKind.value))

  const dateProblem = computed(() => describeDeliveryDateProblem(chosenDate.value, {
    earliestDate: earliestDate.value,
    latestDate: latestDate.value,
    tooEarlyMessage: wording.value.tooEarlyMessage,
  }))

  return { chosenDate, latestDate, wording, dateProblem }
}
