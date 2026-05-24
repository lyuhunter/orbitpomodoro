# 🍅 Orbit Pomodoro

A beautiful, immersive Pomodoro timer Chrome extension with white noise support.

![screenshot](./icons/icon-128.png)

## Features

- **Two timer modes** — Short (25+5) / Long (50+10) / Custom
- **Background running** — Timer persists via Service Worker + `chrome.alarms`
- **Sound notifications** — Completion sounds + optional white noise (rain)
- **Browser notifications** — Alerts when focus/rest session ends
- **Progress ring** — SVG ring with smooth animation and breathing glow
- **Statistics** — Track today's and total pomodoros / focus minutes
- **Dark glassmorphism UI** — Modern, immersive design with floating animations
- **Bilingual** — English / 中文 interface toggle

## How to use

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked**
4. Select the `orbitpomodoro` directory

Click the 🍅 icon in the toolbar to start.

## Customization

Open extension **Options** (right-click the icon → Options) to:

- Switch between Short / Long / Custom timer modes
- Adjust focus and rest durations
- Toggle mute and white noise
- View statistics

## Tech Stack

| Layer | Choice |
|-------|--------|
| Spec | Chrome Extension Manifest V3 |
| Background | Service Worker + `chrome.alarms` |
| Audio | Offscreen Document (`AUDIO_PLAYBACK`) |
| Storage | `chrome.storage.local` |
| Notifications | `chrome.notifications` |
| UI | Vanilla HTML / CSS / JS (zero build tools) |

## Audio Credits

- `focus-end.mp3`, `rest-end.mp3` — timer completion sounds
- `rainy-night.mp3` — white noise (rain ambience)
