# Aethergrind

A side-view fantasy RPG of combat, skilling and loot. Three areas, three combat styles, eleven skills, and a Broodmother with three rare weapons.

## Install on Android
1. Open the repository on GitHub and go to **Actions → Build Android APK**.
2. Open the newest run with a green tick (or press **Run workflow** first).
3. Under **Artifacts**, download `aethergrind-apk`. You need to be signed in to GitHub.
4. Unzip it and open the `.apk` on your phone. Allow "install unknown apps" for your browser or file manager when asked.

Newer builds install over older ones and keep your save. Uninstalling the app deletes the save.

## Play in a browser
    npm start      # then open http://localhost:8080   (needs Node 20+, no install step)

To host it, enable **Settings → Pages → Source: GitHub Actions** and run **Deploy browser version**. Pages for a private repository needs a paid GitHub plan.

## Controls
Tap the ground to walk; tap a monster, resource, person or signpost to use it. Tap **DODGE** when the Broodmother winds up.
Keyboard: arrows move, `I` bag, `E` gear, `K` skills, `Q` quests, `B` bestiary, `F` eat, Space dodge, Esc close.

## Saves
Stored on the device (IndexedDB, mirrored to localStorage). Saved after actions, every few seconds, and when the app is backgrounded. No cloud sync: use **Menu → Export save** to move progress. Browser and APK saves are separate.

## Development
    npm test          # game-logic tests
    npm run balance   # simulated boss fights

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/BALANCE.md](docs/BALANCE.md) and [docs/ASSETS.md](docs/ASSETS.md).

## Not done yet
- Not tested on a physical phone or emulator.
- No offline gains while the app is closed. Idle play (auto-gather, auto-hunt) runs while it is open.
- No bank, potion brewing or smithing.
