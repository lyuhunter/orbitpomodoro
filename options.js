const $ = id => document.getElementById(id)

function getState() {
  return chrome.storage.local.get('orbitPomodoro').then(d => d.orbitPomodoro || {})
}

async function send(action, extra = {}) {
  return chrome.runtime.sendMessage({ action, ...extra })
}

function selectMode(mode) {
  document.querySelectorAll('.mode-card').forEach(el => el.classList.remove('active'))
  const el = document.querySelector(`.mode-card[data-mode="${mode}"]`)
  if (el) el.classList.add('active')
  $('cardCustom').style.display = mode === 'custom' ? 'block' : 'none'
}

async function loadSettings() {
  const s = await getState()
  selectMode(s.mode || 'short')
  $('focusDuration').value = s.focusDuration || 25
  $('restDuration').value = s.restDuration || 5
  $('muted').checked = s.muted || false
  $('whiteNoise').checked = s.whiteNoise || false
}

async function loadStats() {
  const s = await getState()
  $('statTodayTomatoes').textContent = s.todayTomatoes || 0
  $('statTodayMinutes').textContent = s.todayFocusMinutes || 0
  $('statTotalTomatoes').textContent = s.totalTomatoes || 0
  $('statTotalMinutes').textContent = s.totalFocusMinutes || 0
}

function setLangUI(lang) {
  document.querySelectorAll('.lang-btn').forEach(el => {
    el.classList.toggle('active', el.dataset.lang === lang)
  })
  applyTranslations()
}

// Language toggle
document.querySelectorAll('.lang-btn').forEach(btn => {
  btn.addEventListener('click', async () => {
    const lang = btn.dataset.lang
    setLangUI(lang)
    await send('updateSettings', { settings: { language: lang } })
  })
})

// Mode selection
document.querySelectorAll('.mode-card').forEach(el => {
  el.addEventListener('click', async () => {
    const mode = el.dataset.mode
    selectMode(mode)
    if (mode === 'short') {
      await send('updateSettings', { settings: { mode, focusDuration: 25, restDuration: 5 } })
      $('focusDuration').value = 25
      $('restDuration').value = 5
    } else if (mode === 'long') {
      await send('updateSettings', { settings: { mode, focusDuration: 50, restDuration: 10 } })
      $('focusDuration').value = 50
      $('restDuration').value = 10
    }
  })
})

// Custom duration
document.querySelectorAll('.adj-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = btn.parentElement.querySelector('input')
    let val = parseInt(input.value) || 1
    const dir = parseInt(btn.dataset.dir)
    val = Math.max(1, val + dir)
    if (btn.dataset.target === 'focus') val = Math.min(180, val)
    else val = Math.min(60, val)
    input.value = val
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
})

$('focusDuration').addEventListener('input', async () => {
  const val = Math.min(180, parseInt($('focusDuration').value) || 1)
  await send('updateSettings', { settings: { focusDuration: val, mode: 'custom' } })
  selectMode('custom')
})

$('restDuration').addEventListener('input', async () => {
  const val = Math.min(60, parseInt($('restDuration').value) || 1)
  await send('updateSettings', { settings: { restDuration: val, mode: 'custom' } })
  selectMode('custom')
})

// Audio toggles
$('muted').addEventListener('change', async () => {
  await send('updateSettings', { settings: { muted: $('muted').checked } })
})

$('whiteNoise').addEventListener('change', async () => {
  await send('setWhiteNoise', { enabled: $('whiteNoise').checked })
})

// Reset stats
$('btnResetStats').addEventListener('click', async () => {
  if (confirm(t('confirmReset'))) {
    await send('resetStats')
    loadStats()
  }
})

// Live stat updates
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.orbitPomodoro) return
  const s = changes.orbitPomodoro.newValue
  $('statTodayTomatoes').textContent = s.todayTomatoes || 0
  $('statTodayMinutes').textContent = s.todayFocusMinutes || 0
  $('statTotalTomatoes').textContent = s.totalTomatoes || 0
  $('statTotalMinutes').textContent = s.totalFocusMinutes || 0
  if (s.language) {
    setLangUI(s.language)
  }
})

async function init() {
  await detectLang()
  setLangUI(currentLang)
  await loadSettings()
  await loadStats()
}

init()
