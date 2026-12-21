FLIPPLAYD - OFFICIAL LANDING PAGE (PRE-LAUNCH)
===============================================

FlipPlayd is an original user-generated gaming platform concept. This folder contains the complete first version of the FlipPlayd landing page: a static, offline-ready website built with HTML, CSS and JavaScript only.

HOW TO OPEN
-----------
1. Open this "FlipPlayd" folder.
2. Double-click "index.html". The site opens directly in your web browser.

No server, internet connection, install, account or API key is needed.
For the best experience, use a modern browser (Chrome, Edge, Firefox or Safari).


WHAT IS INCLUDED
----------------
FlipPlayd/
  index.html .......................... Complete landing page (all sections)
  assets/videos/flipplayd-trailer.mp4 . Original 38-second cinematic trailer (1920x1080, 24 fps, H.264 + AAC, ~12.4 MB)
  assets/images/ ...................... Optimized WebP key art, game covers, studio canvas, hero poster
  assets/characters/ .................. Original character art (Nova, Milo, Kiko, Zuri)
  assets/icons/ ....................... FlipPlayd logo mark + favicon (SVG)
  assets/fonts/ ....................... Self-hosted fonts (Bricolage Grotesque + Manrope, WOFF2)
  css/style.css ....................... All styles, animations and responsive layouts
  js/main.js .......................... All interactions (no libraries)
  README.txt .......................... This file


SECTIONS
--------
- Sticky navigation with smooth scrolling, scroll-spy highlighting and a full-screen mobile menu.
- Cinematic 16:9 video hero: the original trailer autoplays muted, loops and plays inline. Includes a trailer badge, headline, description, Play Now / Start Creating buttons, play/pause, sound toggle and a seek bar with pointer and keyboard controls.
- Featured Games: six demonstration entries (Adventure Islands, City Life, Tower Rush, Speed Legends, Build & Explore, Mystery Mansion) with genre filters, concept-preview modals and local favorites.
- Discover the Platform: PLAY, CREATE, CONNECT and CUSTOMIZE cards, each with its own illustration.
- FlipPlayd Studio: planned-feature promotion with an interactive concept editor (tools, inspector tabs, material swatches, logic switches) and an Explore Studio dialog. This is not a real editor.
- Characters: "MAKE IT YOURS." Four original block-style characters with outfit details, selectable cards, vibe chips and a swipeable mobile carousel.
- Community: friends, multiplayer, community creations and game discovery, plus a "Surprise me" random concept picker.
- Download: Windows, iPad, iPhone, Chromebook and Play in Browser. All are clearly marked "Coming Soon" with disabled buttons. No downloads are live.
- Footer: FlipPlayd logo, About, Discover Games, FlipPlayd Studio, Community, Support, Privacy, Terms and copyright.


WHAT IS REAL AND WHAT IS PLANNED
--------------------------------
This is a pre-launch showcase. There are no accounts, live games, online multiplayer features, downloads, purchases or cloud services.
- Log In / Sign Up open an honest "Accounts - Coming Soon" dialog. No details are requested, collected or sent.
- Game cards open demonstration concept previews. "Play" does not launch a game.
- FlipPlayd Studio is a planned feature. The editor on the page is an interactive preview only.
- App buttons are disabled and marked Coming Soon. There are no fake download links.
- Footer About / Support / Privacy / Terms open short information panels.
- Favorites are stored only in your browser (localStorage key: flipplayd:favorites:v1). Nothing leaves the device.


CONTROLS
--------
- Trailer: use the Play/Pause button, the Sound button and the progress bar. With the progress bar focused, Left/Right arrows seek by 2 seconds, Home jumps to the start and End jumps to the end.
- Modals: Escape, the close button or a click on the backdrop closes them. Tab focus stays inside the dialog.
- Mobile menu: Escape closes it. Tapping a link closes it and scrolls to the section.
- Studio preview: click the tool buttons, inspector tabs (arrow keys work on tabs), material swatches and logic switches to see the preview respond.


TRAILER FILE
------------
assets/videos/flipplayd-trailer.mp4 is a real H.264/AAC MP4: 38 seconds, 1920x1080, 24 fps, faststart, with an original synthesized soundtrack. It works offline.

If you replace it with a new trailer, keep the same filename and path and use an MP4 (H.264 video + AAC audio). If the new trailer has a different length, update the fallback duration (38) in js/main.js inside initHeroVideo.

Tip: a few minimal local web servers do not support HTTP Range requests, so seeking ahead may not work until the whole file has loaded. Opening index.html directly from disk, or using a normal static host, supports seeking.


OFFLINE / PRIVACY / CREDITS
---------------------------
- No frameworks. No CDNs. No external requests. No analytics. No cookies.
- Fonts, images, icons, styles and scripts are all stored locally.
- All artwork and the trailer were created originally for FlipPlayd. Game titles, player counts and characters are fictional demonstration content.
- Palette: Midnight Ink #070918, Volt Lime #C8FF4D, Coral #FF6B45, Iris Violet #8B7CFF, Cyan #3DE0FF, Cloud Cream #F3EFE4.


TROUBLESHOOTING
---------------
- If the trailer does not autoplay, your browser may block autoplay; press the Play button. The video always starts muted so autoplay is allowed.
- If fonts look different, make sure the assets/fonts folder was copied with the rest of the site.
- If favorites do not persist, your browser may be blocking local storage for local files. The page still works; favorites simply reset when the browser closes.

(c) 2026 FlipPlayd. Pre-launch concept. All rights reserved.
