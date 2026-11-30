import { stockItemStatuses, stockItemStatusLabels, type StockItemStatus } from '~~/shared/stock/stock-item-status.ts'
import { pluralizeFrench } from './pluralize-french.ts'
import type { ConditionChipTone, StockListSortableRow } from './stock-list-view.ts'
import type { StockItemValueDescription } from './stock-value-view.ts'

export interface StockGroupableRow extends StockListSortableRow {
  id: string
  productId: string
  productCategory: string
  productImageUrl: string | null
  conditionText: string
  conditionTone: ConditionChipTone
  locationText: string
  status: StockItemStatus
}

export interface StockProductGroup<Row extends StockGroupableRow> {
  productId: string
  productName: string
  productCategory: string
  productImageUrl: string | null
  conditionText: string
  conditionTone: ConditionChipTone
  locationText: string
  statusText: string
  cardStatusText: string | null
  purchasePriceCents: number
  valueCents: number | null
  gainCents: number | null
  valueDescription: StockItemValueDescription
  units: Row[]
}

const notApplicableValue: StockItemValueDescription = {
  state: 'not-applicable',
  hasPrice: false,
  valueCents: null,
  gainCents: null,
  isApproximate: false,
  approximateTooltip: null,
}

const missingPriceValue: StockItemValueDescription = { ...notApplicableValue, state: 'no-price' }

const sumOf = (amounts: (number | null)[]): number =>
  amounts.reduce<number>((total, amount) => total + (amount ?? 0), 0)

const describeSharedTextOrCount = (texts: string[], singularNoun: string, pluralNoun: string): string => {
  const distinctTexts = [...new Set(texts)]
  return distinctTexts.length === 1 ? distinctTexts[0]! : pluralizeFrench(distinctTexts.length, singularNoun, pluralNoun)
}

export const describeGroupStatus = (statuses: StockItemStatus[]): string => {
  const presentStatuses = stockItemStatuses.filter(status => statuses.includes(status))
  if (presentStatuses.length === 1) {
    return stockItemStatusLabels[presentStatuses[0]!]
  }
  return presentStatuses
    .map(status => `${statuses.filter(unitStatus => unitStatus === status).length} ${stockItemStatusLabels[status]}`)
    .join(' · ')
}

export const describeGroupCardStatus = (statuses: StockItemStatus[]): string | null =>
  statuses.every(status => status === 'in-stock') ? null : describeGroupStatus(statuses)

export const summarizeGroupValue = (valueDescriptions: StockItemValueDescription[]): StockItemValueDescription => {
  const heldValueDescriptions = valueDescriptions.filter(valueDescription => valueDescription.state !== 'not-applicable')
  if (heldValueDescriptions.length === 0) {
    return notApplicableValue
  }
  if (heldValueDescriptions.length === 1) {
    return heldValueDescriptions[0]!
  }
  if (heldValueDescriptions.some(valueDescription => valueDescription.state === 'no-price')) {
    return missingPriceValue
  }
  const approximateCount = heldValueDescriptions.filter(valueDescription => valueDescription.isApproximate).length
  return {
    state: 'valued',
    hasPrice: true,
    valueCents: sumOf(heldValueDescriptions.map(valueDescription => valueDescription.valueCents)),
    gainCents: sumOf(heldValueDescriptions.map(valueDescription => valueDescription.gainCents)),
    isApproximate: approximateCount > 0,
    approximateTooltip: approximateCount > 0
      ? `${pluralizeFrench(approximateCount, 'exemplaire estimé', 'exemplaires estimés')} à partir d’un autre état`
      : null,
  }
}

const describeProductGroup = <Row extends StockGroupableRow>(units: Row[]): StockProductGroup<Row> => {
  const [firstUnit] = units as [Row, ...Row[]]
  const statuses = units.map(unit => unit.status)
  const valueDescription = summarizeGroupValue(units.map(unit => unit.valueDescription))
  return {
    productId: firstUnit.productId,
    productName: firstUnit.productName,
    productCategory: firstUnit.productCategory,
    productImageUrl: firstUnit.productImageUrl,
    conditionText: describeSharedTextOrCount(units.map(unit => unit.conditionText), 'état', 'états'),
    conditionTone: firstUnit.conditionTone,
    locationText: describeSharedTextOrCount(units.map(unit => unit.locationText), 'lieu', 'lieux'),
    statusText: describeGroupStatus(statuses),
    cardStatusText: describeGroupCardStatus(statuses),
    purchasePriceCents: sumOf(units.map(unit => unit.purchasePriceCents)),
    valueCents: valueDescription.valueCents,
    gainCents: valueDescription.gainCents,
    valueDescription,
    units,
  }
}

export const groupStockRowsByProduct = <Row extends StockGroupableRow>(sortedRows: Row[]): StockProductGroup<Row>[] => {
  const unitsByProductId = new Map<string, Row[]>()
  sortedRows.forEach((row) => {
    const productUnits = unitsByProductId.get(row.productId)
    if (productUnits === undefined) {
      unitsByProductId.set(row.productId, [row])
      return
    }
    productUnits.push(row)
  })
  return [...unitsByProductId.values()].map(describeProductGroup)
}
