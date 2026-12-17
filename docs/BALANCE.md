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
- Loot: every drop row is rolled separately. Monsters drop materials only. Broodmother: leg 5%, fang / eye / web 3% each, hide 75% (1-3). No pity system.
- Recipes are in `data/recipes.js`. Gear accuracy and power only count with a weapon of the same style.
- Gear score = defence + accuracy + power. Power level = equipped gear score + Attack and Strength (melee), Ranged, or Magic.

The boss is tuned so that a new character loses, iron gear plus dodging wins comfortably, and standing still needs roughly level 17. Check with `npm run balance`.

## Mana, abilities and reputation

- Max mana: 30 + 2 x Magic level + gear. Regeneration per second: 1 + 0.06 x Magic level + gear (four times faster in town).
- Ability damage is your normal maximum hit times the ability's multiplier, per hit, rolled between 70% and 100%. Abilities do not miss.
- Drop bonuses from reputation multiply the listed chance (+1% turns 40% into 40.4%).
- Gear score: defence + accuracy + power + a quarter of bonus mana.
