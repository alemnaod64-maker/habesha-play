# Habesha Play — Audio & Tigrinya Voice Slot Guide

Drop your recorded Tigrinya audio files (`.mp3`, `.wav`, or `.ogg`) into the matching folders below, then set `"installed": true` for that slot in `/public/audio/manifest.json`.
No TypeScript or React game code changes are required.

## Folder Structure
- `public/audio/music/` — Background music themes (`habesha_main_theme.mp3`)
- `public/audio/ambience/` — Ambient loops (`highland_village.mp3`, `asmara_market.mp3`, `coffee_ceremony.mp3`)
- `public/audio/effects/` — Optional recorded UI/game sound effects overriding procedural Web Audio SFX
- `public/audio/tigrinya/welcome/` — Welcome greetings (`welcome_home.mp3`, `main_menu.mp3`)
- `public/audio/tigrinya/instructions/` — Visual tutorial voiceovers (`cards_intro.mp3`, `snake_intro.mp3`, `puzzle_intro.mp3`, `farming_intro.mp3`, `dama_intro.mp3`)
- `public/audio/tigrinya/missions/` — Daily mission voice announcements (`daily_mission.mp3`)
- `public/audio/tigrinya/achievements/` — Achievement & level-up voiceovers (`achievement_unlocked.mp3`, `level_up.mp3`)
- `public/audio/tigrinya/guide/` — AI Game Guide voice tips (`guide_tip.mp3`)

Until real recordings are added and marked `"installed": true` in `manifest.json`, Habesha Play uses original procedural Web Audio synthesis for sound effects/music and visual cue tones for voice slots without 404 requests or simulated human speech.
