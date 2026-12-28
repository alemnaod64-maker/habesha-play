/** Card codes: 0 to 51. The suit is code / 13 and the rank is code % 13 (0 is the ace, 12 the king). */
export const SUITS = ['♠\uFE0E', '♥\uFE0E', '♦\uFE0E', '♣\uFE0E'] as const;
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as const;
export const suit = (c: number) => Math.floor(c / 13);
export const name = (c: number) => `${RANKS[c % 13]}${SUITS[suit(c)]}`;
export const red = (c: number) => suit(c) === 1 || suit(c) === 2;
