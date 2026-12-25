const LOCALE = 'es-BO'
const CURRENCY_SYMBOL = 'Bs'

const amountFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: 'always',
})
const compactFormat = new Intl.NumberFormat(LOCALE, {
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** Formats integer cents, e.g. 125050 -> "Bs 1.250,50". */
export function formatMoney(cents: number) {
  const sign = cents < 0 ? '−' : ''
  return `${sign}${CURRENCY_SYMBOL}\u00a0${amountFormat.format(Math.abs(cents) / 100)}`
}

export function formatCompact(cents: number) {
  // Some browsers mix "5 K" and "10 k" within this locale.
  return compactFormat.format(cents / 100).replace('K', 'k')
}

/** Formats cents for an editable input, e.g. 125050 -> "1250,50". */
export function centsToInput(cents: number) {
  return (cents / 100).toFixed(2).replace('.', ',').replace(/,00$/, '')
}

/**
 * Parses what people actually type: "1250", "1.250,50", "1,250.50", "12.5".
 * A lone separator followed by exactly three digits is read as thousands.
 * Returns integer cents, or null when the text is not a positive amount.
 */
export function parseAmount(input: string): number | null {
  const text = input.replace(/\s|bs\.?/gi, '')
  if (!/^\d[\d.,]*$/.test(text)) return null

  const lastSeparator = Math.max(text.lastIndexOf('.'), text.lastIndexOf(','))
  let whole = text
  let decimals = ''

  if (lastSeparator !== -1) {
    const tail = text.slice(lastSeparator + 1)
    const separator = text.charAt(lastSeparator)
    const isRepeated = text.indexOf(separator) !== lastSeparator
    if (tail.length !== 3 && !isRepeated) {
      whole = text.slice(0, lastSeparator)
      decimals = tail
    }
  }

  if (decimals.length > 2) return null
  // Any separator left in the whole part must delimit groups of three digits.
  if (!/^\d+$/.test(whole) && !/^\d{1,3}([.,]\d{3})+$/.test(whole)) return null

  const cents = Number(whole.replace(/[.,]/g, '')) * 100 + Number(decimals.padEnd(2, '0'))
  return cents > 0 && Number.isSafeInteger(cents) ? cents : null
}
