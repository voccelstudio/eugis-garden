export function aplicarOverridesPrecios(items, overrides = {}) {
  return items.map((item) => {
    if (!Object.prototype.hasOwnProperty.call(overrides, item.id)) return item
    const valor = overrides[item.id]
    return {
      ...item,
      precio: valor === '' || valor === undefined ? null : valor,
    }
  })
}

export function contarSinPrecio(items) {
  return items.filter((it) => !(Number(it.precio) > 0)).length
}
