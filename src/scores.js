import { finale } from './effects.js'
import { niceListRank } from './round.js'
const $ = (id) => document.getElementById(id)
const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function showScores(book, round) {
  const end = round.state === 'finished'
  const { entry } = round
  const record = end && round.record
  const dialog = $('scores')
  dialog.classList.toggle('record', record)
  $('headline').textContent = record ? 'New high score!' : end ? 'Time’s up!' : 'Scoreboard'
  const ranked = end || book.best > 0
  $('rank').hidden = !ranked
  if (ranked) $('rank').textContent = '✦ ' + niceListRank(end ? entry.score : book.best) + ' ✦'
  $('latest').hidden = !end
  $('final-score').textContent = entry?.score ?? 0
  $('best').textContent = book.best
  $('stats').textContent = end
    ? entry.toys +
      ' ' +
      (entry.toys === 1 ? 'toy' : 'toys') +
      ' in ' +
      entry.drops +
      ' ' +
      (entry.drops === 1 ? 'drop' : 'drops') +
      (record && round.previousBest ? ' · Previous best ' + round.previousBest : '')
    : round.state === 'idle'
      ? 'Grab as many toys as you can in 60 seconds.'
      : 'The clock is still running!'
  $('again').textContent = end ? 'Play again' : 'Back to game'
  $('past').open = !end
  $('storage').textContent = book.storage
    ? 'Saved in this browser.'
    : 'Storage unavailable. Scores last until you leave this page.'
  const games = book.history()
  const rows = document.createDocumentFragment()
  for (const game of games) {
    const row = document.createElement('tr')
    const when =
      date.format(game.startedAt) +
      (game.complete ? '' : game.startedAt === entry?.startedAt ? ' · Playing' : ' · Unfinished')
    for (const text of [when, game.toys, game.score]) {
      const cell = document.createElement('td')
      cell.textContent = text
      row.append(cell)
    }
    rows.append(row)
  }
  if (!games.length) {
    const cell = document.createElement('td')
    cell.colSpan = 3
    cell.textContent = 'No games yet'
    rows.append(cell)
  }
  $('entries').replaceChildren(rows)
  $('games').scrollTop = 0
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('again').focus({ preventScroll: true })
  if (record) finale(dialog)
}
