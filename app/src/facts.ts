// The facts a vault can hold. The proof sees twelve numbered lines; names and units live only here.
export interface FactKind { name: string; hint: string; show(value: number): string; read(text: string): number | null }

const measure = (name: string, hint: string, from: number, to: number): FactKind => ({
  name, hint,
  show: (mm) => `${(mm / 10).toFixed(1)} cm`,
  read: (text) => {
    const cm = Number(text.replace(',', '.').replace(/\s*cm$/i, ''))
    const mm = Math.round(cm * 10)
    return Number.isFinite(cm) && mm >= from && mm <= to ? mm : null
  },
})

const DAY = 86_400_000
const start = Date.UTC(1900, 0, 1)
export const dayNumber = (date: string) => Math.round((Date.parse(`${date}T00:00:00Z`) - start) / DAY)
export const dateOf = (day: number) => new Date(start + day * DAY).toISOString().slice(0, 10)
const inWords = (day: number) => new Date(start + day * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export const CHEST = 1, WAIST = 2, SHOULDERS = 3, SLEEVE = 4, BIRTHDAY = 8, PIN = 9
export const facts: Record<number, FactKind> = {
  [CHEST]: measure('Chest', 'around the widest part', 500, 1800),
  [WAIST]: measure('Waist', 'around the navel', 400, 1800),
  [SHOULDERS]: measure('Shoulders', 'from seam to seam', 250, 700),
  [SLEEVE]: measure('Sleeve', 'from shoulder to wrist', 300, 900),
  [BIRTHDAY]: {
    name: 'Birthday', hint: 'year, month and day', show: inWords,
    read: (text) => (/^\d{4}-\d{2}-\d{2}$/.test(text) && Date.parse(text) < Date.now() && text >= '1900-01-02' ? dayNumber(text) : null),
  },
  // Stored as 10000 + the PIN, so that 0000 is a PIN and an empty line is still empty.
  [PIN]: {
    name: 'Order PIN', hint: 'four digits', show: (v) => String(v - 10_000).padStart(4, '0'),
    read: (text) => (/^\d{4}$/.test(text) ? 10_000 + Number(text) : null),
  },
}
