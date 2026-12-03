/** An academic year is identified by its starting calendar year (2026 → 2026/2027). */
export type AcademicYear = number

/** The academic year starts in September (ERS glossary: "from September to June"). */
export function currentAcademicYear(today: Date = new Date()): AcademicYear {
  return today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1
}

/** "2026 / 2027" */
export function formatAcademicYear(year: AcademicYear): string {
  return `${year} / ${year + 1}`
}

/** "26/27" */
export function formatAcademicYearShort(year: AcademicYear): string {
  return `${String(year % 100).padStart(2, '0')}/${String((year + 1) % 100).padStart(2, '0')}`
}
