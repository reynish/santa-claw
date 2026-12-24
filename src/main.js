import './style.css'
import { winter } from './pixel.js'
import { cabinet, stick } from './cabinet.js'
import { interior, santa } from './display.js'
import { scene } from './scene.js'
import { AudioEngine } from './audio.js'
import { Game } from './game.js'
import { effects } from './effects.js'

const $ = (id) => document.getElementById(id)
const play = $('play'),
  sound = $('sound'),
  dialog = document.querySelector('dialog')
let snow = winter($('sky'))
window.addEventListener('resize', () => {
  snow = winter($('sky'))
})
cabinet($('frame'))
interior($('inside'))
if (!$('game').getContext('webgl2', { alpha: true, antialias: false })) {
  $('result').hidden = false
  $('result').textContent =
    'Santa Claw needs WebGL 2. Enable hardware acceleration or try another browser.'
  play.disabled = true
  throw new Error('WebGL 2 unavailable')
}
const render = scene($('game'))
const celebrate = effects($('effects'))
const audio = new AudioEngine()
let score = 0,
  points = 0,
  bonus,
  result = '',
  input = null
const game = new Game((event, prize) => {
  audio.play(event, prize?.points)
  if (event === 'win' || event === 'fail') {
    result = event
    points = prize?.points ?? 0
    score += points
    $('count').textContent = String(score).padStart(2, '0')
    $('result').textContent =
      event === 'win' ? 'Ho ho ho, Merry Christmas!' : 'You must have been naughty this year'
    $('result').hidden = false
  } else if (event === 'ready') {
    result = ''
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
let last = performance.now(),
  lastSnow = -Infinity,
  wasIdle = false
function frame(now) {
  if (!dialog.open) {
    game.update((now - last) / 1000)
    controls()
    const idle =
      game.phase === 'back' &&
      !game.holding &&
      game.elapsed > 1 &&
      game.prizes.every((p) => p.body.sleepState === 2)
    if (!idle || !wasIdle) bonus = render(game)
    wasIdle = idle
    celebrate(now / 1000, bonus, game, result, points)
    if (now - lastSnow > 65) {
      santa($('led'), now / 1000, result)
      snow($('snow'), now / 1000)
      lastSnow = now
    }
  }
  last = now
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
