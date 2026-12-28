# Cosmic Escape

Cosmic Escape is a portrait survival game built with Ionic Angular, TypeScript, Canvas 2D and Capacitor. The Android app bundles its artwork and audio for offline play. Records and settings stay on the current device.

## Play

Campaign opens Broken Sky. Survive for 20 seconds, rescue three blue pods in 32 seconds, then collect four crystals and intercept the violet beacon within 45 seconds. Each mission unlocks the next. The five achievements grant up to 600 XP once per device save. Campaign progress is separate from Endless records.

Open Endless or launch a mission and hold the phone comfortably in portrait for the three-second calibration. Tilt to steer, hold the left or right side of the screen, or use the arrow keys. Touch remains available if the device supplies no orientation readings. Higher tilt sensitivity means less movement is needed.

- Start with three lives. Damage triggers 1.5 seconds of protection.
- Earn 10 points per full second and 50 per crystal. Every 30 seconds the game advances a level, up to Event Horizon at three minutes.
- Shield blocks damage for 5 seconds. Magnet pulls nearby crystals for 8 seconds. Double Score boosts new points for 10 seconds. Slow Motion halves asteroid movement and spawning for 5 seconds. Extra Life restores one life up to three.
- Pause with the on-screen control, Escape or Android Back during flight. Leaving the foreground pauses play. Resume recalibrates and keeps your score, obstacles and active powers. Restart or Main menu discards the unfinished flight. A paused flight lives in memory and cannot survive process termination.
- A completed flight updates the local best score, highest level, longest survival and cumulative game and crystal counts. Share score opens the system share sheet where supported. Browser fallback copies the result or shows selectable text.
- Open Settings to change tilt, sensitivity, vibration, sound effects, music or animated starfield and engine trails. Restore defaults affects settings only. How to play includes a direct vibration test.

## Local development

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm start -- --port 8100
```

Open http://localhost:8100/home. The browser supports keyboard and touch controls. Use a physical Android device for real sensor, vibration and system UI checks.

```sh
npm test
npm run build
npx cap sync android
npx cap open android
```

The tests compile the engine into dist/tests and use the Node test runner. The production build writes www. Repeat the build and sync after editing web code or assets. Sync updates the native project without generating an APK.

## Android Studio

Open the android directory, allow Gradle sync to finish, and select the app module. Connect a phone with USB debugging enabled and use Run. For a debug APK, use the APK generation action in the Build menu. The default output is android/app/build/outputs/apk/debug/app-debug.apk. Install the application APK, not the androidTest package. Distribution requires a separate signed release.

### Device checks

1. Start offline. Check the icon, splash, portrait layout and audio. Test tilt and touch.
2. Pause during a power-up. Wait past its duration and resume. Confirm the timer and position were retained and the countdown recalibrates.
3. Minimize during countdown and gameplay. Return and confirm play waits for Resume. Check Back and the status bar when leaving the flight.
4. Change the settings, reopen the app and check persistence. Verify vibration during gameplay and with How to play.
5. End a flight, open the share sheet and cancel it. Replay and check that the completed score survives a restart. Check the project on a narrow screen and at higher levels.

## Code map

| Location | Responsibility |
| --- | --- |
| src/app/pages | Home, instructions, settings and game lifecycle |
| src/app/components | Sky, score display, pause menu and flight results |
| src/app/game/engine | Frame loop, rendering, collisions and spawning |
| src/app/game/entities | Player, asteroid, crystal and power-up models |
| src/app/game/game-config.ts | Difficulty, scoring and timing constants |
| src/app/services | Motion, vibration, audio, Preferences records and settings |
| src/assets/sounds/orbit.wav | Original instrumental loop bundled with the game |
| tests/game.cjs | Deterministic checks for game rules and replay |

Capacitor plugins include Motion, Haptics, Preferences, App, Screen Orientation, Status Bar and Share. Screen orientation and system bar behavior depend on the Android device and OS. No backend or account is needed.
