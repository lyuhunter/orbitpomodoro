const STORAGE_KEY = 'orbitPomodoro'

const now = () => new Date().toISOString().split('T')[0]

const DEFAULT_STATE = {
  timerState: 'idle',
  timerType: 'focus',
  endTimestamp: null,
  pausedRemaining: null,
  focusDuration: 25,
  restDuration: 5,
  mode: 'short',
  muted: false,
  whiteNoise: false,
  todayDate: now(),
  todayTomatoes: 0,
  todayFocusMinutes: 0,
  totalTomatoes: 0,
  totalFocusMinutes: 0,
  remainingSeconds: 0,
  language: 'en',
}

async function getState() {
  const data = await chrome.storage.local.get(STORAGE_KEY)
  return { ...DEFAULT_STATE, ...data[STORAGE_KEY] }
}

async function setState(partial) {
  const state = await getState()
  const updated = { ...state, ...partial }
  await chrome.storage.local.set({ [STORAGE_KEY]: updated })
  return updated
}

async function ensureOffscreen() {
  try {
    await chrome.offscreen.createDocument({
      url: chrome.runtime.getURL('offscreen.html'),
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Play timer sounds and white noise',
    })
  } catch (e) {
    if (!e.message.includes('Only one offscreen document')) {
      console.error('Offscreen error:', e)
    }
  }
}

async function sendToOffscreen(msg) {
  try {
    await chrome.runtime.sendMessage({ target: 'offscreen', ...msg })
  } catch (e) {
    if (!e.message.includes('Receiving end does not exist')) {
      console.error('sendToOffscreen error:', e)
    }
  }
}

async function playSound(file) {
  await ensureOffscreen()
  await new Promise(r => setTimeout(r, 200))
  await sendToOffscreen({ action: 'playSound', file: chrome.runtime.getURL(file) })
}

async function startWhiteNoise() {
  await ensureOffscreen()
  await new Promise(r => setTimeout(r, 200))
  await sendToOffscreen({
    action: 'startWhiteNoise',
    file: chrome.runtime.getURL('audio/rainy-night.mp3'),
  })
}

async function stopWhiteNoise() {
  await sendToOffscreen({ action: 'stopWhiteNoise' })
}

async function startTimer(timerType, duration) {
  const state = await getState()
  const dur = duration || (timerType === 'focus' ? state.focusDuration : state.restDuration)
  const end = Date.now() + dur * 60000

  await setState({
    timerState: 'running',
    timerType,
    endTimestamp: end,
    pausedRemaining: null,
    remainingSeconds: dur * 60,
  })

  chrome.alarms.create('pomodoro-end', { delayInMinutes: dur })
  chrome.alarms.create('pomodoro-tick', { periodInMinutes: 1 })
  updateBadge(dur)

  if (timerType === 'focus' && !state.muted) {
    startWhiteNoise().catch(() => {})
    await setState({ whiteNoise: true })
  }
}

async function pauseTimer() {
  const state = await getState()
  if (state.timerState !== 'running') return
  const remaining = Math.max(0, state.endTimestamp - Date.now())
  await setState({
    timerState: 'paused',
    pausedRemaining: remaining,
    endTimestamp: null,
    remainingSeconds: Math.round(remaining / 1000),
  })
  chrome.alarms.clearAll()
  clearBadge()
}

async function resumeTimer() {
  const state = await getState()
  if (state.timerState !== 'paused') return
  const remaining = state.pausedRemaining
  await setState({
    timerState: 'running',
    endTimestamp: Date.now() + remaining,
    pausedRemaining: null,
    remainingSeconds: Math.round(remaining / 1000),
  })
  chrome.alarms.create('pomodoro-end', { delayInMinutes: remaining / 60000 })
  chrome.alarms.create('pomodoro-tick', { periodInMinutes: 1 })
  updateBadge(Math.ceil(remaining / 60000))
}

async function resetTimer() {
  chrome.alarms.clearAll()
  clearBadge()
  await stopWhiteNoise()
  await setState({
    timerState: 'idle',
    timerType: 'focus',
    endTimestamp: null,
    pausedRemaining: null,
    remainingSeconds: 0,
  })
}

function updateBadge(minutes) {
  if (minutes > 0 && minutes <= 999) {
    chrome.action.setBadgeText({ text: String(minutes) })
    chrome.action.setBadgeBackgroundColor({ color: '#ff6b6b' })
  }
}

function clearBadge() {
  chrome.action.setBadgeText({ text: '' })
}

async function handleTimerEnd() {
  const state = await getState()
  if (state.timerState !== 'running') return

  chrome.alarms.clearAll()
  clearBadge()

  const today = now()
  let { todayTomatoes, todayFocusMinutes, totalTomatoes, totalFocusMinutes } = state

  if (state.timerType === 'focus') {
    const dur = state.focusDuration
    if (state.todayDate === today) {
      todayTomatoes += 1
      todayFocusMinutes += dur
    } else {
      todayTomatoes = 1
      todayFocusMinutes = dur
    }
    totalTomatoes += 1
    totalFocusMinutes += dur
  }

  const isFocus = state.timerType === 'focus'

  await setState({
    timerState: 'idle',
    timerType: isFocus ? 'rest' : 'focus',
    endTimestamp: null,
    remainingSeconds: 0,
    todayDate: today,
    todayTomatoes,
    todayFocusMinutes,
    totalTomatoes,
    totalFocusMinutes,
  })
  chrome.notifications.create({
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
    title: isFocus ? '🎉 Focus Complete!' : '☕️ Rest Complete!',
    message: isFocus ? 'Great work! Take a break.' : 'Break is over! Time to focus.',
    priority: 2,
  })

  if (!state.muted) {
    const sound = isFocus ? 'audio/rest-end.mp3' : 'audio/focus-end.mp3'
    await playSound(sound)
  }
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'pomodoro-end') {
    await handleTimerEnd()
  } else if (alarm.name === 'pomodoro-tick') {
    const state = await getState()
    if (state.timerState === 'running' && state.endTimestamp) {
      const remaining = Math.max(1, Math.ceil((state.endTimestamp - Date.now()) / 60000))
      updateBadge(remaining)
    }
  }
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'start':
      startTimer(message.timerType, message.duration)
      break
    case 'pause':
      pauseTimer()
      break
    case 'resume':
      resumeTimer()
      break
    case 'reset':
      resetTimer()
      break
    case 'getState':
      getState().then(s => sendResponse(s))
      return true
    case 'updateSettings':
      getState().then(async s => {
        const update = { ...s, ...message.settings }
        await setState(update)
        if (message.settings.muted === true) {
          await stopWhiteNoise()
        } else if (message.settings.muted === false && s.timerState === 'running' && s.timerType === 'focus') {
          await startWhiteNoise()
        }
      })
      break
    case 'setWhiteNoise':
      if (message.enabled) startWhiteNoise()
      else stopWhiteNoise()
      getState().then(s => setState({ ...s, whiteNoise: message.enabled }))
      break
    case 'resetStats':
      setState({
        todayTomatoes: 0,
        todayFocusMinutes: 0,
        totalTomatoes: 0,
        totalFocusMinutes: 0,
        todayDate: now(),
      })
      break
    case 'playSound':
      playSound(message.file)
      break
  }
})

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(STORAGE_KEY, (data) => {
    if (!data[STORAGE_KEY]) {
      chrome.storage.local.set({ [STORAGE_KEY]: DEFAULT_STATE })
    }
  })
})
