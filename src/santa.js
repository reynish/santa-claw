// Offsets follow the order of the three recordings in santa.mp3.
export const slotSeconds = 3.6
const win = { text: 'Ho ho ho, Merry Christmas!', offset: 0 }
const misses = [
  { text: 'You must have been naughty this year.', offset: slotSeconds },
  { text: "Looks like it's coal for you.", offset: 2 * slotSeconds },
]

export function santaReactions() {
  let nextMiss = 0
  return (event) => {
    if (event === 'win') return win
    const clip = misses[nextMiss]
    nextMiss = (nextMiss + 1) % misses.length
    return clip
  }
}
