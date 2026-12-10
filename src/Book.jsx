import { useEffect, useRef, useState } from 'react'
import openingLogo from './assets/house-con-llave.png'
import flyer from './assets/flyer-apertura.png'
import terrace from './assets/mesas-vereda.png'
import './book.css'

const passages = [
  'Teníamos ganas de algo distinto. Pub-Club.',
  'Apertura de HOUSE. Sábado 5 de diciembre, 23:30 hs. Pub · Club · +20.',
  'De salir sin tanto plan. Llegar. Pedir algo. Ver lo que pasa.',
  'Y tener ganas de quedarnos. Nos vemos en casa.',
  'Plano del sector de la vereda, con mesas redondas y cuadradas.',

]
const lastPage = passages.length - 1
const closedBack = lastPage + 1

function Page({ side }) {
  if (side === 'cover') return <div className="page-art leather" />
  if (side === 'back-cover' || side === 'back-lining') return <div className={'page-art ' + side} />
  if (side === 'lining') return <div className="page-art paper endpaper" />
  if (side === 'terrace') return (
    <div className="page-art paper verso terrace-page">
      <small className="folio">Pág. 4</small>
      <p className="plate-title">Mesas en la vereda</p>
      <div className="terrace-plan" />
    </div>
  )
  if (side === 'opening') return (
    <div className="page-art paper opening-page">
      <small className="folio">Pág. 1</small>
      <small className="opening-label">Apertura</small>
      <img src={openingLogo} alt="" draggable={false} />
      <p>Sábado 05<br /><i>de diciembre</i></p>
      <span>23:30 hs</span>
      <small>Pub · Club · +20</small>
    </div>
  )
  const first = side === 'first'
  return (
    <div className={'page-art paper ' + (first ? 'verso' : 'recto')}>
      <small className="folio">Pág. {first ? '2' : '3'}</small>
      <div className="passage">
        <p>{first ? <>De salir<br />sin tanto<br />plan.</> : <>Y tener ganas<br />de quedarnos.</>}</p>
        <hr />
        <small>{first ? <>Llegar.<br />Pedir algo.<br />Ver lo que pasa.</> : 'Nos vemos en casa'}</small>
      </div>
    </div>
  )
}

function Leaf({ progress, front, back, depth, board = false }) {
  const angle = Math.PI * progress
  const style = {
    transform: 'translateZ(' + depth * Math.cos(angle) + 'px) rotateY(' + -angle + 'rad)',
    '--turn-shadow': Math.sin(angle) * .36,
  }
  return (
    <div className={board ? 'leaf board' : 'leaf inner-sheet'} style={style}>
      <div className="fore-edge" />
      <div className="tail-edge" />
      {progress < 1 && <div className="leaf-face"><Page side={front} /></div>}
      {progress > 0 && <div className="leaf-face reverse"><Page side={back} /></div>}
    </div>
  )
}
export default function Book() {
  const [position, setPosition] = useState(0)
  const [page, setPage] = useState(0)
  const motion = useRef(0)
  const drag = useRef(null)
  useEffect(() => () => cancelAnimationFrame(motion.current), [])

  function settle(target, from = position) {
    cancelAnimationFrame(motion.current)
    target = Math.max(0, Math.min(closedBack, target))
    setPage(target)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || from === target) {
      setPosition(target)
      return
    }
    const start = performance.now()
    const duration = 350 + 500 * Math.abs(target - from)
    function tick(now) {
      const t = Math.min(1, (now - start) / duration)
      setPosition(t === 1 ? target : from + (target - from) * t * t * (3 - 2 * t))
      if (t < 1) motion.current = requestAnimationFrame(tick)
    }
    motion.current = requestAnimationFrame(tick)
  }

  function track(event) {
    const gesture = drag.current
    if (gesture?.id !== event.pointerId) return
    const dx = gesture.x - event.clientX
    if (!gesture.active && (Math.abs(dx) < 8 || Math.abs(dx) <= Math.abs(event.clientY - gesture.y))) return
    gesture.active = true
    const movement = Math.max(-1, Math.min(1, dx / gesture.width))
    gesture.value = Math.max(0, Math.min(closedBack, gesture.from + movement))
    setPosition(gesture.value)
  }

  function release(event, cancelled = false) {
    const gesture = drag.current
    if (gesture?.id !== event.pointerId) return
    drag.current = null
    if (!cancelled && gesture.tapCover && !gesture.active && Math.abs(event.clientY - gesture.y) < 8) {
      settle(1)
      return
    }
    const delta = gesture.value - gesture.from
    const step = Math.abs(delta) > .16 ? Math.sign(delta) : 0
    settle(cancelled ? page : Math.round(gesture.from) + step, gesture.value)
  }

  const cover = Math.min(1, position)
  const sheet = Math.min(1, Math.max(0, position - 1))
  const facingPage = Math.min(1, Math.max(0, position - 2))
  const finalSheet = Math.min(1, Math.max(0, position - 3))
  const backCover = Math.max(0, position - lastPage)
  const nextLabel = page === 0 ? 'Abrir libro' : page === lastPage ? 'Cerrar libro' : 'Página siguiente'
  return (
    <section className="book" aria-labelledby="book-title" onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        settle(page + (event.key === 'ArrowLeft' ? -1 : 1))
      }
    }}>
      <h1 id="book-title" className="book-sr">El libro de HOUSE</h1>
      <div className="book-reader" onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return
        cancelAnimationFrame(motion.current)
        const volume = event.currentTarget.querySelector('.volume')
        const bounds = volume.getBoundingClientRect()
        const tapCover = position === 0 && event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom
        const width = volume.offsetWidth
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, tapCover, width, from: position, value: position }
        event.currentTarget.setPointerCapture(event.pointerId)
      }} onPointerMove={track} onPointerUp={release} onPointerCancel={event => release(event, true)}>
        <div className="volume" aria-hidden="true" style={{
          '--glow': Math.sin(Math.PI * cover),
          '--shadow-left': (-100 * cover) + '%',
          '--shadow-right': (100 * backCover) + '%',
          '--pitch': (7 + 16 * (1 - cover + backCover)) + 'deg',
          '--desktop-pan': (-50 + 50 * cover + 50 * backCover) + '%',
          '--mobile-pan': (-50 + 100 * (sheet - facingPage + finalSheet)) + '%',
        }}>
          <Leaf progress={backCover} front="back-lining" back="back-cover" depth={-17.5} board />
          <Leaf progress={finalSheet} front="second" back="terrace" depth={-7.5} />
          <Leaf progress={sheet} front="opening" back="first" depth={7.5} />
          <Leaf progress={cover} front="cover" back="lining" depth={17.5} board />
        </div>
      </div>
      <div className="book-controls">
        <button type="button" aria-label="Página anterior" disabled={page === 0} onClick={() => settle(page - 1)}>←</button>
        <span aria-live="polite">{page === closedBack ? 'Contratapa' : page === 0 ? 'Tapa' : `Página ${page} de ${lastPage}`}<span className="book-sr">{passages[page] && '. ' + passages[page]}</span></span>
        <button type="button" className={page === 0 || page === lastPage ? 'open-book' : undefined} aria-label={nextLabel} disabled={page === closedBack} onClick={() => settle(page + 1)}>{page === 0 || page === lastPage ? nextLabel : '→'}</button>
      </div>
      {page === 4 && <a className="terrace-link" href={terrace}>Ver plano de la vereda en grande</a>}
      {page === 1 && <a className="terrace-link" href={flyer}>Ver flyer original</a>}
    </section>
  )
}





