import { useEffect, useRef, useState } from 'react'
import { CardStack, MenuLink } from './Game.jsx'
import { connectTable } from './tableSession.js'
import { decks, tableCard } from './decks.js'
import { cardData } from './feedback.js'
import keyImage from './assets/llave-dorada-maximo-detalle.svg'

const origin = import.meta.env.VITE_HOUSE_GAME_ORIGIN
const messages = {
  INVALID_TABLE: 'Este QR no corresponde a una mesa activa. Escaneá el de tu mesa.',
  INVALID_SESSION: 'Tu sesión venció. Volvé a entrar con tu nombre.',
  INVALID_NAME: 'Probá con otro nombre.',
  ROOM_FULL: 'La mesa está completa.',
  ROOM_CLOSED: 'La partida de esta mesa se cerró.',
  RATE_LIMIT: 'Esperá unos segundos antes de volver a intentar.',
  STALE: 'La partida cambió. Revisá de quién es el turno.',
  NOT_HOST: 'Solo quien organiza puede empezar la ronda.',
  NOT_TURN: 'Esperá tu turno para mover la carta.',
  NEED_PLAYERS: 'Falta alguien más para jugar.',
  CONNECTION: 'No pudimos conectar con la mesa. Volvé a intentar.',
  CONFIG: 'El multijugador todavía no está configurado.',
  PROTOCOL: 'La sala no está disponible en esta versión.',
}

function readSession(key) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    if (typeof saved?.name === 'string' && typeof saved.resumeToken === 'string') return saved
  } catch { /* El acceso sin almacenamiento dura mientras esté abierta la sala. */ }
  return null
}

export default function TableGame({ menu }) {
  const storage = 'house:room:v1:' + menu.tableToken
  const [entry, setEntry] = useState(() => origin ? readSession(storage) : null)
  const [name, setName] = useState(entry?.name || '')
  const [room, setRoom] = useState(null)
  const [me, setMe] = useState(null)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState(false)
  const [pending, setPending] = useState(false)
  const [reaction, setReaction] = useState(null)
  const lastCard = useRef(null)
  const connection = useRef(null)
  const resume = useRef(entry?.resumeToken)

  useEffect(() => {
    if (!entry) return
    function failed(code) {
      if (['INVALID_SESSION', 'ROOM_CLOSED', 'LEFT', 'INVALID_TABLE'].includes(code)) {
        resume.current = undefined
        try { sessionStorage.removeItem(storage) } catch { /* Sin almacenamiento. */ }
      }
      setRoom(null)
      setEntry(null)
      setOffline(false)
      setPending(false)
      setError(code === 'LEFT' ? '' : code)
      if (code === 'LEFT') window.location.hash = 'inicio'
    }
    try {
      const url = new URL(origin)
      if (url.protocol !== 'https:' && !(import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(url.hostname))) {
        return failed('CONFIG')
      }
      connection.current = connectTable(url.origin, { ...entry, tableToken: menu.tableToken }, {
        joined(id, resumeToken, myReaction) {
          lastCard.current = null
          setReaction(myReaction)
          resume.current = resumeToken
          setMe(id)
          setOffline(false)
          setError('')
          try { sessionStorage.setItem(storage, JSON.stringify({ name: entry.name, resumeToken })) }
          catch { /* El socket conserva su identidad mientras siga en esta página. */ }
        },
        failed,
        offline: () => setOffline(true),
        pending: setPending,
        state: next => {
          const key = [next.roomId, next.roundId, next.phase, next.cardNumber].join(':')
          if (lastCard.current && lastCard.current !== key) setReaction(null)
          lastCard.current = key
          setRoom(next)
          setError('')
        },
        error: setError,
      })
    } catch { failed('CONFIG') }
    return () => connection.current?.close()
  }, [entry, menu.tableToken, storage])

  const online = room?.players.filter(p => p.online) || []
  const active = room?.players.find(p => p.id === room.turnId)
  const host = room?.players.find(p => p.id === room.hostId)
  const mine = room?.turnId === me
  const ready = online.length >= 2 && !pending && !offline
  const deck = decks.find(d => d.id === room?.mode)
  const cardCount = room?.cardCount ?? 20
  const currentId = room?.phase === 'playing' ? tableCard(deck, room) : null
  async function react(value) {
    const key = lastCard.current
    const ok = await connection.current.react(cardData(deck.id, currentId, room.cardNumber, room.roundId), value)
    if (ok && lastCard.current === key) setReaction(value)
    return ok
  }
  function send(type, mode) {
    setError('')
    connection.current?.send(type, mode, room.revision)
  }

  return (
    <main className="game table-game">
      <header className="game-header">
        {room && !offline
          ? <button className="game-back" disabled={pending} onClick={() => send('leave')}>← Salir de la mesa</button>
          : <a className="game-back" href="#inicio">← Volver</a>}
        <MenuLink menu={menu} />
      </header>
      <section className="game-stage">
        {!room && <img className="game-key" src={keyImage} alt="" />}
        <p className="game-kicker">HOUSE · {room?.tableName || 'En grupo'}</p>
        <h1>Rompé el hielo</h1>
        {error && <p role="alert" className="game-note">{messages[error] || 'No se pudo completar la acción.'}</p>}
        {!entry && <>
          {origin ? <form className="choices" onSubmit={event => {
            event.preventDefault()
            if (!name.trim()) return
            setError('')
            setEntry({ name: name.trim(), resumeToken: resume.current })
          }}>
            <label htmlFor="nickname">¿Cómo te dicen?</label>
            <input id="nickname" autoComplete="nickname" maxLength={24} required
              value={name} readOnly={!!resume.current} onChange={event => setName(event.target.value)} />
            <button className="game-primary" disabled={!name.trim()}>{resume.current ? 'Reconectar' : 'Entrar a la mesa'}</button>
            <small>Para sumarse, cada persona escanea el mismo QR.</small>
          </form> : <p className="game-note">El multijugador todavía no está disponible.</p>}
          <div className="choices solo-choice">
            <a href="#jugar/local">Jugar con un solo celular</a>
          </div>
        </>}
        {entry && !room && <p className="game-note" role="status">Entrando a la mesa…</p>}
        {room && <>
          {offline && <p role="status" className="game-note">Reconectando con la mesa…</p>}
          {room.phase === 'playing' ? <>
            <p className="turn-name" aria-live="polite">{online.length < 2 ? 'Esperando a otra persona…'
              : mine ? 'Es tu turno' : 'Turno de ' + (active?.name || '…')}</p>
            <CardStack key={room.cardNumber} shared disabled={!mine || !ready} deck={deck}
              feedback={{ selected: reaction, onReact: react, disabled: offline || pending }}
              round={{ order: [currentId, ...(room.cardNumber < cardCount ? [null] : [])],
                index: 0, cardNumber: room.cardNumber, cardCount }}
              onAdvance={type => send(type)} />
            <p className="game-note">{online.length} en línea · Podés pasar sin penalización.</p>
          </> : <>
            <p className="turn-name" role="status">{room.phase === 'finished' ? '¡Terminaron el mazo!' : 'En la mesa'}</p>
            <ul className="players">
              {room.players.map(p => <li key={p.id}>{p.name}{p.id === me && ' (vos)'}{p.id === room.hostId && ' · organiza'}{!p.online && ' · sin conexión'}</li>)}
            </ul>
            <p className="game-note">{online.length < 2 ? 'Falta una persona. Invitá a alguien a escanear el mismo QR.'
              : room.hostId === me ? 'Elegí un modo para empezar.' : (host?.name || 'El anfitrión') + ' elige el modo.'}</p>
            {room.hostId === me && <div className="choices">
              {decks.map(d => <button className="game-primary" key={d.id} disabled={!ready} onClick={() => send('start', d.id)}>
                {d.name}<small>{d.hint}</small>
              </button>)}
            </div>}
          </>}
        </>}
      </section>
    </main>
  )
}
