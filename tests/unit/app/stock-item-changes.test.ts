import { buildStockItemChanges, type StockItemEditedValues } from '../../../app/utils/stock-item-changes.ts'

const editedValues: StockItemEditedValues = {
  condition: 'graded',
  locationId: 'cellar',
  notes: '  ',
  gradingCompany: ' PCA ',
  grade: '9.5',
  certificateNumber: '',
}

describe('buildStockItemChanges', () => {
  it('sends the trimmed grading fields of a graded card and blanks them to null', () => {
    expect(buildStockItemChanges(editedValues, true)).toEqual({
      condition: 'graded',
      locationId: 'cellar',
      notes: null,
      gradingCompany: 'PCA',
      grade: '9.5',
      certificateNumber: null,
    })
  })

  it('clears a grading company emptied from the combobox', () => {
    expect(buildStockItemChanges({ ...editedValues, gradingCompany: null }, true).gradingCompany).toBeNull()
  })

  it('leaves the grading fields out for any other product and keeps the notes as typed', () => {
    expect(buildStockItemChanges({ ...editedValues, condition: 'sealed', notes: 'Coin abîmé ' }, false)).toEqual({
      condition: 'sealed',
      locationId: 'cellar',
      notes: 'Coin abîmé ',
    })
  })
})
