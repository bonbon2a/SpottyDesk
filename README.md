# SpottyDesk 🎛️📟

SpottyDesk is a premium, custom-tailored **Spotify Now Playing Dashboard & PC Hardware Telemetry Monitor** designed to run on a dedicated auxiliary display (optimized for 16:9 landscape aspect ratio screens and fully compatible with all mobile devices and web viewports).

Built on a **liquid-glass glassmorphism aesthetic**, it operates with a pure AMOLED black backdrop to optimize energy savings, eliminate screen glare, and present a sleek companion dashboard on your desk.

## 📱 Interface Screenshots
| Home Screen | Spotify Controller |
| :---: | :---: |
| ![Home Screen](src/assets/home_screen.png) | ![Spotify Player](src/assets/spotify_screen.png) |

| Stream Deck Panel | Performance Telemetry |
| :---: | :---: |
| ![Stream Deck](src/assets/streamdeck_screen.png) | ![Performance Monitor](src/assets/performance_screen.png) |

| System Controls & Settings |
| :---: |
| ![System Controls](src/assets/system_screen.png) |

---

## ✨ Features

### 🎵 Premium Spotify Controller
- **Seamless Infinite Marquee**: Dynamic text scrolling for long track names and artist lists. If a title overflows, it loops smoothly from right to left with custom flex gaps, remaining static if it fits.
- **Vertical Pop-up Volume Slider**: Replaced space-consuming horizontal bars with an iOS-style vertical pop-up volume slider. It responds to vertical dragging and auto-dismisses when clicking outside.
- **Spotify Connect Device Selector**: Transmit, sync, and switch active playback outputs (PC, Phone, Smart Speakers) on the fly via a glassmorphic selector panel.
- **Like (Heart) Toggle**: Syncs instantly with your Spotify library to add or remove tracks from your Liked Songs.
- **Queue Skipping Fix**: Integrates a sequential skipping controller (`playQueueIndex`) that skips through the sidebar queue without destroying active playlist/album context or generating duplicate "ghost" tracks.
- **Tactile Gesture Controls**: Double-tap the album art to play/pause, or swipe left/right across the cover to skip/previous tracks.

### ⏰ Main Screen Digital Clock & Greetings
- **Dynamic Digital Clock**: Premium tabular-nums clock layout showing hours, minutes, and seconds dynamically alongside full localization dates.
- **Custom Greetings**: Time-of-day contextual greetings ("Good Morning", "Good Evening", etc.) displayed above the clock.
- **Spotify Quick Launcher**: Sleek interactive now-playing widget underneath the clock allowing users to tap to immediately open Spotify player details.

### 🎛️ Stream Deck Shortcuts Control Panel (Customizable Actions)
- **Keystroke / SendKeys Simulations**: Configure shortcut buttons to simulate keyboard keypresses (e.g. `Ctrl+C`, `Alt+F4`, etc.) on the PC.
- **Console Command Execution**: Run local terminal commands (like launching applications or script paths) with a single tap.
- **Media Controls Mapping**: Trigger virtual media key codes (Play/Pause, Volume Up/Down, Mute) directly on the host computer.
- **URL Launcher**: Instantly open preset web links in the PC's default browser.
- **Interactive Grid System**: Custom 5x4 grid editable directly on the client with name tags, custom Lucide icons, and gradient colors.

### 🔌 System Power Management (Remote Power Controls)
- **Computer Shutdown / Restart**: Shut down or restart your computer remotely.
- **Lock Station / Sleep Mode**: Put the host PC to sleep or lock the screen directly from your secondary desk display.

### 🖥️ Real-time PC Hardware Telemetry
- Monitors your machine's system status via a lightweight local polling backend.
- Displays:
  - **CPU Utilization %** and **CPU Temperature (°C)**
  - **GPU Utilization %** and **GPU Temperature (°C)**
  - **RAM Memory Load %**

### 🎨 Design & Aesthetics
- **Vanishing Color Gradient**: Implemented a dual-layer crossfading radial background gradient centered directly behind the cover art.
- **CORS Border Color Extraction**: Uses an offscreen HTML5 canvas to sample the actual edge pixels of the album cover art and generate a matching HSL ambient backdrop that fades seamlessly into pure black (or slate in light mode).
- **AMOLED Friendly**: Uses a `#000000` base color to prevent screen burn-in and save energy on mobile displays.
- **Enlarged Touch Targets**: Every button and slider is scaled up and spaced out to ensure fluid, mis-tap-free finger controls.

### ⚙️ Client Preferences & Old Device Optimizations
- **Theme Selection (Dark / Light)**: Easily switch between a premium AMOLED dark theme and a clean light theme directly from the settings panel.
- **Language Support**: Localized interface supporting both **English** and **Türkçe**.
- **Low Performance Mode**: Built-in optimization toggle for older or low-resource devices (e.g., 10-year-old Android displays) that:
  - Disables floating background blobs and animations.
  - Removes GPU-intensive backdrop blurs (`backdrop-filter`) and simplifies complex box-shadows.
  - Increases the data polling interval from `1.5s` to `4s` to reduce render cycles and CPU usage.

---

## 🛠️ Tech Stack
- **Frontend**: React, Vite, Lucide React (Icons), `@vitejs/plugin-legacy` (for ES5 polyfill compatibility on Chrome 50+ / older Android WebViews)
- **Styling**: TailwindCSS, CSS Variables, Hardware-Accelerated CSS Keyframes
- **Backend (API Server)**: Node.js (Express), Spotify Web API (Implicit Grant OAuth flow)

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** installed on your host computer.
- A **Spotify Developer Account** to set up credentials.

### 2. Installation
Clone the repository:
```bash
git clone https://github.com/bonbon2a/SpottyDesk.git
cd SpottyDesk
```

Install dependencies:
```bash
npm install
```

### 3. Running Locally

You can launch the dashboard using the specialized startup launcher or by starting the Node.js backend server directly.

#### Option A: Quick Launcher (Supports Auto-Detection, Wireless ADB & Standalone Web)
Double-click `start.ps1` or run it via PowerShell:
```powershell
./start.ps1
```
This launcher will:
- Auto-detect the PC's local Wi-Fi IP address.
- Check if ADB is available. If missing, it will gracefully run in **Standalone Web Mode** (zero Android dependency).
- If ADB is present and a device is connected wirelessly, it will connect via **Wireless ADB** and launch the Chrome immersive app pointing directly to the PC's local IP address.
- If a device is connected via USB, it will configure port forwarding automatically.

#### Option B: Server Only (Manual Start)
Start the local server (PC metrics provider + authorization gateway) directly:
```bash
node server.cjs
```
This will print your local and Wi-Fi access URLs (e.g. `http://192.168.1.100:8899`). Open this URL in **any web browser** (PC, iPhone, iPad, Android, Tablet, Smart TV) on the same Wi-Fi network.

---

### 4. 📺 Fullscreen Setup Guide
To make the dashboard look like a dedicated physical hardware component on your desk by hiding the browser's URL bar, status headers, and navigation chrome:

#### A. On iOS & iPadOS Devices (iPhone / iPad)
1. Open **Safari** on your iOS device and go to `http://<your-pc-ip>:8899`.
2. Tap the **Share** button (box with an upward arrow).
3. Scroll down and select **Add to Home Screen**.
4. Launch the app using the new **SpottyDesk** icon. It will open in native borderless standalone fullscreen mode!

#### B. On Android Devices
The dashboard is pre-configured with Mobile App (PWA) standalone tags:
1. Open **Chrome** on your phone and go to `http://<your-pc-ip>:8899` (or `http://localhost:8899` if using ADB reverse port forwarding).
2. Tap the Chrome menu button (three vertical dots in the top-right corner).
3. Select **Add to Home screen** (or **Install App**).
4. Launch the app using the new **SpottyDesk** icon on your home screen. It will load in **native standalone fullscreen mode** with zero browser bars!

#### C. On Windows (Secondary USB Display / Spacedesk)
If you are streaming the display to your phone as a Windows secondary monitor (using Spacedesk, SuperDisplay, etc.):
1. Drag your web browser window onto the auxiliary monitor.
2. Open `http://localhost:8899`.
3. Press **`F11`** on your keyboard to trigger borderless browser fullscreen.
4. *Optional*: Launch a borderless shortcut by running Chrome in App Mode from the command line:
   ```bash
   chrome.exe --app=http://localhost:8899
   ```

---

## 🔒 Security Note
Sensors and local authentication states are stored securely. Personal variables like `session.json` and environmental configs `.env` are strictly excluded from git tracking to prevent account token leakage.

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).
