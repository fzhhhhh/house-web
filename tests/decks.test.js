import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decks, newRound, tableCard } from '../src/decks.js'
import { validState } from '../src/tableSession.js'

test('no hay consignas repetidas entre modos', () => {
  const texts = decks.flatMap(d => d.cards.map(text => text.toLowerCase().replace(/[^\p{L}\d]/gu, '')))
  assert.equal(texts.length, new Set(texts).size)
})

for (const deck of decks) {
  const all = deck.cards.map((_, id) => id)
  const level = id => deck.stages.findIndex(stage => stage.includes(id))

  test(deck.id + ' conserva las cartas jugadas y aumenta la intensidad', () => {
    assert.deepEqual(deck.stages.flat().sort((a, b) => a - b), all)
    for (const seen of [[], [17, 3, 11], all.slice(0, 20)]) {
      const { order, index } = newRound(deck, seen)
      assert.equal(index, seen.length)
      assert.deepEqual(order.slice(0, index), seen)
      assert.deepEqual([...order].sort((a, b) => a - b), all)
      const levels = order.slice(index).map(level)
      assert.deepEqual(levels, [...levels].sort())
    }
  })

  test(deck.id + ' sincroniza las rondas de 20 y las extendidas', () => {
    for (let n = 0; n < 40; n++) {
      const room = { phase: 'playing', players: [], tableName: 'Mesa', roomId: String(n), mode: deck.id }
      const legacy = Array.from({ length: 20 }, (_, i) => {
        const state = { ...room, cardNumber: i + 1, cardIndex: (7 * i + n) % 20 }
        assert.ok(validState({ ...state, revision: i }))
        const id = tableCard(deck, state)
        assert.equal(id, tableCard(deck, { ...state, revision: 99 }))
        assert.equal(level(id), Math.floor(i / 5))
        return id
      })
      assert.equal(new Set(legacy).size, 20)
      newRound(deck).order.forEach((cardIndex, i) => {
        const state = { ...room, revision: i, cardIndex, cardNumber: i + 1, cardCount: all.length }
        assert.ok(validState(state))
        assert.equal(tableCard(deck, state), cardIndex)
      })
    }
  })
}
