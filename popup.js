const $ = id => document.getElementById(id)
const $container = document.querySelector('.container')
const ringFg = $('ringFg')
const timerDigits = $('timerDigits')
const timerPhase = $('timerPhase')
const timerEmoji = $('timerEmoji')
const todayCount = $('todayCount')
const btnStart = $('btnStart')
const btnPause = $('btnPause')
const btnReset = $('btnReset')
const btnResume = $('btnResume')
const btnPauseReset = $('btnPauseReset')
const controls = $('controls')
const pauseControls = $('pauseControls')

const CIRCUMFERENCE = 552.92
let state = {}
let tickInterval = null
let prevDisplay = ''

async function refreshLang() {
  await detectLang()
  applyTranslations()
}

function s(key, fallback) {
  return state[key] != null ? state[key] : fallback
}

function fmt(ms) {
  const total = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(total / 60)
  const s2 = total % 60
  return `${String(m).padStart(2, '0')}:${String(s2).padStart(2, '0')}`
}

function getRemaining() {
  if (s('timerState') === 'running' && s('endTimestamp')) {
    return Math.max(0, s('endTimestamp') - Date.now())
  }
  if (s('timerState') === 'paused' && s('pausedRemaining') != null) {
    return s('pausedRemaining')
  }
  const dur = s('timerType') === 'focus' ? s('focusDuration', 25) : s('restDuration', 5)
  return dur * 60000
}

function updateDisplay() {
  const remaining = getRemaining()
  const total = s('timerType') === 'focus'
    ? s('focusDuration', 25) * 60000
    : s('restDuration', 5) * 60000
  const idle = s('timerState') === 'idle'
  const pct = idle ? 0 : (total > 0 ? remaining / total : 0)
  ringFg.setAttribute('stroke-dashoffset', CIRCUMFERENCE * (1 - pct))

  const display = idle ? fmt(total) : fmt(remaining)
  if (display !== prevDisplay) {
    timerDigits.style.opacity = '0'
    timerDigits.style.transform = 'translateY(4px)'
    requestAnimationFrame(() => {
      timerDigits.textContent = display
      timerDigits.style.opacity = '1'
      timerDigits.style.transform = 'translateY(0)'
    })
    prevDisplay = display
  }

  const isFocus = s('timerType') === 'focus'
  timerPhase.textContent = t(isFocus ? 'FOCUS' : 'REST')
  timerPhase.className = 'timer-phase' + (isFocus ? '' : ' rest')
  ringFg.className = 'ring-fg' + (isFocus ? '' : ' rest')
  timerEmoji.textContent = isFocus ? '🍅' : '☕️'
  todayCount.textContent = `🍅 ${s('todayTomatoes', 0)}`

  $container.classList.toggle('running', s('timerState') === 'running')
  $container.classList.toggle('rest', s('timerType') === 'rest' && s('timerState') !== 'idle')

  if (s('timerState') === 'running' && remaining <= 0) {
    clearInterval(tickInterval)
    tickInterval = null
    controls.style.display = 'flex'
    pauseControls.style.display = 'none'
  }

  timerEmoji.classList.toggle('pop', remaining <= 30000 && remaining > 0 && s('timerState') === 'running')
}

function startTick() {
  if (tickInterval) clearInterval(tickInterval)
  tickInterval = setInterval(updateDisplay, 200)
}

function stopTick() {
  if (tickInterval) {
    clearInterval(tickInterval)
    tickInterval = null
  }
}

function setControlsForState() {
  const st = s('timerState')
  if (st === 'running') {
    controls.style.display = 'flex'
    pauseControls.style.display = 'none'
    btnStart.disabled = true
    btnPause.disabled = false
    btnReset.disabled = false
    startTick()
  } else if (st === 'paused') {
    controls.style.display = 'none'
    pauseControls.style.display = 'flex'
    btnResume.textContent = t('btnResume')
    btnPauseReset.textContent = t('btnStop')
    stopTick()
  } else {
    controls.style.display = 'flex'
    pauseControls.style.display = 'none'
    btnStart.disabled = false
    btnPause.disabled = true
    btnReset.disabled = true
    stopTick()
    updateDisplay()
  }
}

async function send(action, extra = {}) {
  return chrome.runtime.sendMessage({ action, ...extra })
}

btnStart.addEventListener('click', () => {
  send('start', { timerType: s('timerType') })
})
btnPause.addEventListener('click', () => send('pause'))
btnReset.addEventListener('click', () => send('reset'))
btnResume.addEventListener('click', () => send('resume'))
btnPauseReset.addEventListener('click', () => send('reset'))
$('btnSettings').addEventListener('click', () => chrome.runtime.openOptionsPage())

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.orbitPomodoro) return
  const ns = changes.orbitPomodoro.newValue
  const os = changes.orbitPomodoro.oldValue || {}
  state = ns
  setControlsForState()
  if (ns.timerState === 'idle' && os.timerState === 'running') {
    timerEmoji.classList.add('pop')
    setTimeout(() => timerEmoji.classList.remove('pop'), 600)
  }
  if (ns.language !== os.language) {
    refreshLang().then(() => updateDisplay())
  }
})

async function init() {
  await detectLang()
  const res = await send('getState')
  state = res || {}
  setControlsForState()
  updateDisplay()
}

init()
