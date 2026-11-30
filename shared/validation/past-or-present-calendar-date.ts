import { isoCalendarDateSchema } from './iso-calendar-date.ts'

const easternmostUtcOffsetMilliseconds = 14 * 60 * 60 * 1000

export const latestCalendarDateAnywhere = (moment: Date): string =>
  new Date(moment.getTime() + easternmostUtcOffsetMilliseconds).toISOString().slice(0, 10)

export const pastOrPresentCalendarDateSchema = isoCalendarDateSchema.refine(
  calendarDate => calendarDate <= latestCalendarDateAnywhere(new Date()),
  { message: 'Date dans le futur' },
)
