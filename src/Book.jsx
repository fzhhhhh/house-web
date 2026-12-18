import { memo, useEffect, useRef, useState } from 'react'
import openingLogo from './assets/house-con-llave.png'
import keyImage from './assets/llave-dorada-maximo-detalle.svg'
import './book.css'

const openingDay = 'Sábado 19'
const passages = [
  'Teníamos ganas de algo distinto. Pub-Club.',
  `Apertura de HOUSE. ${openingDay} de diciembre, 23:30 hs. Pub · Club · +20.`,
  'Capítulo 01. De salir sin tanto plan. Llegar. Pedir algo. Ver lo que pasa.',
  'Y tener ganas de quedarnos. Nos vemos en casa.',
  'Plano del sector de la vereda, con mesas redondas y cuadradas.',
  'Capítulo 02. El plan era otro. Dos tragos sobre la mesa.',
  'Un lugar para encontrarnos. Un brindis entre amigos.',
  'Y terminamos bailando. Manos en alto bajo las luces rojas de HOUSE.',
  'Rompé el hielo. Preguntas y desafíos para jugar en la mesa.',
]
const sheets = [
  ['opening', 'first'],
  ['second', 'terrace'],
  ['plan', 'toast'],
  ['dance', 'key'],
]
// La última página está montada en la cara interna de la contratapa.
const lastPage = sheets.length * 2
const closedBack = lastPage + 1
// En móvil el reverso conserva la página que se acaba de leer a la izquierda.
const mobileSheets = sheets.flat().slice(0, -1).map(side => [side, side])
const mobileQuery = '(max-width: 650px)'

const Page = memo(function Page({ side, interactive = false }) {
  if (side === 'cover') return (
    <div className="page-art leather">
      <div className="cover-stamp">
        <img src={keyImage} alt="" draggable={false} />
        <p>Teníamos ganas<br />de algo distinto.</p>
        <small>Pub-Club</small>
      </div>
    </div>
  )
  if (side === 'back-cover') return <div className="page-art back-cover" />
  if (side === 'key') return <div className="page-art paper verso key-page"><img src={keyImage} alt="" /></div>
  if (side === 'back-lining') return <div className="page-art back-lining"><Page side="invite" interactive={interactive} /></div>
  if (side === 'invite') return (
    <div className="page-art paper book-invite">
      <small className="folio">Pág. 8</small>
      <div className="book-deck" aria-hidden="true">
        <span /><span /><span><img src={keyImage} alt="" draggable={false} /></span>
      </div>
      <h2>Rompé el hielo</h2>
      <p>Preguntas y desafíos para<br /> jugar en la mesa.</p>
      {interactive
        ? <a href="#jugar" draggable={false}>Jugar ahora</a>
        : <span>Jugar ahora</span>}
    </div>
  )
  if (side === 'lining') return <div className="page-art paper endpaper" />
  if (side === 'plan') return (
    <div className="page-art paper story plan">
      <small className="folio">Pág. 5</small>
      <span className="chapter">Capítulo 02</span>
      <p>El plan<br />era <b>otro</b></p>
      <div className="snapshot"><div /></div>
      <span className="seal">H</span>
    </div>
  )
  if (side === 'toast') return (
    <div className="page-art paper verso story toast">
      <small className="folio">Pág. 6</small>
      <div className="snapshot"><div /></div>
      <p>Un lugar para<br />encontrarnos</p>
    </div>
  )
  if (side === 'dance') return (
    <div className="page-art paper story dance">
      <small className="folio">Pág. 7</small>
      <p>Y terminamos<br /><b>bailando.</b></p>
      <div className="snapshot"><div /></div>
    </div>
  )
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
      <p>{openingDay}<br /><i>de diciembre</i></p>
      <span>23:30 hs</span>
      <small>Pub · Club · +20</small>
    </div>
  )
  const first = side === 'first'
  return (
    <div className={'page-art paper ' + (first ? 'verso' : 'recto')}>
      <small className="folio">Pág. {first ? '2' : '3'}</small>
      {first && <span className="chapter">Capítulo 01</span>}
      <div className="passage">
        <p>{first ? <>De salir<br />sin tanto<br />plan.</> : <>Y tener ganas<br />de quedarnos.</>}</p>
        <hr />
        <small>{first ? <>Llegar.<br />Pedir algo.<br />Ver lo que pasa.</> : 'Nos vemos en casa'}</small>
      </div>
    </div>
  )
})

// Solo se curva la hoja en movimiento. Cada franja empieza donde termina
// la anterior para conservar el largo del papel durante el giro.
const stripCount = 14
const stripWidth = 96.2 / stripCount

function TurningPage({ angle, front, back, depth, progress }) {
  const lift = Math.sin(Math.PI * progress)
  const bend = .55 * lift
  let x = 0
  let z = 0
  const strips = []
  for (let i = 0; i < stripCount; i++) {
    const tilt = bend * (1 - (2 * i + 1) / stripCount)
    const style = {
      transform: `translate3d(${x}cqw, 0, ${z}cqw) rotateY(${-tilt}rad)`,
      '--strip-start': -i * stripWidth + 'cqw',
      '--strip-end': (i + 1 - stripCount) * stripWidth + 'cqw',
      '--turn-shadow': lift * (.19 + .19 * Math.sin(tilt * 2)),
    }
    strips.push(
      <div key={i} className="paper-strip" style={style}>
        <div className="strip-window"><div className="leaf-face"><Page side={front} /></div></div>
        <div className="strip-window flipped"><div className="leaf-face reverse"><Page side={back} /></div></div>
      </div>
    )
    x += stripWidth * Math.cos(tilt)
    z += stripWidth * Math.sin(tilt)
  }
  return (
    <div className="leaf inner-sheet turning" aria-hidden="true" style={{
      transform: `translateZ(${depth}px) rotateY(${-angle}rad)`,
      '--strip-width': stripWidth + 'cqw',
    }}>
      {strips}
    </div>
  )
}

function Leaf({ progress, front, back, depth, board = false, index = 0, count = 1, interactive = false }) {
  const angle = Math.PI * progress
  const z = depth * Math.cos(angle)
  if (!board && progress > 0 && progress < 1) {
    const half = 15 / count
    return <TurningPage angle={angle} progress={progress} front={front} back={back} depth={z + half} />
  }
  const style = {
    transform: 'translateZ(' + z + 'px) rotateY(' + -angle + 'rad)',
    '--turn-shadow': Math.sin(angle) * .36,
    '--edge-offset': (100 * index / Math.max(1, count - 1)) + '%',
  }
  return (
    <div className={board ? 'leaf board' : 'leaf inner-sheet'} style={style} aria-hidden={!interactive}>
      <div className="fore-edge" />
      <div className="tail-edge" />
      {progress < 1 && <div className="leaf-face"><Page side={front} interactive={interactive} /></div>}
      {progress > 0 && <div className="leaf-face reverse"><Page side={back} /></div>}
    </div>
  )
}

export default function Book() {
  const [single, setSingle] = useState(() => matchMedia(mobileQuery).matches)
  useEffect(() => {
    const query = matchMedia(mobileQuery)
    const resize = () => setSingle(query.matches)
    query.addEventListener('change', resize)
    return () => query.removeEventListener('change', resize)
  }, [])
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
  const layout = single ? mobileSheets : sheets
  const count = layout.length
  const backCover = Math.max(0, position - lastPage)
  const openPan = single ? -40 : 0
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
        if (!event.isPrimary || event.button !== 0 || event.target.closest('a')) return
        cancelAnimationFrame(motion.current)
        const volume = event.currentTarget.querySelector('.volume')
        const bounds = volume.getBoundingClientRect()
        const tapCover = position === 0 && event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom
        const width = volume.offsetWidth
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, tapCover, width, from: position, value: position }
        event.currentTarget.setPointerCapture(event.pointerId)
      }} onPointerMove={track} onPointerUp={release} onPointerCancel={event => release(event, true)}>
        <div className="volume" style={{
          '--glow': Math.sin(Math.PI * cover),
          '--front-edge': Math.max(0, 1 - 14 * cover),
          '--back-edge': Math.max(0, 1 - 14 * (1 - backCover)),
          '--shadow-left': (-100 * cover) + '%',
          '--shadow-right': (100 * backCover) + '%',
          '--pitch': (single ? 3 + 20 * (1 - cover) ** 3 : 7 + 16 * (1 - cover + backCover)) + 'deg',
          '--pan': (-50 + (50 + openPan) * cover + (50 - openPan) * backCover) + '%',
          '--sheet-thickness': 30 / count + 'px',
          '--edge-height': count * 100 + '%',
        }}>
          <Leaf progress={backCover} front="back-lining" back="back-cover" depth={-17.5} board interactive={position === lastPage} />
          {layout.map(([front, back], index) => (
            <Leaf key={front} front={front} back={back} index={index} count={count}
              progress={Math.min(1, Math.max(0, position - (index * (single ? 1 : 2) + 1)))}
              depth={(count / 2 - index - .5) * 30 / count} />
          ))}
          <Leaf progress={cover} front="cover" back="lining" depth={17.5} board />
        </div>
      </div>
      <div className="book-controls">
        <button type="button" aria-label="Página anterior" disabled={page === 0} onClick={() => settle(page - 1)}>←</button>
        <span aria-live="polite">{page === closedBack ? 'Contratapa' : page === 0 ? 'Tapa' : `Página ${page} de ${lastPage}`}<span className="book-sr">{passages[page] && '. ' + passages[page]}</span></span>
        <button type="button" className={page === 0 || page === lastPage ? 'open-book' : undefined} aria-label={nextLabel} disabled={page === closedBack} onClick={() => settle(page + 1)}>{page === 0 || page === lastPage ? nextLabel : '→'}</button>
      </div>
    </section>
  )
}





