import { describe, expect, it } from 'vitest'
import {
  readStoredStockListMode,
  stockListModeStorageKey,
  storeStockListMode,
} from '../../../app/utils/stock-list-mode.ts'

const memoryStorage = (storedEntries: Record<string, string> = {}) => ({
  getItem: (key: string): string | null => storedEntries[key] ?? null,
  setItem: (key: string, storedValue: string): void => {
    storedEntries[key] = storedValue
  },
  storedEntries,
})

const throwingStorage = () => {
  throw new Error('storage blocked')
}

describe('readStoredStockListMode', () => {
  it('reads a remembered mode', () => {
    const storage = memoryStorage({ [stockListModeStorageKey]: 'by-unit' })

    expect(readStoredStockListMode(() => storage)).toBe('by-unit')
  })

  it('falls back to the product grouping when nothing valid is stored', () => {
    expect(readStoredStockListMode(() => memoryStorage())).toBe('by-product')
    expect(readStoredStockListMode(() => memoryStorage({ [stockListModeStorageKey]: 'by-color' }))).toBe('by-product')
  })

  it('falls back to the product grouping when the storage is unavailable', () => {
    expect(readStoredStockListMode(throwingStorage)).toBe('by-product')
  })
})

describe('storeStockListMode', () => {
  it('remembers the chosen mode', () => {
    const storage = memoryStorage()

    expect(storeStockListMode(() => storage, 'by-unit')).toBe(true)
    expect(storage.storedEntries[stockListModeStorageKey]).toBe('by-unit')
  })

  it('reports a storage that refuses the write', () => {
    expect(storeStockListMode(throwingStorage, 'by-unit')).toBe(false)
  })
})
