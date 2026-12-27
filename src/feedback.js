export const deckVersion = 'house-88-v1'

export function newRoundId() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('')
}

export function cardData(mode, cardIndex, cardNumber, roundId) {
  return { deckVersion, mode, cardIndex, cardNumber, roundId }
}

// El modo local funciona incluso si el servidor de estadísticas no responde.
export async function soloEvent(card, type, value) {
  try {
    const origin = new URL(import.meta.env.VITE_HOUSE_GAME_ORIGIN)
    if (origin.protocol !== 'https:' && !(import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(origin.hostname))) return false
    const response = await fetch(new URL('/api/house-game/solo-events', origin), {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...card, type, value }),
      keepalive: true, signal: AbortSignal.timeout(5000),
    })
    return response.ok && (await response.json()).ok === true
  } catch {
    return false
  }
}
