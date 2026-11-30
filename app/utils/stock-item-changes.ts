export interface StockItemEditedValues {
  condition: string | null
  locationId: string | null
  notes: string
  gradingCompany: string | null
  grade: string
  certificateNumber: string
}

export interface StockItemChangesRequest {
  condition: string | null
  locationId: string | null
  notes: string | null
  gradingCompany?: string | null
  grade?: string | null
  certificateNumber?: string | null
}

const trimmedTextOrNull = (text: string | null): string | null => {
  const trimmedText = (text ?? '').trim()
  return trimmedText === '' ? null : trimmedText
}

export const buildStockItemChanges = (editedValues: StockItemEditedValues, isGradedCard: boolean): StockItemChangesRequest => {
  const commonChanges = {
    condition: editedValues.condition,
    locationId: editedValues.locationId,
    notes: editedValues.notes.trim() === '' ? null : editedValues.notes,
  }
  if (!isGradedCard) {
    return commonChanges
  }
  return {
    ...commonChanges,
    gradingCompany: trimmedTextOrNull(editedValues.gradingCompany),
    grade: trimmedTextOrNull(editedValues.grade),
    certificateNumber: trimmedTextOrNull(editedValues.certificateNumber),
  }
}
