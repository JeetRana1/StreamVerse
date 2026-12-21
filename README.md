<div align="center">
  <img src="./logo.png" alt="StreamVerse logo" width="104">
  <h1>StreamVerse</h1>
  <p><strong>Movies, TV shows, anime, and manga in one cinematic browser experience.</strong></p>
  <p>
    <a href="#features">Features</a> ·
    <a href="#patch-notes">Patch notes</a> ·
    <a href="#getting-started">Getting started</a>
  </p>
</div>

<img src="./hero-banner.png" alt="StreamVerse homepage preview" width="100%">

## 🎬 Overview

StreamVerse is a browser-based streaming interface built around fast discovery, reliable playback, and a focused dark cinematic UI. Browse movies and TV shows, watch anime, read manga, and keep your progress synced across the experience.

<a id="features"></a>

## ✨ Features

| | Feature | Details |
|:--:|:--|:--|
| 🎬 | **Multi-source playback** | HLS/M3U8, DASH, and direct MP4 playback with source switching and recovery |
| 🔊 | **Audio controls** | Play4u audio selection, Dub/Sub switching, track persistence, and volume controls |
| 🧭 | **Episode navigation** | Exact episode selection, season navigation, next episode flow, and availability states |
| ⏱️ | **Continue Watching** | Resume progress, active episode highlighting, and clear/select controls |
| 🟢 | **Live presence** | Animated online-user count with heartbeat updates and immediate leave detection |
| 🧩 | **Metadata fallback** | TMDB metadata with fallback API handling and cached catalog data |
| 📖 | **Manga reader** | Chapter navigation with high-quality image loading |
| 📱 | **Responsive layouts** | Desktop, mobile, and landscape-friendly controls |

<a id="patch-notes"></a>

## 📝 Patch Notes

### 🚀 v1.10.0 · December 21, 2026

| Area | Update |
|:--|:--|
| **Presence** | Added a live online-user counter with animated count changes and instant leave detection |
| **Playback** | Episode switching now stays on the exact selected episode instead of falling back to saved history |
| **Continue Watching** | Active episodes are highlighted more reliably when returning to the homepage |
| **Metadata** | Player season labels now match the homepage, with accurate latest and unreleased badges |
| **Audio** | Improved Play4u audio loading, audio-track persistence, and default playback loudness |
| **Reliability** | Improved HLS recovery and long-playback seeking behavior |
| **Anime** | Added Continue Watching selection, clear, clear all, and cancel controls |
| **Interface** | Modals open at the top or center the active TV episode when progress exists |

## 🛠️ Tech Stack

- 🖥️ **Frontend:** HTML5, CSS3, and vanilla JavaScript
- ▶️ **Playback:** Hls.js, Plyr.js, and Dash.js
- 🎞️ **Metadata:** TMDB Meta API with fallback providers
- 🔐 **Authentication and sync:** Firebase
- ⚙️ **Development server:** Node.js

<a id="getting-started"></a>

## 🚀 Getting Started

### 📋 Requirements

- Node.js
- A modern browser
- A local API instance or configured production API endpoint

### 💻 Run locally

```bash
git clone https://github.com/JeetRana1/StreamVerse.git
cd StreamVerse
npm install
node start_site.js
```

Then open `http://localhost:3005`.

The local server reads environment values and serves the frontend configuration needed by the app. Use `.env.example` as a starting point for local setup.

## 🗂️ Project Layout

```text
index.html          Homepage
anime.html          Anime catalog
manga.html          Manga reader
player.html         Video player
script.js           Homepage behavior
anime-script.js     Anime behavior
player.html         Playback and episode controls
style.css           Shared visual system
start_site.js       Local frontend server
config.js           API endpoint configuration
```

## ⚖️ Disclaimer

StreamVerse does not host media files on its servers. Content and playback sources are provided by non-affiliated third-party services. Use the project responsibly and comply with the laws and terms that apply in your region.

<div align="center">
  <sub>Built for a better way to find and watch what you love.</sub>
</div>
