export type DungeonId =
  | 'trial-chambers'
  | 'nether-fortress'
  | 'bastion-remnant'
  | 'ancient-city'
  | 'ocean-monument'
  | 'woodland-mansion'
  | 'stronghold'
  | 'end-city'
  | 'monster-room';

export interface DungeonEntry {
  id: DungeonId;
  name: string;
  nameId: string;
  dimension: 'Overworld' | 'Underground' | 'The Nether' | 'The End';
  accent: string;
  danger: string;
  exclusiveTag: string;
  desc: string;
  terrainSummary: string;
  spawnerInfo: string;
  iconicLoot: string[];
  featuredMobs: string[];
  mobs: string[];
  arenaRoute: string | null;
  arenaLabel: string;
}

export const DUNGEON_ORDER: DungeonId[] = [
  'trial-chambers',
  'nether-fortress',
  'bastion-remnant',
  'ancient-city',
  'ocean-monument',
  'woodland-mansion',
  'stronghold',
  'end-city',
  'monster-room',
];

export const DUNGEON_DATA: Record<DungeonId, DungeonEntry> = {
  'trial-chambers': {
    id: 'trial-chambers',
    name: 'Trial Chambers',
    nameId: 'Trial Chambers',
    dimension: 'Underground',
    accent: '#38bdf8',
    danger: 'High',
    exclusiveTag: 'BREEZE',
    desc: 'Copper-and-tuff combat gauntlets packed with Trial Spawners that scale difficulty to party size and reward Trial Keys.',
    terrainSummary:
      'Oxidized copper grates, carved tuff bricks, flickering Copper Bulbs, flaming Trial Spawners & locked Vaults.',
    spawnerInfo:
      'Trial Spawners summon waves of Breeze, Bogged, Strays & melee mobs — drink Ominous Bottle for Ominous Trials!',
    iconicLoot: ['Heavy Core (Mace)', 'Breeze Rod', 'Trial & Ominous Keys', 'Wind Burst Book'],
    featuredMobs: ['breeze', 'bogged', 'stray'],
    mobs: [
      'breeze',
      'bogged',
      'stray',
      'skeleton',
      'zombie',
      'husk',
      'spider',
      'cave-spider',
      'slime',
      'silverfish',
    ],
    arenaRoute: '/mob/breeze/pov',
    arenaLabel: 'PLAY BREEZE 3D POV (TRIAL)',
  },
  'nether-fortress': {
    id: 'nether-fortress',
    name: 'Nether Fortress',
    nameId: 'Nether Fortress',
    dimension: 'The Nether',
    accent: '#f97316',
    danger: 'High',
    exclusiveTag: 'BLAZE & WITHER SKELETON',
    desc: 'Towering dark Nether Brick bridges suspended over lava seas — the essential progression dungeon for Blaze Rods & Wither Skulls.',
    terrainSummary:
      'Dark Nether Brick colonnades, fenced balconies above lava oceans, flaming Blaze Spawner staircases & Nether Wart farms.',
    spawnerInfo:
      'Dedicated Blaze Spawner platforms plus wide crossroads where tall Wither Skeletons patrol in packs.',
    iconicLoot: ['Blaze Rod', 'Wither Skeleton Skull', 'Nether Wart', 'Rib Armor Trim'],
    featuredMobs: ['blaze', 'wither-skeleton', 'magma-cube'],
    mobs: ['blaze', 'wither-skeleton', 'skeleton', 'zombified-piglin', 'magma-cube'],
    arenaRoute: '/mob/wither-skeleton/meet',
    arenaLabel: 'PLAY 3D NETHER ARENA',
  },
  'bastion-remnant': {
    id: 'bastion-remnant',
    name: 'Bastion Remnant',
    nameId: 'Bastion Remnant',
    dimension: 'The Nether',
    accent: '#facc15',
    danger: 'Extreme',
    exclusiveTag: 'PIGLIN BRUTE',
    desc: 'Ruined blackstone fortresses overflowing with Gold Blocks — fiercely guarded by axe-wielding Piglin Brutes who ignore Gold Armor.',
    terrainSummary:
      'Cracked Polished Blackstone, shimmering Gilded Blackstone walls, Treasure Room lava pits & stacked Gold Block vaults.',
    spawnerInfo:
      'Piglin Brutes attack on sight regardless of gold armor; opening any chest enrages every nearby Piglin instantly.',
    iconicLoot: ['Netherite Upgrade Template', 'Gold Blocks', 'Pigstep Music Disc', 'Snout Banner'],
    featuredMobs: ['piglin-brute', 'piglin', 'hoglin'],
    mobs: ['piglin-brute', 'piglin', 'hoglin', 'magma-cube'],
    arenaRoute: '/mob/piglin-brute/pov',
    arenaLabel: 'PLAY PIGLIN BRUTE 3D POV',
  },
  'ancient-city': {
    id: 'ancient-city',
    name: 'Ancient City',
    nameId: 'Ancient City',
    dimension: 'Underground',
    accent: '#2dd4bf',
    danger: 'Extreme',
    exclusiveTag: 'WARDEN',
    desc: 'Colossal subterranean deepslate metropolis overtaken by bioluminescent Sculk — one noisy footstep awakens the 500-HP blind Warden.',
    terrainSummary:
      'Monumental deepslate portal frame, blue wool stealth corridors, Soul Lanterns, Sculk Sensors & pulsing Sculk Shriekers.',
    spawnerInfo:
      'Zero regular hostile mobs spawn here — ONLY the blind Warden emerges when a Sculk Shrieker is triggered 4 times!',
    iconicLoot: ['Echo Shard', 'Swift Sneak III', 'Disc Fragment 5', 'Silence Armor Trim'],
    featuredMobs: ['warden'],
    mobs: ['warden'],
    arenaRoute: '/arena/cave',
    arenaLabel: 'ENTER 3D DEEP DARK CAVE',
  },
  'ocean-monument': {
    id: 'ocean-monument',
    name: 'Ocean Monument',
    nameId: 'Ocean Monument',
    dimension: 'Overworld',
    accent: '#22d3ee',
    danger: 'High',
    exclusiveTag: 'ELDER GUARDIAN',
    desc: 'Submerged Prismarine maze patrolled by laser-firing Guardians and three Elder Guardian mini-bosses inflicting Mining Fatigue III.',
    terrainSummary:
      'Turquoise Prismarine bricks, glowing Sea Lantern hallways, wet Sponge rooms & a hidden 8-block Gold core underwater.',
    spawnerInfo:
      'Three Elder Guardians guard the top and wing chambers while laser-charging Guardians continuously patrol around the monument.',
    iconicLoot: ['Wet Sponge', '8 Gold Blocks', 'Prismarine Shards', 'Tide Armor Trim'],
    featuredMobs: ['elder-guardian', 'guardian', 'squid'],
    mobs: ['elder-guardian', 'guardian', 'squid'],
    arenaRoute: '/mob/drowned/meet',
    arenaLabel: 'PLAY 3D OCEAN ARENA',
  },
  'woodland-mansion': {
    id: 'woodland-mansion',
    name: 'Woodland Mansion',
    nameId: 'Woodland Mansion',
    dimension: 'Overworld',
    accent: '#a78bfa',
    danger: 'High',
    exclusiveTag: 'EVOKER & ALLAY',
    desc: 'Massive three-story Dark Oak stronghold inhabited by Illagers, spellcasting Evokers, and captive Allays waiting to be rescued.',
    terrainSummary:
      'Dark Oak timber halls, crimson carpeted staircases, secret attic libraries, cobblestone prison cells & torchlit altars.',
    spawnerInfo:
      'Home to axe-charging Vindicators and spell-casting Evokers who summon flying Vexes through walls.',
    iconicLoot: ['Totem of Undying', 'Rescued Allays', 'Vex Armor Trim', 'Diamond Hoe'],
    featuredMobs: ['evoker', 'vindicator', 'vex', 'allay'],
    mobs: ['evoker', 'vindicator', 'vex', 'allay', 'witch', 'spider'],
    arenaRoute: '/mob/evoker/pov',
    arenaLabel: 'PLAY EVOKER 3D POV',
  },
  stronghold: {
    id: 'stronghold',
    name: 'Stronghold',
    nameId: 'Stronghold',
    dimension: 'Underground',
    accent: '#84cc16',
    danger: 'Medium–High',
    exclusiveTag: 'END PORTAL & SILVERFISH',
    desc: 'Labyrinthine underground Stone Brick fortress housing massive multi-level libraries and the ancient End Portal Room.',
    terrainSummary:
      'Mossy & cracked Stone Brick hallways, iron-barred prison cells, spiderweb libraries & the lava-lit End Portal Frame.',
    spawnerInfo:
      'A Silverfish Spawner guards the End Portal steps, and Infested Stone Bricks shatter into swarming Silverfish when attacked.',
    iconicLoot: ['End Portal Access', 'Library Bookshelves', 'Eye Armor Trim', 'Ender Pearls'],
    featuredMobs: ['silverfish', 'skeleton', 'enderman'],
    mobs: ['silverfish', 'skeleton', 'zombie', 'creeper', 'spider', 'enderman'],
    arenaRoute: '/mob/silverfish/pov',
    arenaLabel: 'PLAY SILVERFISH 3D POV',
  },
  'end-city': {
    id: 'end-city',
    name: 'End City & Ship',
    nameId: 'End City & Ship',
    dimension: 'The End',
    accent: '#d946ef',
    danger: 'High',
    exclusiveTag: 'SHULKER',
    desc: 'Gravity-defying Purpur skyscrapers across the Outer End Islands, guarded by levitation-shooting Shulkers protecting the Elytra.',
    terrainSummary:
      'Lavender Purpur towers, End Stone Brick bridges, glowing End Rods, magenta banners & floating End Ships.',
    spawnerInfo:
      'Shulkers cling to walls and ceilings, firing homing Levitation bullets that can drop careless raiders into the Void.',
    iconicLoot: ['Elytra Wings', 'Shulker Shells', 'Dragon Head', 'Spire Armor Trim'],
    featuredMobs: ['shulker', 'enderman'],
    mobs: ['shulker', 'enderman'],
    arenaRoute: '/mob/enderman/meet',
    arenaLabel: 'PLAY 3D END ARENA',
  },
  'monster-room': {
    id: 'monster-room',
    name: 'Monster Room & Mineshaft',
    nameId: 'Dungeon Spawner & Mineshaft',
    dimension: 'Underground',
    accent: '#a3e635',
    danger: 'Medium',
    exclusiveTag: 'CAVE SPIDER SPAWNER',
    desc: 'Classic mossy cobblestone Monster Spawner chambers and cobweb-choked Abandoned Mineshafts crisscrossing deep underground.',
    terrainSummary:
      'Mossy cobblestone cube room, flaming Mob Spawner cage, oak Mineshaft support beams, minecart rails & sticky cobwebs.',
    spawnerInfo:
      'Light up the Mob Spawner with Torches immediately — Mineshafts hide venomous Cave Spider Spawners behind thick cobwebs!',
    iconicLoot: ['Enchanted Golden Apple', 'Name Tag', 'Saddle', 'Minecart Loot Chests'],
    featuredMobs: ['cave-spider', 'zombie', 'creeper'],
    mobs: ['cave-spider', 'zombie', 'skeleton', 'spider', 'creeper', 'bat'],
    arenaRoute: '/arena/cave',
    arenaLabel: 'ENTER 3D CAVE ARENA',
  },
};
