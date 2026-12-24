import './style.css'
import { cabinet, stick, marquee } from './cabinet.js'
import { scene } from './scene.js'
import { AudioEngine } from './audio.js'
import { Game } from './game.js'
import { effects } from './effects.js'

const $ = (id) => document.getElementById(id)
const play = $('play'),
  sound = $('sound'),
  dialog = document.querySelector('dialog')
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
let score = 0,
  points = 0,
  result = '',
  input = null
const game = new Game((event, prize) => {
  audio.play(event, prize?.points)
  if (event === 'win' || event === 'fail') {
    result = event
    $('window').classList.toggle('celebrating', event === 'win')
    points = prize?.points ?? 0
    score += points
    $('count').textContent = String(score).padStart(2, '0')
    $('result').textContent =
      event === 'win' ? 'Ho ho ho, Merry Christmas!' : 'You must have been naughty this year'
    $('result').hidden = false
  } else if (event === 'ready') {
    result = ''
    $('window').classList.remove('celebrating')
    $('result').hidden = true
  }
})
function press(key) {
  if (input !== null || dialog.open || !['back', 'right'].includes(game.phase)) return
  input = key
  audio.unlock()
  game.press()
}
function release(key) {
  if (key !== input) return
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
  if (e.code === 'Space' && !dialog.open && !e.target.closest('nav')) {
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
  dialog.showModal()
}
$('close').onclick = () => dialog.close()
dialog.onclose = () => play.focus({ preventScroll: true })

const labels = {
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
  const key = state + game.holding
  if (previous === key) return
  previous = key
  const active = ['back', 'right'].includes(state)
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
        : 'ROUND OVER'
      : 'CLAW IN MOTION'
  $('direction').textContent = label
  $('touch').textContent = active
    ? game.holding
      ? $('verb').textContent
      : arrow + ' HOLD TO MOVE ' + label
    : label
  play.setAttribute('aria-label', $('verb').textContent + ' ' + label)
  stick($('stick'), game.holding ? game.phase : null)
}

function draw(now) {
  controls()
  const bonus = stage.render(game, now / 1000, result)
  celebrate(now / 1000, bonus, game, result, points)
}
function layout() {
  const { clientWidth: width, clientHeight: height } = $('window')
  const unit = Math.min(width / 336, height / 246)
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
  marquee($('logo'))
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
  if (!dialog.open) {
    game.update(Math.max(0, now - last) / 1000)
    // The idle matrix only needs to update at the cadence of its snow and blinks.
    if (game.holding || game.phase !== 'back' || game.elapsed < 1 || now - lastDraw >= 60) {
      draw(now)
      lastDraw = now
    }
  }
  last = now
  requestAnimationFrame(frame)
}
