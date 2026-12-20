import { describe, it, expect } from 'vitest'
import { formatGs, parseGs } from '../src/domain/dinero.js'
import { aWaNumero } from '../src/domain/telefono.js'
import { calcularTotales } from '../src/domain/totales.js'

describe('dinero', () => {
  it('formatea guaraníes', () => {
    expect(formatGs(1250000)).toBe('Gs. 1.250.000')
    expect(formatGs(7000)).toBe('Gs. 7.000')
    expect(formatGs(0)).toBe('Gs. 0')
  })
  it('parsea', () => {
    expect(parseGs('Gs. 1.250.000')).toBe(1250000)
  })
})

describe('teléfono', () => {
  it.each(['0981 123 456', '+595 981 123456', '981123456', '(0981) 123-456'])(
    'normaliza %s',
    (t) => expect(aWaNumero(t)).toBe('595981123456'),
  )
  it('rechaza inválidos', () => {
    expect(aWaNumero('123')).toBeNull()
  })
})

describe('totales', () => {
  it('IVA incluido', () => {
    expect(calcularTotales({ items: [{ cantidad: 2, precioUnit: 55000 }] })).toEqual({
      subtotal: 110000,
      descuento: 0,
      iva: 10000,
      total: 110000,
    })
  })

  it('IVA discriminado', () => {
    expect(
      calcularTotales({ items: [{ cantidad: 2, precioUnit: 50000 }], ivaIncluido: false }),
    ).toEqual({ subtotal: 100000, descuento: 0, iva: 10000, total: 110000 })
  })

  it('descuento y opcional rechazado', () => {
    expect(
      calcularTotales({
        items: [
          { cantidad: 1, precioUnit: 100000 },
          { cantidad: 1, precioUnit: 50000, opcional: true, aceptado: false },
        ],
        descuentoPct: 10,
      }).total,
    ).toBe(90000)
  })

  it('cantidades decimales (m²)', () => {
    expect(calcularTotales({ items: [{ cantidad: 2.5, precioUnit: 33333 }] }).subtotal).toBe(83333)
  })
})
