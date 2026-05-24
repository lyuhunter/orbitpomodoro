let whiteNoiseAudio = null

chrome.runtime.onMessage.addListener((message) => {
  if (message.target !== 'offscreen') return

  if (message.action === 'playSound') {
    const audio = new Audio(message.file)
    audio.volume = 0.7
    audio.play().catch(() => {})
  } else if (message.action === 'startWhiteNoise') {
    if (whiteNoiseAudio) {
      whiteNoiseAudio.pause()
      whiteNoiseAudio = null
    }
    whiteNoiseAudio = new Audio(message.file)
    whiteNoiseAudio.loop = true
    whiteNoiseAudio.volume = 0.25
    whiteNoiseAudio.play().catch(() => {})
  } else if (message.action === 'stopWhiteNoise') {
    if (whiteNoiseAudio) {
      whiteNoiseAudio.pause()
      whiteNoiseAudio = null
    }
  }
})
