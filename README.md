# Aethergrind

A side-view fantasy RPG of combat, skilling and loot. Three areas, three combat styles, fourteen skills, a crafting workshop, and a Broodmother whose parts make rare weapons and armour.

## Install on Android
On your phone, signed in to GitHub in your browser, open:

**https://github.com/bspktube530/Aethergrind/releases/latest/download/aethergrind.apk**

Then open the downloaded file and allow "install unknown apps" if asked. Each push to `main` publishes a new build at the same link (give it about 3 minutes). Older builds are on the [Releases page](https://github.com/bspktube530/Aethergrind/releases).

Newer builds install over older ones and keep your save. Uninstalling the app deletes the save.

## Play in a browser
    npm start      # then open http://localhost:8080   (needs Node 20+, no install step)

To host it, enable **Settings → Pages → Source: GitHub Actions** and run **Deploy browser version**. Pages for a private repository needs a paid GitHub plan.

## Controls
**Map** (left edge) shows where each area lies. **Portal** returns you to town. Walk near a waypoint stone to unlock it, then teleport to it from the map while in Greyhaven.
The bottom half holds Items (equipment and bag), Skills, Quests, Bestiary and Menu; tap the open tab again to hide it. Hold a skill to see its exact XP.
Tap anywhere to walk. Only the symbols act: chat bubble or `!` (talk), crossed swords (fight), skill icon (gather), arrow (travel). Tap **DODGE** when the Broodmother winds up.
Keyboard: arrows move, `I` bag, `E` gear, `K` skills, `Q` quests, `B` bestiary, `M` map, `T` portal, `F` eat, Space dodge, Esc close.

## Saves
Stored on the device (IndexedDB, mirrored to localStorage). Saved after actions, every few seconds, and when the app is backgrounded. No cloud sync: use **Menu → Export save** to move progress. Browser and APK saves are separate.

## Development
    npm test          # game-logic tests
    npm run balance   # simulated boss fights

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/BALANCE.md](docs/BALANCE.md) and [docs/ASSETS.md](docs/ASSETS.md).

## Not done yet
- Not tested on a physical phone or emulator.
- No offline gains while the app is closed. Idle play (auto-gather, auto-hunt) runs while it is open.
- No bank or potion brewing.

## Quest board, reputation and stash

- The board in Greyhaven holds up to six random quests. Quests pay out by themselves. Emptied pins refill 30 minutes after the first one empties.
- Reputation is earned from quests, kills, gathering, cooking and crafting. Tiers raise drop rates, improve shop prices and unlock harder quests (`www/js/data/reputation.js`).
- The stash in Greyhaven stacks everything without limit. The Crafter uses materials from both bag and stash.

## Abilities and mana

Three trees of eleven abilities each (`www/js/data/abilities.js`). Points: one per 5 Magic levels, one per 5 Ranged levels, one per 10 combined Attack and Strength levels. Respec is free. Keys 1 to 4 cast from the bar.


## Ability trees
Each tree is a WoW-style grid (`row`/`col` in `data/abilities.js`). Passives (diamonds) sit between the active abilities and cost a point like anything else; with 78 nodes and about 19 points at level 99 you cannot learn everything.

## In-app updates
On Android the app checks the newest GitHub release a few seconds after starting (and from Settings > Check for updates). If a newer build exists it offers to download it and hands it to Android's installer; progress is kept. This needs the repository to be **public** (the app reads `releases/latest` without signing in). The native part lives in `android-plugin/` and is copied into the generated Android project by `scripts/android-prepare.js`; the build number comes from `www/js/version.js`, which CI overwrites.
