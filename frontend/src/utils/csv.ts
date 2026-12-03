/** CSV helpers for students (UC-015) and criteria (UC-023) import, and grade export (UC-034). */

export type Separator = ',' | ';' | '\t'
export type SeparatorChoice = 'auto' | Separator

export const separatorLabels: Record<SeparatorChoice, string> = {
  auto: 'Automático',
  ',': 'Coma (,)',
  ';': 'Punto y coma (;)',
  '\t': 'Tabulador',
}

export interface ParsedCsv {
  separator: Separator
  header: string[]
  rows: string[][]
}

/** Decodes a file strictly as UTF-8; returns null if the bytes are not valid UTF-8. */
export async function readUtf8(file: File): Promise<string | null> {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
    return text.replace(/^﻿/, '')
  } catch {
    return null
  }
}

/** Picks the separator that splits the first line into the most columns. */
export function detectSeparator(text: string): Separator {
  const firstLine = text.split(/\r?\n/).find((l) => l.trim() !== '') ?? ''
  const candidates: Separator[] = [';', ',', '\t']
  let best: Separator = ','
  let bestCount = 0
  for (const sep of candidates) {
    const count = splitLine(firstLine, sep).length
    if (count > bestCount) {
      best = sep
      bestCount = count
    }
  }
  return best
}

/** RFC 4180-style line splitting with quoted fields. */
function splitLine(line: string, sep: Separator): string[] {
  const out: string[] = []
  let current = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"'
        i++
      } else if (ch === '"') quoted = false
      else current += ch
    } else if (ch === '"') quoted = true
    else if (ch === sep) {
      out.push(current)
      current = ''
    } else current += ch
  }
  out.push(current)
  return out.map((v) => v.trim())
}

export function parseCsv(text: string, choice: SeparatorChoice = 'auto'): ParsedCsv {
  const separator = choice === 'auto' ? detectSeparator(text) : choice
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '')
  const [headerLine = '', ...rest] = lines
  return { separator, header: splitLine(headerLine, separator), rows: rest.map((l) => splitLine(l, separator)) }
}

/** Index of the first header matching any of the (normalized) aliases, or -1. */
export function findColumn(header: string[], aliases: string[]): number {
  const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
  const wanted = aliases.map(norm)
  return header.findIndex((h) => wanted.includes(norm(h)))
}

export function toCsv(rows: (string | number)[][], separator: Separator = ';'): string {
  const escape = (v: string | number) => {
    const s = String(v)
    return /["\n\r]/.test(s) || s.includes(separator) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return rows.map((r) => r.map(escape).join(separator)).join('\r\n')
}
