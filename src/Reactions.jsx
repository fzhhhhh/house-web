import { useRef, useState } from 'react'

export default function Reactions({ selected, disabled, onReact }) {
  const sending = useRef(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function vote(value) {
    if (sending.current || disabled) return
    sending.current = true
    setPending(true)
    setFailed(false)
    try {
      const saved = await onReact(selected === value ? null : value)
      setFailed(!saved)
    } catch {
      setFailed(true)
    } finally {
      sending.current = false
      setPending(false)
    }
  }

  return (
    <div className="feedback">
      <div role="group" aria-label="¿Qué te pareció esta carta?" aria-busy={pending}>
        {['like', 'dislike'].map(value => (
          <button key={value} type="button" disabled={pending || disabled}
            aria-pressed={selected === value} onClick={() => vote(value)}>
            <span aria-hidden="true">{value === 'like' ? '🔥' : '👎'}</span>
            {value === 'like' ? 'Me gustó' : 'No me gustó'}
          </button>
        ))}
      </div>
      {failed && <p role="status">No se guardó tu reacción. Podés seguir jugando.</p>}
    </div>
  )
}
