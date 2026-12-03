import type { ParsedCsv } from '../../utils/csv'
import { findColumn } from '../../utils/csv'
import { normalizeText } from '../../utils/format'
import type { Student } from '../../data/types'

export type RowStatus = 'new' | 'duplicate' | 'error'

export interface StudentRow {
  name: string
  surname: string
  code: string
  status: RowStatus
  reason?: string
}

export interface StudentImportAnalysis {
  /** Human-readable list of the recognised columns, or null if the format is invalid. */
  recognised: string[] | null
  rows: StudentRow[]
}

/** UC-015: maps CSV rows to students and classifies them as new / duplicated / error. */
export function analyseStudentCsv(csv: ParsedCsv, existing: Student[], allStudents: Student[]): StudentImportAnalysis {
  const nameCol = findColumn(csv.header, ['nombre', 'name'])
  const surnameCol = findColumn(csv.header, ['apellidos', 'apellido', 'surname'])
  const codeCol = findColumn(csv.header, ['id', 'identificador', 'código', 'codigo', 'nie'])
  const combinedCol = findColumn(csv.header, ['alumno/a', 'alumno', 'alumna'])

  const separate = nameCol >= 0 && surnameCol >= 0
  if (!separate && combinedCol < 0) return { recognised: null, rows: [] }

  const recognised = separate ? ['nombre', 'apellidos'] : ['alumno/a (apellidos, nombre)']
  if (codeCol >= 0) recognised.push('identificador')

  const groupNames = new Set(existing.map((s) => normalizeText(`${s.name} ${s.surname}`)))
  const groupCodes = new Set(existing.map((s) => s.code.toLowerCase()))
  const allCodes = new Map(allStudents.map((s) => [s.code.toLowerCase(), s]))
  const seen = new Set<string>()

  const rows = csv.rows.map((cells): StudentRow => {
    let name = ''
    let surname = ''
    if (separate) {
      name = cells[nameCol] ?? ''
      surname = cells[surnameCol] ?? ''
    } else {
      const [s = '', n = ''] = (cells[combinedCol] ?? '').split(',').map((v) => v.trim())
      surname = s
      name = n
    }
    const code = codeCol >= 0 ? (cells[codeCol] ?? '').trim() : ''
    if (!name.trim() || !surname.trim()) return { name, surname, code, status: 'error', reason: 'Falta nombre o apellidos' }

    const key = normalizeText(`${name} ${surname}`)
    if (groupNames.has(key) || (code && groupCodes.has(code.toLowerCase()))) {
      return { name, surname, code, status: 'duplicate', reason: 'Ya está en el grupo' }
    }
    if (seen.has(key)) return { name, surname, code, status: 'duplicate', reason: 'Repetido en el archivo' }
    if (code && allCodes.has(code.toLowerCase())) {
      return { name, surname, code, status: 'error', reason: `El identificador ${code} ya existe` }
    }
    seen.add(key)
    return { name, surname, code, status: 'new' }
  })

  return { recognised, rows }
}
