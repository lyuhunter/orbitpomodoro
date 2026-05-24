const LOCALES = {
  en: {
    FOCUS: 'FOCUS', REST: 'REST',
    btnStart: 'Start', btnPause: 'Pause', btnReset: 'Reset',
    btnResume: 'Resume', btnStop: 'Stop',
    settingsTitle: '🍅 Orbit Pomodoro',
    settingsSubtitle: 'Settings & Statistics',
    timerMode: 'Timer Mode',
    modeShort: 'Short', modeShortDesc: 'Standard pomodoro',
    modeLong: 'Long', modeLongDesc: 'Deep focus',
    modeCustom: 'Custom', modeCustomDesc: 'Your own timing',
    customTimer: 'Custom Timer',
    focusLabel: 'Focus (min)', restLabel: 'Rest (min)',
    audioSection: 'Audio',
    muteLabel: 'Mute Sounds', wnLabel: 'White Noise (Rain)',
    statsSection: 'Statistics',
    statTodayTomatoes: 'Today 🍅', statTodayMinutes: 'Today min',
    statTotalTomatoes: 'Total 🍅', statTotalMinutes: 'Total min',
    resetStats: 'Reset Statistics',
    confirmReset: 'Reset all statistics to zero?',
    langLabel: 'Language',
    footerVersion: 'Orbit Pomodoro v1.0.0',
  },
  zh: {
    FOCUS: '专注', REST: '休息',
    btnStart: '开始', btnPause: '暂停', btnReset: '重置',
    btnResume: '继续', btnStop: '停止',
    settingsTitle: '🍅 Orbit 番茄钟',
    settingsSubtitle: '设置与统计',
    timerMode: '计时模式',
    modeShort: '短模式', modeShortDesc: '标准番茄钟',
    modeLong: '长模式', modeLongDesc: '深度专注',
    modeCustom: '自定义', modeCustomDesc: '你的专属时间',
    customTimer: '自定义计时',
    focusLabel: '专注（分）', restLabel: '休息（分）',
    audioSection: '音频设置',
    muteLabel: '静音', wnLabel: '白噪音（雨声）',
    statsSection: '统计数据',
    statTodayTomatoes: '今日 🍅', statTodayMinutes: '今日分钟',
    statTotalTomatoes: '总计 🍅', statTotalMinutes: '总计分钟',
    resetStats: '重置统计数据',
    confirmReset: '确定要重置所有统计数据吗？',
    langLabel: '语言',
    footerVersion: 'Orbit 番茄钟 v1.0.0',
  },
}

let currentLang = 'en'

async function detectLang() {
  const data = await chrome.storage.local.get('orbitPomodoro')
  currentLang = (data.orbitPomodoro && data.orbitPomodoro.language) || 'en'
}

function t(key) {
  return LOCALES[currentLang]?.[key] ?? LOCALES.en[key] ?? key
}

function applyTranslations(root) {
  ;(root || document).querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n)
  })
}
