// Splits a text into the tokens a language model reads.
// The vocabulary weighs about 1 MB compressed, so this file is meant for build time:
// the pages ship the resulting list, not the tokenizer.
import { decode, encode } from 'gpt-tokenizer/encoding/o200k_base'

/** The byte-pair encoding used here: the one of GPT-4o and later OpenAI models. */
export const ENCODING = 'o200k_base'

/** A piece of text and the token ID(s) that stand for it. */
export type Token = [text: string, ids: number[]]

const REPLACEMENT = '�'

/**
 * Cuts `text` into tokens, in order. Joining the pieces gives the text back.
 * A piece has one ID, except when a character outside ASCII is spread over several
 * tokens: none of them is readable alone, so they stay together.
 */
export function tokenize(text: string): Token[] {
  const tokens: Token[] = []
  let ids: number[] = []
  for (const id of encode(text)) {
    ids.push(id)
    const piece = decode(ids)
    if (piece === '' || piece.includes(REPLACEMENT)) continue
    tokens.push([piece, ids])
    ids = []
  }
  if (ids.length > 0) tokens.push([decode(ids), ids])
  return tokens
}
