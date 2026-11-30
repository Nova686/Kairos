import { sql } from 'drizzle-orm'
import { boolean, check, date, integer, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { users } from './accounts.ts'
import { stockItems } from './stock.ts'

export const persons = pgTable('persons', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: uuid('owner_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
  name: text('name').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const sales = pgTable('sales', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: uuid('owner_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
  soldOn: date('sold_on').notNull(),
  platform: text('platform').notNull(),
  buyerPersonId: uuid('buyer_person_id').references(() => persons.id, { onDelete: 'restrict' }),
  totalPriceCents: integer('total_price_cents').notNull(),
  shippingIncluded: boolean('shipping_included').notNull(),
  shippingCostCents: integer('shipping_cost_cents').notNull().default(0),
  platformFeesCents: integer('platform_fees_cents').notNull().default(0),
  packagingCostCents: integer('packaging_cost_cents').notNull().default(0),
  trackingReference: text('tracking_reference'),
  deliveredOn: date('delivered_on'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const saleItems = pgTable('sale_items', {
  saleId: uuid('sale_id').notNull().references(() => sales.id, { onDelete: 'restrict' }),
  stockItemId: uuid('stock_item_id').notNull().unique().references(() => stockItems.id, { onDelete: 'restrict' }),
  allocatedSaleCents: integer('allocated_sale_cents').notNull(),
}, table => [primaryKey({ columns: [table.saleId, table.stockItemId] })])

export const platformFeeRates = pgTable('platform_fee_rates', {
  id: uuid('id').primaryKey().defaultRandom(),
  ownerId: uuid('owner_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
  platform: text('platform').notNull(),
  feeBasisPoints: integer('fee_basis_points').notNull().default(0),
  fixedFeeCents: integer('fixed_fee_cents').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex('platform_fee_rates_owner_id_platform_unique').on(table.ownerId, sql`lower(${table.platform})`),
  check('platform_fee_rates_fee_basis_points_check', sql`${table.feeBasisPoints} between 0 and 10000`),
  check('platform_fee_rates_fixed_fee_cents_check', sql`${table.fixedFeeCents} >= 0`),
])
