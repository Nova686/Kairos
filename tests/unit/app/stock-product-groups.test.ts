import { describe, expect, it } from 'vitest'
import {
  describeGroupCardStatus,
  describeGroupStatus,
  groupStockRowsByProduct,
  summarizeGroupValue,
  type StockGroupableRow,
} from '../../../app/utils/stock-product-groups.ts'
import { sortStockListRows } from '../../../app/utils/stock-list-view.ts'
import type { StockItemValueDescription } from '../../../app/utils/stock-value-view.ts'

const valuedAt = (valueCents: number, gainCents: number, isApproximate = false): StockItemValueDescription => ({
  state: 'valued',
  hasPrice: true,
  valueCents,
  gainCents,
  isApproximate,
  approximateTooltip: isApproximate ? 'estimé à partir de l’état Bon' : null,
})

const withoutPrice: StockItemValueDescription = {
  state: 'no-price',
  hasPrice: false,
  valueCents: null,
  gainCents: null,
  isApproximate: false,
  approximateTooltip: null,
}

const notHeld: StockItemValueDescription = { ...withoutPrice, state: 'not-applicable' }

const unit = (overrides: Partial<StockGroupableRow>): StockGroupableRow => {
  const valueDescription = overrides.valueDescription ?? valuedAt(12000, 2000)
  return {
    id: 'unit',
    productId: 'display',
    productName: 'Display',
    productCategory: 'pokemon-sealed',
    productImageUrl: null,
    conditionText: 'Neuf scellé',
    conditionTone: 'primary',
    locationText: 'Cave',
    status: 'in-stock',
    purchasePriceCents: 10000,
    valueCents: valueDescription.valueCents,
    gainCents: valueDescription.gainCents,
    valueDescription,
    ...overrides,
  }
}

describe('groupStockRowsByProduct', () => {
  it('gathers the units of each product and sums their purchase price, value and gain', () => {
    const [displayGroup, boosterGroup] = groupStockRowsByProduct([
      unit({ id: 'd1', valueDescription: valuedAt(12000, 2000) }),
      unit({ id: 'b1', productId: 'booster', productName: 'Booster', purchasePriceCents: 500, valueDescription: valuedAt(600, 100) }),
      unit({ id: 'd2', valueDescription: valuedAt(13000, 3000) }),
    ])

    expect(displayGroup).toMatchObject({
      productId: 'display',
      productName: 'Display',
      purchasePriceCents: 20000,
      valueCents: 25000,
      gainCents: 5000,
      conditionText: 'Neuf scellé',
      locationText: 'Cave',
      statusText: 'en stock',
      cardStatusText: null,
    })
    expect(displayGroup!.units.map(groupUnit => groupUnit.id)).toEqual(['d1', 'd2'])
    expect(boosterGroup!.units.map(groupUnit => groupUnit.id)).toEqual(['b1'])
  })

  it('orders the groups by the position of their first unit in the sorted list', () => {
    const sortedRows = sortStockListRows([
      unit({ id: 'd-low', valueDescription: valuedAt(10500, 500) }),
      unit({ id: 'b-mid', productId: 'booster', productName: 'Booster', valueDescription: valuedAt(11000, 1000) }),
      unit({ id: 'd-high', valueDescription: valuedAt(15000, 5000) }),
    ], 'gain')

    const groups = groupStockRowsByProduct(sortedRows)

    expect(groups.map(group => group.productId)).toEqual(['display', 'booster'])
    expect(groups[0]!.units.map(groupUnit => groupUnit.id)).toEqual(['d-high', 'd-low'])
  })

  it('counts the distinct conditions and locations when the units differ', () => {
    const [group] = groupStockRowsByProduct([
      unit({ id: 'a', conditionText: 'Neuf scellé', locationText: 'Cave' }),
      unit({ id: 'b', conditionText: 'Boîte abîmée', locationText: 'Grenier' }),
      unit({ id: 'c', conditionText: 'Neuf scellé', locationText: '—' }),
    ])

    expect(group).toMatchObject({ conditionText: '2 états', locationText: '3 lieux' })
  })

  it('answers no group for an empty list', () => {
    expect(groupStockRowsByProduct([])).toEqual([])
  })
})

describe('summarizeGroupValue', () => {
  it('shows no value as soon as one held unit has no price', () => {
    expect(summarizeGroupValue([valuedAt(12000, 2000), withoutPrice])).toEqual(withoutPrice)
  })

  it('values only the held units and ignores the sold ones', () => {
    expect(summarizeGroupValue([valuedAt(12000, 2000), notHeld, valuedAt(8000, -1000)])).toMatchObject({
      state: 'valued',
      valueCents: 20000,
      gainCents: 1000,
      isApproximate: false,
      approximateTooltip: null,
    })
  })

  it('is not applicable when no unit is held any more', () => {
    expect(summarizeGroupValue([notHeld, notHeld])).toEqual(notHeld)
  })

  it('keeps the description of a single held unit as it is', () => {
    expect(summarizeGroupValue([notHeld, valuedAt(5000, 100, true)])).toEqual(valuedAt(5000, 100, true))
  })

  it('marks the sum approximate and counts the approximate units', () => {
    expect(summarizeGroupValue([valuedAt(5000, 100, true), valuedAt(6000, 200), valuedAt(7000, 300, true)])).toMatchObject({
      valueCents: 18000,
      isApproximate: true,
      approximateTooltip: '2 exemplaires estimés à partir d’un autre état',
    })
  })
})

describe('describeGroupStatus', () => {
  it('names the shared status of every unit', () => {
    expect(describeGroupStatus(['in-transit', 'in-transit'])).toBe('en livraison')
  })

  it('counts each status in the lifecycle order when the units differ', () => {
    expect(describeGroupStatus(['in-stock', 'sold', 'in-transit', 'in-stock'])).toBe('1 en livraison · 2 en stock · 1 vendu')
  })
})

describe('describeGroupCardStatus', () => {
  it('hides the status of a group fully in stock and shows it otherwise', () => {
    expect(describeGroupCardStatus(['in-stock', 'in-stock'])).toBeNull()
    expect(describeGroupCardStatus(['in-stock', 'in-transit'])).toBe('1 en livraison · 1 en stock')
  })
})
