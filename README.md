# Melody — Web Music Player

A modern, minimal, responsive browser-based music player built exclusively with **HTML5**, **CSS3**, and **Vanilla JavaScript** — with zero frameworks, libraries, or external dependencies.

## Overview

**Melody** features a dark glassmorphic aesthetic with electric purple and vibrant blue accents, smooth micro-interactions, and a complete HTML5 Audio API playback engine. It works immediately when opened directly in any modern web browser (`file://`) or served from a local/static web server.

## Features

- **Dark Premium UI**: Deep charcoal backdrop with subtle ambient glows, rounded album artwork, clean typography, and smooth transitions.
- **Full Playback Controls**:
  - **Play / Pause** with synchronized icon and status badge updates across both the main player and playlist rows.
  - **Previous / Next** track navigation with wrap-around queue looping.
  - **Auto-Next**: Automatically advances to and plays the next track when the current track finishes.
- **Interactive Progress & Seeking**:
  - Real-time progress bar and `MM:SS` current time / total duration display.
  - Smooth click-and-drag seeking without UI jitter.
- **Volume & Mute Memory**:
  - `0–100%` volume slider with live percentage readout.
  - Mute/unmute toggle that remembers and restores your previous volume level.
- **Curated 6-Track Playlist**:
  - Displays track number, artwork thumbnail, song title, artist, and per-row play/pause button.
  - Highlights the active track with an animated equalizer indicator during playback.
- **Self-Contained Audio & Artwork**:
  - Built-in polyphonic WAV audio synthesis (`URL.createObjectURL`) and custom SVG album covers (`data:image/svg+xml`), so every track plays reliably offline or online.
- **Graceful Error Handling**:
  - Listens for HTML5 Audio `error` events and surfaces a clear alert banner if an audio source is missing or unavailable.
- **Responsive Design**:
  - Side-by-side player card on desktop; vertically stacked, touch-friendly layout on mobile with zero horizontal overflow.

## Built-In Tracklist

| # | Title | Artist | Duration |
| --- | --- | --- | --- |
| 01 | Midnight Neon | Luna Vance | `00:18` |
| 02 | Velvet Horizon | Kaito Waves | `00:20` |
| 03 | Starlight Drift | Aether Echo | `00:16` |
| 04 | Electric Pulse | Nova Circuit | `00:17` |
| 05 | Obsidian Rain | Soren Cole | `00:19` |
| 06 | Solaris Bloom | Mira Sol | `00:15` |

## Tech Stack

- **HTML5**: Semantic document structure (`header`, `nav`, `main`, `section`, `figure`) and accessible ARIA controls.
- **CSS3**: CSS custom properties (`:root` variables), Flexbox, CSS Grid, keyframe animations, and custom range slider styling.
- **Vanilla JavaScript**: Modular IIFE using a single reusable `new Audio()` instance and `addEventListener` handling for:
  - `loadedmetadata`
  - `timeupdate`
  - `ended`
  - `play`
  - `pause`
  - `error`

## Project Structure

```text
.
├── index.html   # Semantic markup for header, main player, controls, and playlist
├── style.css    # Dark theme styling, CSS variables, animations, and responsive rules
├── script.js    # Audio engine, track synthesizer, SVG artwork, and UI state logic
└── README.md    # Project documentation
```

## Getting Started

### Option 1: Open Directly in a Browser

1. Clone the repository:
   ```bash
   git clone https://github.com/georgybenoy/web-music.git
   cd web-music
   ```
2. Open `index.html` directly in Chrome, Edge, Firefox, or Safari.

### Option 2: Run with a Local Development Server

Using Python:
```bash
python -m http.server 8000
```
Then visit `http://localhost:8000` in your browser.

## Customizing Tracks

To use your own `.mp3`/`.wav` audio files and album cover images, edit the `songs` array in `script.js`:

```js
const songs = [
  {
    id: 1,
    title: "Your Song Title",
    artist: "Artist Name",
    audioSrc: "./audio/your-track.mp3",
    coverImg: "./images/your-cover.jpg",
  },
  // ...
];
```
