export const DURATION = 60
const prefix = 'santa-claw:round:'

export function niceListRank(score) {
  if (score >= 12) return 'Santa’s Nice List VIP'
  if (score >= 8) return 'Head Elf Toymaker'
  if (score >= 4) return 'Workshop Apprentice'
  if (score >= 1) return 'Stocking Stuffer'
  return 'Lump of Coal Club'
}

// Separate entries prevent a new game (or another tab) overwriting old scores.
export class Scorebook {
  constructor(getStorage = () => window.localStorage) {
    this.entries = new Map()
    try {
      this.storage = getStorage()
      for (let i = 0; i < this.storage.length; i++) {
        const key = this.storage.key(i)
        if (!key?.startsWith(prefix)) continue
        try {
          const entry = JSON.parse(this.storage.getItem(key))
          if ([entry.score, entry.toys, entry.drops, entry.startedAt].every(Number.isFinite)) {
            this.entries.set(key, entry)
          }
        } catch {
          /* Keep reading if one entry is damaged. */
        }
      }
    } catch {
      this.storage = null
    }
  }

  save(key, entry) {
    this.entries.set(key, { ...entry })
    try {
      this.storage?.setItem(key, JSON.stringify(entry))
    } catch {
      // Continue scoring in memory when storage is full or unavailable.
      this.storage = null
    }
  }

  get best() {
    let best = 0
    for (const entry of this.entries.values()) {
      if (entry.complete) best = Math.max(best, entry.score)
    }
    return best
  }

  history() {
    return [...this.entries.values()].sort((a, b) => b.startedAt - a.startedAt)
  }
}

export class Round {
  constructor(book) {
    this.book = book
    this.state = 'idle'
    this.seconds = DURATION
  }

  start(now) {
    if (this.state !== 'idle') return
    this.state = 'playing'
    this.deadline = now + DURATION * 1000
    this.key = prefix + now + '-' + Math.random().toString(36).slice(2)
    this.entry = { startedAt: now, score: 0, toys: 0, drops: 0, complete: false }
    this.book.save(this.key, this.entry)
  }

  drop() {
    if (this.state !== 'playing') return
    this.entry.drops++
    this.inFlight = true
    this.book.save(this.key, this.entry)
  }

  resolve(points) {
    if (!this.inFlight) return
    this.inFlight = false
    if (points > 0) {
      this.entry.toys++
      this.entry.score += points
      this.book.save(this.key, this.entry)
    }
  }

  // The deadline doesn't depend on the physics frame rate. A drop already
  // released at the buzzer may finish, but the player cannot start another.
  tick(now) {
    if (this.state !== 'playing' && this.state !== 'last') return false
    this.seconds = Math.max(0, Math.ceil((this.deadline - now) / 1000))
    if (this.seconds > 0) return false
    if (this.inFlight) {
      this.state = 'last'
      return false
    }
    this.state = 'finished'
    this.previousBest = this.book.best
    this.record = this.entry.score > this.previousBest
    this.entry.complete = true
    this.book.save(this.key, this.entry)
    return true
  }
}
