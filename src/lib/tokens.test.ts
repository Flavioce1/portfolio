import { describe, expect, it } from 'vitest'
import { tokenize } from './tokens'

const join = (text: string) =>
  tokenize(text)
    .map(([piece]) => piece)
    .join('')

describe('tokenize', () => {
  it('gives the text back when the pieces are joined', () => {
    for (const text of [
      'Flavien Hue',
      'From lenses to LLMs',
      'Aesthetic Unicode Dataset',
      'café 👓 naïve',
    ]) {
      expect(join(text)).toBe(text)
    }
  })

  it('returns the o200k_base IDs', () => {
    // Pins the encoding: these IDs are specific to o200k_base.
    expect(tokenize('Flavien Hue')).toEqual([
      ['Fl', [4245]],
      ['av', [407]],
      ['ien', [847]],
      [' Hue', [115736]],
    ])
  })

  it('attaches a space to the word that follows it', () => {
    const pieces = tokenize('Heart Disease Prediction').map(([piece]) => piece)
    expect(pieces).toEqual(['Heart', ' Disease', ' Prediction'])
  })

  it('keeps a character split over several tokens in one piece', () => {
    const tokens = tokenize('👓')
    expect(tokens).toHaveLength(1)
    expect(tokens[0][0]).toBe('👓')
    expect(tokens[0][1].length).toBeGreaterThan(1)
  })

  it('never returns an unreadable piece', () => {
    for (const [piece] of tokenize('Zürich · 東京 · 👓')) {
      expect(piece).not.toBe('')
      expect(piece).not.toContain('�')
    }
  })

  it('returns nothing for an empty text', () => {
    expect(tokenize('')).toEqual([])
  })
})
