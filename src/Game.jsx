import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { decks, shuffle } from './decks.js'
import keyImage from './assets/llave-dorada-maximo-detalle.svg'
import './game.css'

const storageKey = 'house:rompe-el-hielo:v1'
const TableGame = lazy(() => import('./TableGame.jsx'))

function loadRounds() {
  const rounds = {}
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey)) || {}
    for (const { id, cards } of decks) {
      const { order, index } = saved[id] || {}
      if (Array.isArray(order) && order.length === cards.length &&
          new Set(order).size === cards.length &&
          order.every(n => Number.isInteger(n) && n >= 0 && n < cards.length) &&
          Number.isInteger(index) && index >= 0 && index <= cards.length) {
        rounds[id] = { order, index }
      }
    }
  } catch {
    // Se puede jugar en memoria si el navegador bloquea el almacenamiento.
  }
  return rounds
}

export function MenuLink({ menu, label = 'Ver carta' }) {
  const [showMessage, setShowMessage] = useState(false)
  if (menu.href) return <a className="menu-link" href={menu.href}>{label}</a>
  return (
    <>
      <button className="menu-link" aria-expanded={showMessage}
        onClick={() => setShowMessage(!showMessage)}>{label}</button>
      {showMessage && <p className="menu-message" role="status">
        {menu.message || 'La carta todavía no está disponible. Pedila en la barra.'}
      </p>}
    </>
  )
}

export function Welcome({ menu }) {
  return (
    <main className="game welcome">
      <img className="game-key" src={keyImage} alt="" />
      <h1>HOUSE</h1>
      <p className="game-kicker">Pub · Club</p>
      <div className="choices">
        <MenuLink menu={menu} label="Carta" />
        <a className="game-primary" href="#jugar">Jugar <small>Rompé el hielo</small></a>
      </div>
      <a className="game-back" href="#libro">Ver el libro</a>
    </main>
  )
}

export function CardStack({ deck, round, onAdvance, shared = false, disabled = false }) {
  const gesture = useRef(null)
  const card = useRef(null)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (!disabled || !card.current) return
    gesture.current = null
    card.current.classList.remove('dragging')
    card.current.style.transform = ''
  }, [disabled])

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0 || leaving || disabled) return
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function drag(event) {
    const origin = gesture.current
    if (origin?.id !== event.pointerId) return
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    if (!origin.active && (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(dy))) return
    origin.active = true
    const top = card.current
    top.classList.add('dragging')
    top.style.transform = `translate3d(${dx}px, ${-Math.abs(dx) * .08}px, 0) rotate(${dx * .06}deg)`
  }

  async function draw(direction) {
    if (leaving || disabled) return
    const top = card.current
    gesture.current = null
    if (shared) {
      top.classList.remove('dragging')
      top.style.transform = ''
      onAdvance(direction < 0 ? 'pass' : 'next')
      return
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onAdvance()
      return
    }
    setLeaving(true)
    const distance = direction * (window.innerWidth + top.offsetWidth) / 2
    await top.animate([
      { transform: getComputedStyle(top).transform },
      { transform: `translate3d(${distance}px, -40px, 0) rotate(${direction * 19}deg)`, opacity: 0 },
    ], { duration: 230, easing: 'ease-out', fill: 'forwards' }).finished
    const next = top.nextElementSibling
    if (next) {
      await next.querySelector('.card-faces').animate([
        { transform: `rotateY(${direction * 180}deg)` },
        { transform: `translateZ(32px) rotateY(${direction * 90}deg)` },
        { transform: 'rotateY(0deg)' },
      ], { duration: 360, easing: 'ease-in-out', fill: 'forwards' }).finished
    }
    if (top.isConnected) {
      setLeaving(false)
      onAdvance()
    }
  }

  function release(event) {
    const origin = gesture.current
    if (origin?.id !== event.pointerId) return
    gesture.current = null
    const dx = event.clientX - origin.x
    if (event.type === 'pointerup' && origin.active && Math.abs(dx) >= card.current.offsetWidth * .22) {
      draw(Math.sign(dx))
    } else {
      card.current.classList.remove('dragging')
      card.current.style.transform = ''
    }
  }

  return (
    <>
      <div className={shared ? 'card-stack shared-stack' : 'card-stack'} aria-live="polite" aria-atomic="true"
        onPointerDown={startDrag} onPointerMove={drag} onPointerUp={release}
        onPointerCancel={release} onLostPointerCapture={release}>
        {round.order.slice(round.index, round.index + 2).map((id, offset) => (
          <article key={id} ref={offset === 0 ? card : null}
            className="ice-card" aria-hidden={offset !== 0}>
            <div className="card-faces">
              {id !== null && <div className="card-front">
                <span className="game-kicker">{deck.name}</span>
                <img src={keyImage} alt="" draggable={false} />
                <p>{deck.cards[id]}</p>
                <small>{round.cardNumber ?? round.index + offset + 1} / {deck.cards.length}</small>
              </div>}
              <div className="card-back" aria-hidden="true">
                <img src={keyImage} alt="" draggable={false} />
                <span>HOUSE</span>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!disabled && <div className="game-actions">
        <button disabled={leaving} onClick={() => draw(-1)}>Pasar</button>
        <button disabled={leaving} className="game-primary" onClick={() => draw(1)}>Otra carta</button>
      </div>}
    </>
  )
}

export default function Game({ menu, route }) {
  if (menu.tableToken && route === '#jugar') {
    return <Suspense fallback={<main className="game">Abriendo la mesa…</main>}>
      <TableGame menu={menu} />
    </Suspense>
  }
  return <LocalGame menu={menu} route={route} />
}

function LocalGame({ menu, route }) {
  const [rounds, setRounds] = useState(loadRounds)
  const [saved, setSaved] = useState(true)
  const deck = decks.find(item => route === '#jugar/' + item.id)
  const round = deck && rounds[deck.id]

  useEffect(() => {
    if (deck && !round) {
      const fresh = shuffle(deck.cards.length)
      setRounds(current => ({ ...current, [deck.id]: fresh }))
    }
  }, [deck, round])

  useEffect(() => {
    if (!Object.keys(rounds).length) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(rounds))
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }, [rounds])

  function advance() {
    setRounds(current => ({
      ...current,
      [deck.id]: { ...round, index: round.index + 1 },
    }))
  }

  function replay() {
    const fresh = shuffle(deck.cards.length, round.order.at(-1))
    setRounds(current => ({ ...current, [deck.id]: fresh }))
  }

  return (
    <main className="game">
      <header className="game-header">
        <a className="game-back" href={deck ? '#jugar/local' : menu.tableToken ? '#jugar' : menu.scanned ? '#inicio' : '#libro'}>
          ← {deck ? 'Modos' : 'Volver'}
        </a>
        <MenuLink menu={menu} />
      </header>
      <section className="game-stage">
        <p className="game-kicker">HOUSE</p>
        <h1>Rompé el hielo</h1>
        {!deck && <div className="choices">
          {decks.map(({ id, name, hint, cards }) => {
            const progress = rounds[id]
            const finished = progress?.index === cards.length
            return (
              <a key={id} href={'#jugar/' + id}>
                <span>{name}</span>
                <small>{finished ? 'Mazo terminado' : progress
                  ? `Retomar · Carta ${progress.index + 1} de ${cards.length}` : hint}</small>
              </a>
            )
          })}
        </div>}
        {round && (round.index === deck.cards.length ? (
          <div className="round-end">
            <p>Terminaron el mazo de {deck.name}.</p>
            <button className="game-primary" onClick={replay}>Volver a mezclar</button>
            <a className="game-back" href="#jugar/local">Elegir otro modo</a>
          </div>
        ) : (
          <CardStack key={deck.id} deck={deck} round={round} onAdvance={advance} />
        ))}
        <p className="game-note">Cualquiera puede pasar, sin penalización.</p>
        {!saved && <p role="status">Este navegador solo guarda la ronda mientras la pestaña siga abierta.</p>}
      </section>
    </main>
  )
}
