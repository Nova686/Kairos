import { isoCalendarDateSchema } from '~~/shared/validation/iso-calendar-date.ts'

export type DeliveryDateKind = 'reception' | 'delivery'

export interface DeliveryDateWording {
  title: string
  confirmLabel: string
  tooEarlyMessage: string
}

export interface DeliveryDateBounds {
  earliestDate: string
  latestDate: string
  tooEarlyMessage: string
}

const deliveryDateWordings: Record<DeliveryDateKind, DeliveryDateWording> = {
  reception: {
    title: 'Date de réception',
    confirmLabel: 'Reçu',
    tooEarlyMessage: 'La réception ne peut pas précéder l’achat',
  },
  delivery: {
    title: 'Date de livraison',
    confirmLabel: 'Livré',
    tooEarlyMessage: 'La livraison ne peut pas précéder la vente',
  },
}

export const describeDeliveryDateKind = (deliveryDateKind: DeliveryDateKind): DeliveryDateWording =>
  deliveryDateWordings[deliveryDateKind]

export const describeDeliveryDateProblem = (chosenDate: string, bounds: DeliveryDateBounds): string | null => {
  if (!isoCalendarDateSchema.safeParse(chosenDate).success) {
    return 'Choisissez une date'
  }
  if (chosenDate > bounds.latestDate) {
    return 'La date ne peut pas être dans le futur'
  }
  if (chosenDate < bounds.earliestDate) {
    return bounds.tooEarlyMessage
  }
  return null
}
