import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Calendar, monthCells } from '../src/Calendar.tsx'
import { sample } from '../src/sample.ts'

describe('monthCells', () => {
  it('lays December 2026 out in five whole weeks, the 1st on a Tuesday', () => {
    const cells = monthCells(2, 31)
    expect(cells).toHaveLength(35)
    expect(cells.slice(0, 3).map((cell) => cell.day)).toEqual([null, null, 1])
    expect(cells[32]?.day).toBe(31)
    expect(cells.slice(33).map((cell) => cell.day)).toEqual([null, null])
    expect(cells.map((cell) => cell.place)).toEqual([...Array(35).keys()])
  })

  it('needs six weeks when the month reaches into a sixth', () => {
    expect(monthCells(6, 31)).toHaveLength(42)
  })
})

describe('Calendar', () => {
  it('marks today in the month and shows at most two events a day', () => {
    const html = renderToStaticMarkup(<Calendar tab="Month" sample={sample} />)
    expect(html).toContain('December')
    expect(html).toContain('+1')
    expect(html).not.toContain('>Yoga</span><span')
  })

  it('sets an event under an hour on one line in the day', () => {
    const html = renderToStaticMarkup(<Calendar tab="Day" sample={sample} />)
    expect(html).toContain('Standup · 9 AM')
    expect(html).toContain('12:30 PM – 1:30 PM')
  })
})
