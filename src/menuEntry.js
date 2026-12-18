const tokenPattern = /^[a-f0-9]{64}$/i

export function resolveMenuEntry(url, menuOrigin, pickupToken) {
  const direct = /^\/mesa(?:\/|$)/.test(url.pathname)
  const references = url.searchParams.getAll('mesa')
  const scanned = direct || references.length > 0
  const token = direct
    ? url.pathname.replace(/^\/mesa\/?/, '').replace(/\/$/, '')
    : scanned ? references[0] : pickupToken

  if (scanned && (!tokenPattern.test(token) || references.length > 1 ||
      (direct && references.length && references[0].toLowerCase() !== token.toLowerCase()))) {
    return { direct, scanned, message: 'El enlace está incompleto. Volvé a escanear el QR.' }
  }

  const tableToken = scanned ? token.toLowerCase() : undefined
  // El destino lo configura HOUSE. La URL del visitante solo aporta el código del QR.
  if (menuOrigin && tokenPattern.test(token)) {
    try {
      const origin = new URL(menuOrigin)
      if (origin.protocol === 'https:' && origin.origin !== url.origin) {
        return { direct, scanned, tableToken, href: new URL('/mesa/' + token.toLowerCase(), origin.origin).href }
      }
    } catch {
      // Si falta el destino válido, mostrar el estado de carta pendiente.
    }
  }
  return {
    direct, scanned, tableToken,
    landingHref: direct ? '/?mesa=' + token.toLowerCase() : undefined,
    message: scanned ? 'La carta todavía no está conectada. Pedí el QR de NevuPay al personal.' : null,
  }
}
