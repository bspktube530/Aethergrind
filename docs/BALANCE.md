# Balance
All numbers live in `www/js/data/`. Change them there.

- XP curve: old-school style (level 2 = 83, level 10 = 1154), in `systems/progression.js`.
- Hit chance: with attack roll A and defence roll D: if A > D, `1 - (D+2)/(2(A+1))`, else `A/(2(D+1))`.
  - Player A = (level + 8) × (weapon accuracy + 40). Level is Attack, Ranged or Magic.
  - Player D = (Defence + 8) × (armour bonus + 40).
  - Monster D = (defence + 8) × 48. Monster A = (accuracy + 8) × 64.
- Player max hit = floor(3 + level × 0.3 + weapon power × 0.4). Level is Strength, Ranged or Magic.
- Max HP = 27 + 3 × Hitpoints level.
- XP per damage: melee 3 Attack + 3 Strength; ranged 6; magic 6; always 2 Hitpoints + 1.5 Defence.
- Loot: every drop row is rolled separately. The three Broodmother weapons are 1% each, about 2.97% to see at least one per kill. No pity system.

The boss is tuned so that a new character loses, iron gear plus dodging wins comfortably, and standing still needs roughly level 17. Check with `npm run balance`.
