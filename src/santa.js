// Each reaction occupies one 3.6-second slot in santa.mp3.
export const slotSeconds = 3.6
const lines = {
  win: [
    'Ho ho ho! Merry Christmas!',
    'Straight into the sleigh!',
    'What a catch! Ho ho ho!',
    'The elves will be impressed!',
  ],
  bonus: ['By my beard! Five points!', 'Five points! Ho ho ho!'],
  fail: [
    'Oh, that slippery ribbon!',
    'Missed it by a whisker!',
    'Oh dear! Try again!',
    'Even the elves miss sometimes!',
    "Looks like it's coal for you!",
    'Ho ho! Give it another go!',
  ],
}

export function santaReactions() {
  let slot = 0
  const groups = {}
  for (const [name, captions] of Object.entries(lines)) {
    const clips = captions.map(text => ({ text, offset: slot++ * slotSeconds }))
    let remaining = []
    let last
    groups[name] = () => {
      if (!remaining.length) remaining = [...clips]
      let index = Math.floor(Math.random() * remaining.length)
      // Avoid repeating the previous draw when starting a new cycle.
      if (remaining[index] === last) index = (index + 1) % remaining.length
      last = remaining.splice(index, 1)[0]
      return last
    }
  }
  return (event, points) => groups[event === 'win' && points === 5 ? 'bonus' : event]()
}
