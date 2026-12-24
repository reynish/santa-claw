import './style.css'
import './scores.css'
import { cabinet, stick, marquee } from './cabinet.js'
import { scene } from './scene.js'
import { AudioEngine } from './audio.js'
import { Game } from './game.js'
import { effects } from './effects.js'
import { Round, Scorebook, DURATION } from './round.js'
import { showScores } from './scores.js'

const $ = (id) => document.getElementById(id)
const play = $('play'),
  sound = $('sound'),
  dialog = $('help-dialog'),
  scores = $('scores')
if (!$('game').getContext('webgl2', { alpha: true, antialias: false })) {
  $('result').hidden = false
  $('result').textContent =
    'Santa Claw needs WebGL 2. Enable hardware acceleration or try another browser.'
  play.disabled = true
  throw new Error('WebGL 2 unavailable')
}
const stage = scene($('game'))
const celebrate = effects($('effects'))
const audio = new AudioEngine()
const book = new Scorebook()
let captionTimer
let round = new Round(book),
  points = 0,
  result = '',
  input = null,
  shown = DURATION
const game = new Game((event, prize) => {
  if (event === 'drop') round.drop()
  const caption = audio.play(event, prize?.points)
  if (event === 'win' || event === 'fail') {
    result = event
    $('window').classList.toggle('celebrating', event === 'win')
    points = prize?.points ?? 0
    round.resolve(points)
    $('count').textContent = String(round.entry.score).padStart(2, '0')
    $('result').textContent = caption
    clearTimeout(captionTimer)
    captionTimer = setTimeout(() => { $('result').hidden = true }, 3100)
    $('result').hidden = false
  } else if (event === 'ready') {
    result = ''
    $('window').classList.remove('celebrating')
  } else if (event === 'move') {
    $('result').hidden = true
  }
})
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
if (reducedMotion.matches) game.finishFill()

function updateClock() {
  const ended = round.tick(Date.now())
  if (round.seconds !== shown) {
    shown = round.seconds
    $('time').textContent = '0:' + String(shown).padStart(2, '0')
    $('clock').classList.toggle('urgent', shown <= 10)
    if (shown <= 5 && shown > 0) audio.play('tick')
  }
  if (!ended) return
  input = null
  if (game.phase !== 'result') game.park()
  if (dialog.open) dialog.close()
  audio.play(round.record ? 'record' : 'end')
  showScores(book, round)
}
function press(key) {
  updateClock()
  if (input !== null || dialog.open || scores.open || !['back', 'right'].includes(game.phase)) return
  input = key
  audio.unlock()
  round.start(Date.now())
  game.press()
}
function release(key) {
  if (input === null || key !== input) return
  updateClock()
  if (round.state !== 'playing') return
  input = null
  game.release()
}
play.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !e.isPrimary) return
  play.setPointerCapture(e.pointerId)
  press(e.pointerId)
})
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  play.addEventListener(event, (e) => release(e.pointerId))
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !dialog.open && !scores.open && !e.target.closest('nav')) {
    e.preventDefault()
    if (!e.repeat) press('space')
  }
})
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') release('space')
})
window.addEventListener('blur', () => release(input))
sound.onclick = () => {
  audio.setEnabled(!audio.enabled)
  sound.setAttribute('aria-pressed', audio.enabled)
  sound.setAttribute('aria-label', audio.enabled ? 'Mute sound' : 'Enable sound')
  sound.blur()
}
$('help').onclick = () => {
  release(input)
  if (!scores.open) dialog.showModal()
}
$('history').onclick = () => {
  release(input)
  showScores(book, round)
}
$('again').onclick = () => scores.close()
scores.onclose = () => {
  if (round.state === 'finished') {
    round = new Round(book)
    game.reset()
    if (reducedMotion.matches) game.finishFill()
    result = ''
    input = null
    $('window').classList.remove('celebrating')
    $('result').hidden = true
    $('count').textContent = '00'
    $('time').textContent = '1:00'
    $('clock').classList.remove('urgent')
    shown = DURATION
  }
  play.focus({ preventScroll: true })
}
$('close').onclick = () => dialog.close()
dialog.onclose = () => play.focus({ preventScroll: true })

const labels = {
  fill: ['↓', 'FILLING'],
  back: ['↑', 'BACK'],
  right: ['→', 'RIGHT'],
  drop: ['↓', 'DROP'],
  grab: ['✦', 'GRAB'],
  lift: ['↑', 'LIFT'],
  return: ['←', 'HOME'],
  open: ['↓', 'OPEN'],
  fail: ['×', 'MISS'],
}
let previous = ''
function controls() {
  const state = result || game.phase
  const key = state + game.holding + round.state
  if (previous === key) return
  previous = key
  const active = ['back', 'right'].includes(state) && round.state !== 'finished'
  play.setAttribute('aria-disabled', !active)
  const [arrow, label] = state === 'win' ? ['★', '+' + points] : labels[state]
  $('arrow').textContent = arrow
  $('verb').textContent = active
    ? game.holding
      ? state === 'back'
        ? 'RELEASE TO SET'
        : 'RELEASE TO DROP'
      : 'HOLD TO MOVE'
    : result
      ? points === 5
        ? 'STAR BONUS'
        : points === 3
          ? 'BELL BONUS'
          : result === 'win'
            ? 'TOY WON'
            : 'TRY AGAIN'
      : state === 'fill'
        ? 'DROPPING TOYS'
        : 'CLAW IN MOTION'
  $('direction').textContent = label
  $('touch').textContent = active
    ? game.holding
      ? $('verb').textContent
      : arrow + ' HOLD TO MOVE ' + label
    : round.state === 'last'
      ? 'LAST DROP'
      : label
  play.setAttribute('aria-label', $('verb').textContent + ' ' + label)
  stick($('stick'), game.holding ? game.phase : null)
}

let marqueePhase = -1
function draw(now) {
  controls()
  const bulb = reducedMotion.matches ? 0 : Math.floor(now / 450) % 2
  if (bulb !== marqueePhase) {
    marqueePhase = bulb
    marquee($('logo'), bulb)
  }
  const bonus = stage.render(game, now / 1000, result)
  celebrate(now / 1000, bonus, game, result, points)
}
function layout() {
  const { clientWidth: width, clientHeight: height } = $('window')
  const unit = Math.min(width / 336, height / 276)
  if (!unit) return
  const w = 2 * Math.round(width / unit / 2)
  const h = 2 * Math.round(height / unit / 2)
  for (const layer of [$('effects'), $('guide-ring')]) {
    layer.width = w
    layer.height = h
  }
  stage.resize(w, h)
  for (const layer of [$('logo'), $('frame'), $('stick')]) {
    layer.width = Math.max(
      384,
      Math.round((layer.clientWidth * layer.height) / Math.max(1, layer.clientHeight)),
    )
  }
  marqueePhase = reducedMotion.matches ? 0 : Math.floor(performance.now() / 450) % 2
  marquee($('logo'), marqueePhase)
  cabinet($('frame'))
  previous = ''
  if (last === undefined) requestAnimationFrame(frame)
  last = performance.now()
  draw(last)
}
new ResizeObserver(layout).observe($('window'))
let last,
  lastDraw = -Infinity
function frame(now) {
  if (round.state !== 'finished' || game.phase === 'result') {
    game.update(Math.max(0, now - last) / 1000)
    updateClock()
    // The idle matrix only needs to update at the cadence of its snow and blinks.
    if (game.holding || game.phase !== 'back' || game.elapsed < 1 || now - lastDraw >= 60) {
      draw(now)
      lastDraw = now
    }
  }
  last = now
  requestAnimationFrame(frame)
}
