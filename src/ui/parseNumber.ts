// Typed text → number. Accepts Western, Arabic-Indic (٠-٩), Persian (۰-۹) and
// full-width digits, "," or "٫" as the decimal point, and ignores spaces /
// thousands marks. Returns null while the text isn't a number yet ("", "-", "1.").
const DIGITS: Record<string, string> = {}
for (let i = 0; i < 10; i++) {
  DIGITS[String.fromCharCode(0x0660 + i)] = String(i)
  DIGITS[String.fromCharCode(0x06f0 + i)] = String(i)
  DIGITS[String.fromCharCode(0xff10 + i)] = String(i)
}

export function parseNumber(text: string): number | null {
  const t = text
    .replace(/[٠-٩۰-۹０-９]/g, (c) => DIGITS[c])
    .replace(/[٫,]/g, '.')
    .replace(/−/g, '-')
    .replace(/[\s٬']/g, '')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) ? n : null
}
