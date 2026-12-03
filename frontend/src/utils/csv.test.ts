import { describe, expect, it } from 'vitest'
import { detectSeparator, findColumn, parseCsv, toCsv } from './csv'

describe('CSV import (UC-015 / UC-023)', () => {
  it.each([
    ['Nombre;Apellidos\nAna;García', ';'],
    ['Nombre,Apellidos\nAna,García', ','],
    ['Nombre\tApellidos\nAna\tGarcía', '\t'],
  ])('detects the separator of %j', (text, sep) => expect(detectSeparator(text)).toBe(sep))

  it('parses quoted fields and skips blank lines', () => {
    const parsed = parseCsv('"Alumno/a";Id\r\n"García Martín, Ana";A001\r\n\r\n"Ruiz ""Peque"" Cano, Sofía";A007')
    expect(parsed.header).toEqual(['Alumno/a', 'Id'])
    expect(parsed.rows).toEqual([
      ['García Martín, Ana', 'A001'],
      ['Ruiz "Peque" Cano, Sofía', 'A007'],
    ])
  })

  it('respects a forced separator', () => {
    expect(parseCsv('a,b;c\n1,2;3', ';').rows).toEqual([['1,2', '3']])
  })

  it('finds columns ignoring case and accents', () => {
    expect(findColumn(['CÓDIGO', 'Descripción'], ['codigo'])).toBe(0)
    expect(findColumn(['CÓDIGO', 'Descripción'], ['descripcion'])).toBe(1)
    expect(findColumn(['x'], ['nombre'])).toBe(-1)
  })

  it('round-trips through toCsv', () => {
    const rows = [['Identificador', 'Apellidos'], ['A001', 'García; Martín']]
    expect(parseCsv(toCsv(rows, ';'), ';').rows).toEqual([['A001', 'García; Martín']])
  })
})
