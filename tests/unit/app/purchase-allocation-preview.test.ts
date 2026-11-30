import {
  buildAllocationPreviewRequest,
  firstUnitCostByLineKey,
  type KeyedSubmissionLine,
} from '../../../app/utils/purchase-allocation-preview.ts'

const buildLine = (overrides: Partial<KeyedSubmissionLine> = {}): KeyedSubmissionLine => ({
  lineKey: 1,
  productId: 'product-1',
  condition: 'sealed-new',
  isGraded: false,
  gradingCompany: 'PSA',
  grade: '10',
  certificateNumber: '',
  locationId: null,
  quantity: 1,
  unitPriceText: '',
  ...overrides,
})

describe('buildAllocationPreviewRequest', () => {
  it('asks for one allocation per unit and remembers the line of each unit', () => {
    const previewRequest = buildAllocationPreviewRequest(
      [buildLine({ lineKey: 4, quantity: 2 }), buildLine({ lineKey: 7, productId: 'product-2' })],
      '30',
      '1,5',
    )

    expect(previewRequest).toEqual({
      body: {
        totalPriceCents: 3000,
        feesCents: 150,
        lines: [
          { productId: 'product-1', condition: 'sealed-new', gradingCompany: null, grade: null },
          { productId: 'product-1', condition: 'sealed-new', gradingCompany: null, grade: null },
          { productId: 'product-2', condition: 'sealed-new', gradingCompany: null, grade: null },
        ],
      },
      unitLineKeys: [4, 4, 7],
    })
  })

  it('sends the grading fields of a graded line for its valuation', () => {
    const previewRequest = buildAllocationPreviewRequest([buildLine({ isGraded: true, condition: 'graded' })], '30', '')

    expect(previewRequest?.body.lines[0]).toEqual({ productId: 'product-1', condition: 'graded', gradingCompany: 'PSA', grade: '10' })
  })

  it('asks nothing without lines, without a total or with an invalid amount', () => {
    expect(buildAllocationPreviewRequest([], '30', '')).toBeNull()
    expect(buildAllocationPreviewRequest([buildLine()], ' ', '')).toBeNull()
    expect(buildAllocationPreviewRequest([buildLine()], 'abc', '')).toBeNull()
    expect(buildAllocationPreviewRequest([buildLine()], '30', '1,234')).toBeNull()
  })
})

describe('firstUnitCostByLineKey', () => {
  it('keeps the allocation of the first unit of each line', () => {
    expect(firstUnitCostByLineKey([4, 4, 7], [1001, 1000, 999])).toEqual({ 4: 1001, 7: 999 })
  })
})
