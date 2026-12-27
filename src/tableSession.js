import { io } from 'socket.io-client'
import { decks } from './decks.js'

export function validState(state) {
  if (!state || typeof state.roomId !== 'string' || !Number.isInteger(state.revision) ||
      typeof state.tableName !== 'string' || !Array.isArray(state.players) ||
      !state.players.every(p => p && typeof p.id === 'string' && typeof p.name === 'string' &&
        typeof p.online === 'boolean')) return false
  if (state.phase === 'lobby' || state.phase === 'finished') return true
  const deck = decks.find(d => d.id === state.mode)
  const count = state.cardCount ?? 20
  return state.phase === 'playing' && !!deck && Number.isInteger(state.cardIndex) &&
    Number.isInteger(count) && count > 0 && count <= deck.cards.length &&
    state.cardIndex >= 0 && state.cardIndex < deck.cards.length &&
    Number.isInteger(state.cardNumber) && state.cardNumber > 0 && state.cardNumber <= count
}

export function connectTable(origin, credentials, events) {
  const socket = io(new URL('/house-game', origin).href, {
    autoConnect: false, timeout: 8000, forceNew: true,
  })
  let identity = credentials
  let current = null
  let joined = false
  let busy = false
  let closed = false

  function close() {
    closed = true
    socket.removeAllListeners()
    socket.disconnect()
  }

  function fail(code) {
    close()
    events.failed(code)
  }

  function accept(state) {
    if (!joined || closed || !validState(state)) return
    if (current && (state.roomId !== current.roomId || state.revision <= current.revision)) return
    current = state
    events.state(state)
  }

  socket.on('connect', () => {
    const connection = socket.id
    socket.timeout(8000).emit('game:join', identity, (err, reply) => {
      if (closed || socket.id !== connection) return
      if (err || !reply?.ok) return fail(reply?.code || 'CONNECTION')
      if (!validState(reply.state) || !reply.playerId || !reply.resumeToken) return fail('PROTOCOL')
      identity = { ...identity, resumeToken: reply.resumeToken }
      current = null
      joined = true
      events.joined(reply.playerId, reply.resumeToken, reply.myReaction ?? null)
      accept(reply.state)
    })
  })
  socket.on('game:state', accept)
  socket.on('game:closed', () => fail('ROOM_CLOSED'))
  socket.on('disconnect', () => {
    joined = false
    busy = false
    events.pending(false)
    if (socket.active) events.offline()
    else fail('CONNECTION')
  })
  socket.on('connect_error', () => {
    if (!socket.active || !current) fail('CONNECTION')
    else events.offline()
  })
  socket.connect()

  function send(type, mode, revision) {
    if (closed || busy || !joined || !socket.connected || !current) return
    const leave = type === 'leave'
    if (!leave && current.revision !== revision) return
    busy = true
    events.pending(true)
    const connection = socket.id
    const ack = (err, reply) => {
      if (closed || socket.id !== connection) return
      busy = false
      events.pending(false)
      if (err || !reply) return fail('CONNECTION')
      if (reply.ok && leave) return fail('LEFT')
      if (reply.state) accept(reply.state)
      if (!reply.ok) {
        if (['ROOM_CLOSED', 'INVALID_SESSION'].includes(reply.code)) return fail(reply.code)
        events.error(reply.code || 'ACTION')
      } else if (!validState(reply.state)) fail('PROTOCOL')
    }
    // Los movimientos se envían una sola vez, sin reintentos tras una desconexión.
    if (leave) socket.timeout(8000).emit('game:leave', ack)
    else socket.timeout(8000).emit('game:action', { roomId: current.roomId, revision, type, mode }, ack)
  }
  // Votar no consume el turno, no utiliza el bloqueo de acciones ni cambia la revisión.
  async function react(card, value) {
    if (closed || !joined || !socket.connected || current?.phase !== 'playing' ||
        !card.roundId || current.roundId !== card.roundId || current.mode !== card.mode ||
        current.cardNumber !== card.cardNumber) return false
    const connection = socket.id
    try {
      const reply = await socket.timeout(5000).emitWithAck('game:reaction', {
        ...card, roomId: current.roomId, value,
      })
      return !closed && connection === socket.id && reply?.ok === true
    } catch {
      return false
    }
  }
  return { send, close, react }
}
