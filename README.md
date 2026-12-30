# Cosmic Escape

[Play in your browser](https://cosmic-escape-ten.vercel.app) · [Controls](#controls) · [Local setup](#local-setup) · [iOS](#ios) · [Android](#android)

Pilot Astra through a Veyr invasion. Break enemy formations, intercept fire aimed at civilian transports and recover the Helios key before the fleet reaches Earth.

Cosmic Escape is a single-player space shooter built with **Ionic Angular, TypeScript, Canvas 2D and Capacitor**. The same game simulation runs in the browser, the installable web app and the native mobile projects.

![Storm Front gameplay with Astra firing twin lasers over Jupiter and the hull, wave, score and weapon displays](docs/images/battle.png)

| Home | Campaign map | Voiced briefing | Endless |
| --- | --- | --- | --- |
| ![Astra above the mountains at launch](docs/images/home.png) | ![Chapter one mission cards](docs/images/campaign.png) | ![Elias Ward calls for help in First Contact](docs/images/briefing.png) | ![Astra fighting a Vanguard formation](docs/images/endless.png) |

*Screenshots from the production web build in WebKit.* [View the tablet layout](docs/images/tablet.png)

## Game modes

**Campaign** follows Astra across 15 missions. Tap through each voiced comic, review the objective and select **Start**. Clearing a mission unlocks the next. The campaign includes 14 medals worth a combined 3,500 XP.

| Chapter | Missions | Flight objectives |
| --- | ---: | --- |
| 01 · Broken Sky | 3 | Break the blockade, cover a transport and rescue stranded pilots. |
| 02 · Echoes of the Moon | 4 | Recover lunar files, fight drone patrols and expose the guardian with Pulse. |
| 03 · The Jupiter Intercept | 4 | Cross the storm, escort a tow and collect the Helios key fragments. |
| 04 · Last Light | 4 | Defend the transmitter, protect the last transport and disable the Helios core. |

**Endless · Operation Last Stand** puts Astra on convoy duty. Each formation cleared advances the level. Enemies gain armour, fire faster and dive more often. Every fifth level brings a carrier. Combine twin lasers and rapid fire, catch shields and collect repairs to keep flying.

**Classic survival** is available under **How to play**. Start with three lives, dodge asteroids and collect golden crystals. Survive three minutes to reach Event Horizon.

## Controls

| Action | Desktop | Phone or tablet |
| --- | --- | --- |
| Fly in combat | Arrow keys, WASD or drag | Slide in any direction or tilt |
| Fire | Line up below a target | Automatic while flying |
| Launch a rescue missile | Space | Tap **Missile** |
| Clear hostile fire when equipped | E | Tap **Pulse** |
| Pause | Escape | Tap **Pause** |
| Toggle fullscreen | F where supported | Use the fullscreen control when available |
| Steer in Classic | Left and right arrows | Tilt or hold either side |

Enable tilt in **Settings** and hold the device steady at launch. On iOS and supported browsers, choose **Use tilt this session** and allow motion access if prompted. Dragging overrides tilt until you lift your finger. Pause and resume to recalibrate. Touch controls work without motion permission.

## Install and play offline

1. Open the [web game](https://cosmic-escape-ten.vercel.app) online. Choose **Install game** where available. On iPhone or iPad, open Safari and choose **Share → Add to Home Screen**.
2. Launch the installed app online and wait for **Offline ready** before disconnecting.
3. Between flights, open **Settings → Install & updates → Check for updates**. Choose **Update and reload** when ready. Reloading ends an active flight.

Campaign progress, records and settings stay in local storage through Capacitor Preferences. There is no account or cross-device sync. Clearing site data or removing the app can erase saves. Paused flights live in memory.

## Local setup

Use Node.js 24 and npm. From a terminal, run

```sh
git clone https://github.com/divyalonare/Cosmic_Escape.git
cd Cosmic_Escape
npm ci
npm start -- --port 8100
```

Open [localhost:8100](http://localhost:8100/home). The development server provides live reload. To test offline play, serve the production build on localhost or HTTPS.

| Command | Purpose |
| --- | --- |
| `npm test` | Compile the game logic and run the Node test suite. |
| `npm run build` | Build into `www/` and generate the versioned offline worker through `scripts/build-offline.mjs`. |
| `npx serve -s www` | Preview the production build locally with route fallback. |

### Vercel

Import the repository with the project root as the working directory. [vercel.json](vercel.json) sets the install command to `npm ci`, runs `npm run build`, publishes `www/` and routes game URLs to the Angular entry point. After deploying, check a direct visit to `/campaign` and an offline reload.

## iOS

The Capacitor project targets iOS 16 and later. Use a Mac with Xcode and a signing team for device testing. After installing dependencies, run

```sh
npm run build
npx cap sync ios
npx cap open ios
```

1. Let Xcode resolve Swift packages. Select the **App** target and choose your team under **Signing & Capabilities**. Verify the bundle identifier `com.divyalonare.cosmicescape` is available to your team.
2. Select a connected iPhone or iPad and press **Run**. Repeat the build and sync commands after web changes.
3. Test tilt permission, touch fallback, haptics, safe areas and background pause on hardware before archiving.

The [motion permission](ios/App/App/Info.plist) explains tilt steering. The [privacy manifest](ios/App/App/PrivacyInfo.xcprivacy) declares the UserDefaults access used by [Capacitor Preferences](https://capacitorjs.com/docs/apis/preferences). Native builds bundle the game assets and receive updates through new native builds.

## Android

Use Android Studio with SDK 37 and JDK 21. The minimum Android API level is 26.

```sh
npm run build
npx cap sync android
npx cap open android
```

Wait for Gradle sync, select **app** and run on a connected device. For a test APK, build the debug variant in Android Studio. The standard output is `android/app/build/outputs/apk/debug/app-debug.apk`.

## How the game works

| Source | Responsibility |
| --- | --- |
| [Chapter definitions](src/app/game/chapters.ts) | Mission order, objectives and unlock rules. Use story order when adding missions because existing saves reference stable IDs. |
| [Campaign](src/app/campaign/) | Comic dialogue, mission selection, awards and saved progress. |
| [Combat simulation](src/app/game/assault.ts) | Enemy behaviour, weapons, collisions and victory conditions. |
| [Flight page](src/app/assault.ts) | Input, frame timing, pause handling and feedback. |
| [Rendering](src/app/assault-art.ts) | Draws actors on a transparent canvas over a separate [sky layer](src/app/flight-sky.ts). |
| [Classic engine](src/app/game/engine/game-engine.ts) | Survival rules, obstacles and collectibles. |
| [Services](src/app/services/) | Audio, settings, device feedback, storage and PWA updates. |

The sky fills the viewport while the flight area keeps consistent coordinates. The renderer caps background resolution and releases combat canvas buffers when leaving a flight. **Saver** targets 30 FPS, **Auto** and **Balanced** target 60, and **High** targets up to 120 on supported displays.

## Release checks

- Run the tests and production build. Complete a mission and reopen the app to verify unlocks and XP.
- Start Endless, collect a power-up, background the app and confirm that play waits for **Resume**.
- Check **How to play → Test Vibration** on hardware. Try dragging with motion permission denied.
- Test the installed web app offline, including a voiced briefing. Apply an update between runs and verify that progress survives.
