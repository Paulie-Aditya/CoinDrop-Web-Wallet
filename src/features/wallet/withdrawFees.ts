/** Whether a withdrawal's fees come out of what was asked for, rather than on top of it: the
 *  backend does that when it's the whole balance. `asked` is the amount the quote was for. */
export function feesTakenOut(quote: { amount: string; sendAmount: string }, asked: string | undefined): boolean {
  return quote.amount === asked && quote.sendAmount !== quote.amount;
}
