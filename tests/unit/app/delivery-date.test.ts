import { describeDeliveryDateKind, describeDeliveryDateProblem } from '../../../app/utils/delivery-date.ts'

const receptionBounds = {
  earliestDate: '2026-11-02',
  latestDate: '2026-11-30',
  tooEarlyMessage: describeDeliveryDateKind('reception').tooEarlyMessage,
}

describe('describeDeliveryDateProblem', () => {
  it('accepts today, the earliest date and any day between', () => {
    expect(describeDeliveryDateProblem('2026-11-30', receptionBounds)).toBeNull()
    expect(describeDeliveryDateProblem('2026-11-02', receptionBounds)).toBeNull()
    expect(describeDeliveryDateProblem('2026-11-15', receptionBounds)).toBeNull()
  })

  it('refuses a date in the future', () => {
    expect(describeDeliveryDateProblem('2026-12-01', receptionBounds)).toBe('La date ne peut pas être dans le futur')
  })

  it('refuses a date before the purchase or the sale', () => {
    expect(describeDeliveryDateProblem('2026-11-01', receptionBounds)).toBe('La réception ne peut pas précéder l’achat')
    expect(describeDeliveryDateProblem('2026-11-01', {
      ...receptionBounds,
      tooEarlyMessage: describeDeliveryDateKind('delivery').tooEarlyMessage,
    })).toBe('La livraison ne peut pas précéder la vente')
  })

  it('asks for a date when the field is empty or not a calendar date', () => {
    expect(describeDeliveryDateProblem('', receptionBounds)).toBe('Choisissez une date')
    expect(describeDeliveryDateProblem('2026-02-30', receptionBounds)).toBe('Choisissez une date')
  })
})

describe('describeDeliveryDateKind', () => {
  it('labels the confirmation like the one-tap action it replaces', () => {
    expect(describeDeliveryDateKind('reception')).toMatchObject({ title: 'Date de réception', confirmLabel: 'Reçu' })
    expect(describeDeliveryDateKind('delivery')).toMatchObject({ title: 'Date de livraison', confirmLabel: 'Livré' })
  })
})
