# 📓 OneDesk — Personal Workspace & Productivity OS

<div align="center">

![OneDesk Version](https://img.shields.io/badge/version-v5.1-6366f1?style=for-the-badge)
![Build](https://img.shields.io/badge/build-%23OD--5.1--1-amber?style=for-the-badge)
![React](https://img.shields.io/badge/React-19.2-61dafb?style=for-the-badge&logo=react)
![Vite](https://img.shields.io/badge/Vite-8.3-646cff?style=for-the-badge&logo=vite)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-v4.3-38bdf8?style=for-the-badge&logo=tailwindcss)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Sync-ffca28?style=for-the-badge&logo=firebase)

**One calm, tactile workspace for everything you think, plan, and finish.**

[Features](#-key-features) • [Odee Buddy](#-odee-tutorial-buddy--smart-helper) • [Themes](#-themes--notebook-design-system) • [Tech Stack](#-technology-stack) • [Getting Started](#-getting-started) • [Project Structure](#-project-structure)

</div>

---

## 📖 Overview

**OneDesk (v5.1)** unifies tasks, markdown notes, an hourly & monthly calendar with pre-added festivals, quick break-time arcade games, and an interactive floating companion into one cohesive web workspace built for both desktop and mobile devices. With Firebase Auth & Firestore cloud sync (plus local fallback), buttery spring animations, touch-swipe gestures, and customizable light, dark, pastel, seasonal Christmas snowfall, and notebook stationery themes, everything stays organized without app-switching clutter.

---

## ✨ Key Features

### 🤖 Odee Tutorial Buddy & Smart Helper
- **Living Expressive Companion**: A draggable floating orb with real-time cursor-tracking eyes, six moods (`Cheerful`, `Excited`, `Thinking`, `Curious`, `Playful`, `Chill`), and matching synthesized Web Audio chimes.
- **Friendly Arrival Greetings**: Welcomes existing users back with smooth transitioning thought-cloud messages and greets new users by name on first sign-up.
- **Ask & Help Commands**: Ask Odee naturally to switch themes, add tasks, schedule events, summarize your day, navigate pages, toggle quotes, or rename itself.
- **Step-by-Step Interactive Tour**: Pointed color-matched arrows and thought clouds walk desktop and mobile users through every screen based on their actual viewport, paired with a replayable interactive intro reel (`OdeeWelcomeModal`).
- **Dedicated Settings (`/settings/odee`)**: Rename your companion, pick bright pastel orb palettes, adjust resting expression, toggle the `Ask Odee` pill (auto-hides on mobile after first open), resize the orb (`75%–145%`), or reset its screen position.

### 👆 Fluid Animations & Mobile Touch Gestures
- **Springy Liquid Tab Highlights**: Shared `SlidingIndicator` uses underdamped spring physics with velocity-based stretch and rebound across navigation docks, view switches, and tab strips.
- **Interactive Finger-Scrubbing**: Drag your finger or pointer straight across segmented tabs or the mobile bottom dock (`Home | Tasks | Planner | Notes`) to glide across options and switch on release.
- **Full-Page Mobile Swiping**: Swipe horizontally across workspace screens on phones to move smoothly between **Home**, **Tasks**, **Planner**, and **Notes**, and swipe down on Odee's mobile bottom sheet to tuck it away.
- **Unified Light Overlays**: Modals, pickers, sheets, and mobile dropdowns share a clean, low-intensity backdrop blur (`.overlay-backdrop`).

### ⚡ Focus Dashboard & Quick Actions
- **Time-Aware Typewriter Greeting**: Dynamic greeting (`Good morning`, `Good afternoon`, `Good evening`) paired with your immediate **Focus Task**, **Next Event**, and daily completion progress.
- **Real-Time Scratchpad**: Instant scratchpad with automatic persistence, quick *Save as Note*, and one-tap recent notes switching.

### 📅 Calendar & Planner (`/calendar`)
- **Four View Modes**: Switch effortlessly between **Day** (hourly timeline `07:00–22:00` with live `NOW` line), **Agenda**, **Week**, and **Month**.
- **Mobile-First Layout**: Places the mini calendar right at the top on smaller screens with a collapsible single-row **Strip** mode and squircle navigation controls.
- **Custom Date & Time Pickers**: Viewport-aware theme-native pickers (`CustomDatePicker`, `CustomTimePicker`) with quick presets, month/year jump, and interactive steppers.
- **Synced Task Deadlines & Pre-Added Festivals**: Tasks with due dates and curated annual/lunar festivals appear alongside your personal events (toggleable anytime in Category or Settings), with one-tap **Share Event** support.

### ✅ Tasks & Kanban Board (`/tasks`)
- **List & Kanban Views**: Toggle between structured list rows and a drag-and-drop 3-column Kanban board (`Todo`, `In Progress`, `Completed`).
- **Touch-Ready Controls**: Edit and delete buttons remain accessible on touchscreens with tactile animated checkboxes and squircle priority pills.
- **Filters & Sorting**: Filter by status or search query, categorize items (`Work`, `Personal`, `Focus`, `Design`), and sort by priority, due date, or title.

### 📝 Notes & Checklists (`/notes`)
- **Quick Note Starters**: Launch ready-to-fill templates for **Checklist**, **Daily Log**, **Meeting**, or **Idea**.
- **Interactive Card Checklists**: `- [ ]` lines turn into live checkboxes you can check off directly on note cards.
- **Command Strip & Mobile Writing Page**: Search notes, filter pinned items (`Washi Tape`), sort notes, toggle grid/list layout, use docked Checklist/+ New & bulk Pin/Move/Delete actions, share notes natively, or write on a full-screen mobile editor.

### 🎮 Fun Zone Arcade (`/fun-zone`)
- **Reaction Speed (`/fun-zone/reaction-speed`)**: Measure visual reflexes down to the millisecond with streak and best-time tracking.
- **Zen Bubble Pop (`/fun-zone/bubble-pop`)**: Pop soothing bubbles with a live precision stopwatch, fastest-time/best-score records, and stats reset.
- **One-Stroke Path (`/fun-zone/one-stroke`)**: Single-line path puzzles on dedicated stages with an interactive how-to-play guide.
- **Echo Grid (`/fun-zone/echo-grid`)**: Visual memory sequence rounds with progressive levels and personal best tracking.
- **Upcoming Mini-Games**: Previews for *2048*, *Neon Snake*, and *Typing Sprint*.

### 🔍 Global Search (`Ctrl+K`) & Top Navigation Bar
- **Dynamic Command Palette (`searchEngine.js`)**: Fuzzy-ranked results across pages, tasks, notes, calendar events, themes, Odee settings, Fun Zone games, quick actions, and recent searches.
- **Hourly Quotes & Split Pill Mode**: Top nav bar refreshes with an hourly quote; disabling quotes in Settings smoothly splits the top bar into two floating pills.

### 🔒 Security, Profile & Data Portability (`/settings`)
- **Authentication**: Email/password sign-in with genuine domain validation, Google OAuth sign-in, password reset, and in-app password updates.
- **Profile & Alerts**: Curated or custom uploaded avatars (resized automatically in-browser), desktop due-task notifications, and notification center popover.
- **Backup & Danger Zone**: Full JSON workspace export/import plus self-service permanent account & cloud data deletion.

---

## 🎨 Themes & Notebook Design System

OneDesk ships **20 themes** powered by CSS custom properties and circular GPU **View Transitions** (`ThemeContext.jsx`):

| Style | Available Themes |
| :--- | :--- |
| **Core** | `Midnight` (default dark), `Daylight` (light) |
| **Bright Pastel Light** | `Sky Mint`, `Peach Bloom`, `Cotton Candy`, `Sunny Citrus`, `Matcha Frost`, `Pearl Rose`, `Aurora Ice` |
| **Matching Dark** | `Sky Mint Dark`, `Peach Bloom Dark`, `Cotton Candy Dark`, `Sunny Citrus Dark`, `Matcha Frost Dark`, `Pearl Rose Dark`, `Aurora Ice Dark` |
| **Seasonal Snowfall** | `Christmas` (light frost & crimson), `Christmas Dark` (evergreen night) — with twinkling top fairy lights, snow-capped buttons/docks/avatars, and cursor-repelling snowfall |
| **Notebook Stationery** | `Notebook Light` (warm ruled paper), `Notebook Dark` (amber-on-charcoal ruled paper) |

<details>
<summary>Notebook stationery CSS utilities (<code>src/index.css</code>)</summary>

| Element | Class / Utility | Description |
| :--- | :--- | :--- |
| **Ruled Paper** | `.nb-page-bg`, `.nb-ruled` | Continuous 28px horizontal lines with vertical graph grid and dot matrix |
| **Red Margin** | `.nb-margin` | Vertical left margin rule adapting cleanly from desktop to mobile |
| **Wire Binder** | `.nb-wire-binder`, `.nb-wire-ring` | Spiral ring coils with metallic highlights |
| **Bookmark & Clips** | `.nb-ribbon-bookmark`, `.nb-paperclip` | Top bookmark ribbon and paperclip accents |
| **Brass Corners** | `.nb-brass-corner` | Corner protectors on notebook cards and modals |
| **Washi Tape & Stamps** | `.nb-washi`, `.nb-stamp` | Decorative tape pins and monospace angled ink stamps |
| **Handwriting Font** | `.nb-hand`, `font-handwriting` | Cursive typography via `Caveat` |

</details>

---

## 🛠️ Technology Stack

- **Core**: [React 19](https://react.dev/) + [Vite 8](https://vite.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/vite`) + Custom Theme & Notebook Tokens
- **Routing**: [React Router v7](https://reactrouter.com/) (`react-router-dom`)
- **Backend & Sync**: [Firebase 12](https://firebase.google.com/) (Authentication & Firestore) + LocalStorage Persistence
- **Ambient WebGL**: [OGL](https://github.com/oframe/ogl) (`GhostFibers` background shader canvas)
- **Charts & Icons**: [Recharts](https://recharts.org/) & [Lucide React](https://lucide.dev/)
- **Linting**: [Oxlint](https://oxc.rs/)
- **Typography**: Plus Jakarta Sans, Newsreader, JetBrains Mono, Caveat

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** `v18+` recommended
- **npm**

### Installation & Scripts

```bash
# 1. Clone the repository
git clone https://github.com/RajRishabh15/OneDesk.git
cd OneDesk

# 2. Install dependencies
npm install

# 3. Start local dev server (http://localhost:5173)
npm run dev

# 4. Lint & build for production
npm run lint
npm run build
npm run preview
```

---

## ⌨️ Keyboard Shortcuts

| Key Chord / Shortcut | Action |
| :--- | :--- |
| `Ctrl` + `K` or `⌘` + `K` | Open **Global Search** |
| `g` then `d` | Jump to **Dashboard** (`/`) |
| `g` then `t` | Jump to **Tasks** (`/tasks`) |
| `g` then `n` | Jump to **Notes** (`/notes`) |
| `g` then `c` | Jump to **Calendar** (`/calendar`) |
| `g` then `s` | Jump to **Settings** (`/settings`) |
| `Escape` | Close active modals, search, and dropdowns |

---

## 📁 Project Structure

```text
lifeos/
├── public/                     # Favicon & SVG icon sprites
├── src/
│   ├── components/             # Shared UI & interactive overlays
│   │   ├── AppLayout.jsx           # App shell, mobile page-swipe nav & shortcuts
│   │   ├── TopNavPill.jsx          # Top bar, search palette, notifications & mobile dock
│   │   ├── SlidingHighlight.jsx    # Spring + liquid squish tab/dock indicator & finger scrub
│   │   ├── OdeeBuddy.jsx           # Living companion orb, greetings, mood sounds & mobile sheet
│   │   ├── OdeePointerOverlay.jsx  # Animated SVG tour arrows & element spotlights
│   │   ├── OdeeWelcomeModal.jsx    # Interactive Odee intro showcase
│   │   ├── Modal.jsx               # Theme-adaptive modal container (.overlay-backdrop)
│   │   ├── TaskCard.jsx            # Task row/Kanban card with touch actions
│   │   ├── NoteCard.jsx            # Note card with inline clickable checklists
│   │   ├── CustomDatePicker.jsx    # Responsive calendar picker
│   │   ├── CustomTimePicker.jsx    # Responsive time picker
│   │   ├── CustomSelect.jsx        # Theme-adaptive select menu
│   │   ├── ChristmasSnowfall.jsx   # Cursor-repelling snowfall & button snow collection
│   │   ├── ChristmasLights.jsx     # Twinkling top fairy lights for Christmas themes
│   │   ├── GhostFibers.jsx         # WebGL ambient fiber background
│   │   ├── HowToPlayModal.jsx      # Arcade tutorial dialog
│   │   └── *Announcement.jsx       # Fun Zone & Notebook intro toasts
│   ├── pages/                  # Route views
│   │   ├── Landing.jsx             # Interactive stationery showcase landing page
│   │   ├── Login.jsx               # Sign-in, App Info popover & password reset modal
│   │   ├── Signup.jsx              # Account registration
│   │   ├── Dashboard.jsx           # Focus dashboard & quick scratchpad
│   │   ├── Tasks.jsx               # List & drag-and-drop Kanban tasks
│   │   ├── Notes.jsx               # Templates, checklists & Markdown notes vault
│   │   ├── Calendar.jsx            # Day, Agenda, Week & Month planner
│   │   ├── FunZone.jsx             # Arcade hub & personal best stats
│   │   ├── BubblePopGame.jsx       # Zen Bubble Pop with stopwatch
│   │   ├── OneStrokePathGame.jsx   # One-Stroke Path puzzle game
│   │   ├── EchoGridGame.jsx        # Echo Grid pattern memory game
│   │   ├── ReactionSpeedGame.jsx   # Reaction Speed reflex challenge
│   │   ├── Settings.jsx            # Account, quotes toggle, PWA install, App Info & What's New
│   │   ├── Appearance.jsx          # 20-theme gallery & sensory FX controls
│   │   └── OdeeSettings.jsx        # Buddy rename, pastel palettes, mood, tag & size adjuster
│   ├── context/                # Auth, Theme, Data & Settings React providers
│   ├── utils/                  # odeeAgent, odeeThemes, searchEngine, festivals, pwaInstall & storage
│   ├── lib/firebase.js         # Firebase initialization
│   ├── index.css               # Core theme tokens, keyframes, overlays & notebook utilities
│   ├── App.jsx                 # Route definitions
│   └── main.jsx                # React root mount
├── package.json
└── vite.config.js
```

---

## 📄 License

This project is licensed under the MIT License — see the repository for full details.

<div align="center">
  <sub>Crafted by Rishabh Raj · OneDesk v5.1 · Build #OD-5.1-1</sub>
</div>
