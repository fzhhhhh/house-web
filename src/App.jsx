import { useEffect, useRef, useState } from 'react'
import frames from './assets/llave-giro.webp'
import Book from './Book.jsx'
import { resolveMenuEntry } from './menuEntry.js'
import './landing.css'

const menu = resolveMenuEntry(new URL(window.location.href),
  import.meta.env.VITE_NEVUPAY_ORIGIN, import.meta.env.VITE_HOUSE_PICKUP_TOKEN)

function DirectMenu() {
  useEffect(() => {
    if (menu.href) window.location.replace(menu.href)
  }, [])
  return (
    <main className="menu-entry">
      <h1>HOUSE</h1>
      <p role="status">{menu.href ? 'Abriendo la carta…' : menu.message}</p>
      <a href={menu.href || menu.landingHref || '/'}>{menu.href ? 'Abrir carta' : 'Ver el libro'}</a>
    </main>
  )
}

function Landing() {
  const canvasRef = useRef(null)
  const [intro, setIntro] = useState(!menu.scanned)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) {
      setIntro(false)
      return
    }

    const atlas = new Image()
    atlas.fetchPriority = 'high'
    let animation
    let start
    function draw(now) {
      start ??= now
      const elapsed = now - start
      if (elapsed >= 2000) {
        setIntro(false)
        return
      }
      const frame = Math.floor(elapsed * 90 / 2000)
      context.clearRect(0, 0, 180, 396)
      context.drawImage(atlas, (frame % 10) * 180, Math.floor(frame / 10) * 396,
        180, 396, 0, 0, 180, 396)
      animation = requestAnimationFrame(draw)
    }
    atlas.onload = () => { animation = requestAnimationFrame(draw) }
    atlas.onerror = () => setIntro(false)
    atlas.src = frames
    return () => {
      cancelAnimationFrame(animation)
      atlas.onload = null
      atlas.onerror = null
    }
  }, [])

  return (
    <>
      {intro && (
        <div className="key-intro">
          <canvas ref={canvasRef} width="180" height="396" aria-label="Llave dorada de HOUSE girando" role="img" />
          <button className="skip-intro" onClick={() => setIntro(false)}>Saltar intro</button>
        </div>
      )}
      <main className="invitation" inert={intro}>
        <header className="masthead">
          <span>House</span>
          <span className="masthead-rule" aria-hidden="true" />
          <span>Pub · Club</span>
          {menu.href && <a className="menu-link" href={menu.href}>{menu.scanned ? 'Ver carta' : 'Carta de barra'}</a>}
        </header>
        {menu.message && <p className="menu-message" role="status">{menu.message}</p>}
        <Book />
        <footer><span aria-hidden="true">✦</span> Nos vemos en casa <span aria-hidden="true">✦</span></footer>
      </main>
    </>
  )
}

export default function App() {
  return menu.direct ? <DirectMenu /> : <Landing />
}
