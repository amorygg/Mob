import zombieData from './zombie.json';
import skeletonData from './skeleton.json';
import creeperData from './creeper.json';
import endermanData from './enderman.json';
import { VARIANT_MOB_DATA, MobBookData } from './variants';
import { FRIENDLY_MOB_DATA, FRIENDLY_QUIZ_DATA } from './friendlyMobs';
import { WIKI_MOBS, WIKI_MOB_MAP, WikiMobEntry } from './wikiMobs';

export type MobCategory = 'hostile' | 'neutral' | 'passive' | 'boss';
export type MobDimension = 'overworld' | 'nether' | 'end';
export type MobFamily = 'zombie' | 'skeleton' | 'village' | 'standalone';
export type MobBiome =
  | 'plains-village'
  | 'forest-taiga'
  | 'jungle'
  | 'savanna-badlands'
  | 'desert'
  | 'ocean-river'
  | 'snowy-tundra'
  | 'swamp'
  | 'caves-deep-dark'
  | 'nether'
  | 'end';

export const BIOME_INFO: Record<
  MobBiome,
  { name: string; nameId: string; accent: string; danger: string; desc: string }
> = {
  'plains-village': {
    name: 'Plains & Villages',
    nameId: 'Dataran & Desa',
    accent: '#4ade80',
    danger: 'Low–Medium',
    desc: 'Open grasslands, trading villages, outposts, and moonlit raids',
  },
  'forest-taiga': {
    name: 'Forest, Taiga & Pale Garden',
    nameId: 'Hutan, Taiga & Pale Garden',
    accent: '#86efac',
    danger: 'Medium',
    desc: 'Wooded groves, Woodland Mansions, Foxes, Wolves, Bees, and the Creaking',
  },
  jungle: {
    name: 'Jungle & Bamboo',
    nameId: 'Hutan Rimba & Bambu',
    accent: '#22c55e',
    danger: 'Low',
    desc: 'Lush tropical canopies home to Pandas, Parrots, and shy Ocelots',
  },
  'savanna-badlands': {
    name: 'Savanna & Badlands',
    nameId: 'Sabana & Badlands',
    accent: '#f59e0b',
    danger: 'Low',
    desc: 'Warm acacia plateaus and red terracotta cliffs with Armadillos & Llamas',
  },
  desert: {
    name: 'Desert',
    nameId: 'Gurun Pasir',
    accent: '#eab308',
    danger: 'Medium',
    desc: 'Sun-scorched dunes patrolled by sunproof Husks & 2-rider Camels',
  },
  'ocean-river': {
    name: 'Ocean, Rivers & Beaches',
    nameId: 'Laut, Sungai & Pantai',
    accent: '#2dd4bf',
    danger: 'Medium–High',
    desc: 'Coral reefs, Ocean Monuments, Dolphins, Guardians, Drowned, & Sniffers',
  },
  'snowy-tundra': {
    name: 'Snowy & Mountains',
    nameId: 'Salju & Pegunungan',
    accent: '#7dd3fc',
    danger: 'Medium',
    desc: 'Jagged icy peaks with leaping Goats, Polar Bears, Strays, & Snow Golems',
  },
  swamp: {
    name: 'Swamp & Mushroom',
    nameId: 'Rawa & Pulau Jamur',
    accent: '#a3e635',
    danger: 'Medium',
    desc: 'Mossy marshes, Witch Huts, Frogs, Slimes, Bogged, Cats, & Mooshrooms',
  },
  'caves-deep-dark': {
    name: 'Caves, Deep Dark & Trials',
    nameId: 'Gua, Deep Dark & Trial',
    accent: '#38bdf8',
    danger: 'Extreme',
    desc: 'Lush Caves, Trial Chambers, Ancient Cities — Axolotls, Breeze, & the 500-HP Warden',
  },
  nether: {
    name: 'The Nether',
    nameId: 'Nether',
    accent: '#f87171',
    danger: 'High–Boss',
    desc: 'Lava oceans, Fortresses, & Bastions — Blazes, Ghasts, Piglins, Striders, & the Wither',
  },
  end: {
    name: 'The End',
    nameId: 'The End',
    accent: '#c084fc',
    danger: 'Boss',
    desc: 'Obsidian pillars & End Cities — Endermen, Shulkers, Endermites, & the Ender Dragon',
  },
};

export const BIOME_ORDER: MobBiome[] = [
  'plains-village',
  'forest-taiga',
  'jungle',
  'savanna-badlands',
  'desert',
  'ocean-river',
  'snowy-tundra',
  'swamp',
  'caves-deep-dark',
  'nether',
  'end',
];

export interface MobCatalogEntry {
  id: string;
  name: string;
  nameId: string;
  category: MobCategory;
  family: MobFamily;
  isVariant?: boolean;
  parentId?: 'zombie' | 'skeleton';
  subCategory: string;
  dimension: MobDimension;
  primaryBiome: MobBiome;
  biomes: MobBiome[];
  status: 'playable' | 'coming_soon';
  hasArena?: boolean; // true for the 16 flagship POV/Meet 3D arena mobs
  accent: string;
  tagline: string;
  taglineId: string;
  modes: ('book' | 'pov' | 'meet' | 'siege')[];
  health: number;
  highlightStat: string;
}

export type FriendlyMobId = 'villager' | 'iron-golem' | 'pig' | 'cow' | 'cat' | 'wolf';

export type FlagshipMobId =
  | 'zombie'
  | 'drowned'
  | 'husk'
  | 'zombie-villager'
  | 'skeleton'
  | 'stray'
  | 'wither-skeleton'
  | 'bogged'
  | 'creeper'
  | 'enderman'
  | FriendlyMobId;

export type PlayableMobId = string;

const CORE_MOB_DATA: Record<FlagshipMobId, MobBookData> = {
  zombie: zombieData,
  drowned: VARIANT_MOB_DATA.drowned,
  husk: VARIANT_MOB_DATA.husk,
  'zombie-villager': VARIANT_MOB_DATA['zombie-villager'],
  skeleton: skeletonData,
  stray: VARIANT_MOB_DATA.stray,
  'wither-skeleton': VARIANT_MOB_DATA['wither-skeleton'],
  bogged: VARIANT_MOB_DATA.bogged,
  creeper: creeperData,
  enderman: endermanData,
  villager: FRIENDLY_MOB_DATA.villager,
  'iron-golem': FRIENDLY_MOB_DATA['iron-golem'],
  pig: FRIENDLY_MOB_DATA.pig,
  cow: FRIENDLY_MOB_DATA.cow,
  cat: FRIENDLY_MOB_DATA.cat,
  wolf: FRIENDLY_MOB_DATA.wolf,
};

// Unified encyclopedia map for ALL 65 mobs!
export const PLAYABLE_MOB_DATA: Record<string, MobBookData> = {
  ...CORE_MOB_DATA,
  ...WIKI_MOB_MAP,
};

export const QUIZ_MOBS = {
  zombie: zombieData,
  skeleton: skeletonData,
  creeper: creeperData,
  enderman: endermanData,
  friendly: FRIENDLY_QUIZ_DATA,
} as const;

export type QuizMobId = keyof typeof QUIZ_MOBS;

export const ALL_FACTS = Object.values(PLAYABLE_MOB_DATA).flatMap((m) => m.funFacts);

export const ZOMBIE_FAMILY_IDS: FlagshipMobId[] = ['zombie', 'drowned', 'husk', 'zombie-villager'];
export const SKELETON_FAMILY_IDS: FlagshipMobId[] = ['skeleton', 'stray', 'wither-skeleton', 'bogged'];
export const VILLAGE_ANIMAL_IDS: FriendlyMobId[] = ['villager', 'iron-golem', 'pig', 'cow', 'cat', 'wolf'];

const FLAGSHIP_ENTRIES: MobCatalogEntry[] = [
  // =================== ZOMBIE FAMILY (4) ===================
  {
    id: 'zombie',
    name: 'Zombie',
    nameId: 'Zombi',
    category: 'hostile',
    family: 'zombie',
    subCategory: 'Undead · Melee',
    dimension: 'overworld',
    primaryBiome: 'plains-village',
    biomes: ['plains-village', 'forest-taiga', 'desert', 'swamp', 'snowy-tundra', 'caves-deep-dark'],
    status: 'playable',
    hasArena: true,
    accent: '#9dff4d',
    tagline: 'Relentless night stalker with 40-block aggro, door-bashing AI, and sunlight burn.',
    taglineId: 'Pemburu malam dengan deteksi 40 blok, pendobrak pintu kayu, dan lemah terhadap matahari.',
    modes: ['book', 'pov', 'meet', 'siege'],
    health: 20,
    highlightStat: '40-Block Sense',
  },
  {
    id: 'drowned',
    name: 'Drowned',
    nameId: 'Drowned (Zombi Air)',
    category: 'hostile',
    family: 'zombie',
    isVariant: true,
    parentId: 'zombie',
    subCategory: 'Zombie Variant · Aquatic',
    dimension: 'overworld',
    primaryBiome: 'ocean-river',
    biomes: ['ocean-river'],
    status: 'playable',
    hasArena: true,
    accent: '#2dd4bf',
    tagline: 'Glowing aqua sea-zombie born from submerged Zombies — the sole bearer of the Trident!',
    taglineId: 'Zombi air bercahaya cyan yang lahir dari Zombi tenggelam — pembawa senjata Trident!',
    modes: ['book', 'pov', 'meet'],
    health: 20,
    highlightStat: 'Trident & Swimmer',
  },
  {
    id: 'husk',
    name: 'Husk',
    nameId: 'Husk (Zombi Gurun)',
    category: 'hostile',
    family: 'zombie',
    isVariant: true,
    parentId: 'zombie',
    subCategory: 'Zombie Variant · Desert',
    dimension: 'overworld',
    primaryBiome: 'desert',
    biomes: ['desert'],
    status: 'playable',
    hasArena: true,
    accent: '#eab308',
    tagline: 'Sun-scorched desert zombie that NEVER burns in daylight and inflicts Hunger on hit!',
    taglineId: 'Zombi gurun yang TIDAK PERNAH terbakar sinar matahari dan memberi efek Lapar!',
    modes: ['book', 'pov', 'meet'],
    health: 20,
    highlightStat: '100% Sunproof',
  },
  {
    id: 'zombie-villager',
    name: 'Zombie Villager',
    nameId: 'Zombie Villager',
    category: 'hostile',
    family: 'zombie',
    isVariant: true,
    parentId: 'zombie',
    subCategory: 'Zombie Variant · Curable',
    dimension: 'overworld',
    primaryBiome: 'plains-village',
    biomes: ['plains-village', 'snowy-tundra', 'desert'],
    status: 'playable',
    hasArena: true,
    accent: '#84cc16',
    tagline: 'Infected townsfolk — cure with Splash Weakness + Golden Apple for massive trade discounts!',
    taglineId: 'Warga desa terinfeksi — sembuhkan dengan Weakness + Apel Emas untuk diskon dagang besar!',
    modes: ['book', 'pov', 'meet'],
    health: 20,
    highlightStat: 'Curable Trader',
  },

  // =================== SKELETON FAMILY (4) ===================
  {
    id: 'skeleton',
    name: 'Skeleton',
    nameId: 'Kerangka (Skeleton)',
    category: 'hostile',
    family: 'skeleton',
    subCategory: 'Undead · Ranged Archer',
    dimension: 'overworld',
    primaryBiome: 'forest-taiga',
    biomes: ['forest-taiga', 'plains-village', 'desert', 'caves-deep-dark', 'nether'],
    status: 'playable',
    hasArena: true,
    accent: '#d8e4f0',
    tagline: 'Strafing bone sharpshooter that fires arcing arrows, fears Wolves, and creates Music Discs.',
    taglineId: 'Pemanah tulang yang lincah menghindar, takut pada Serigala, dan menjatuhkan Music Disc.',
    modes: ['book', 'pov', 'meet'],
    health: 20,
    highlightStat: 'Bow & Strafe AI',
  },
  {
    id: 'stray',
    name: 'Stray',
    nameId: 'Stray (Skeleton Es)',
    category: 'hostile',
    family: 'skeleton',
    isVariant: true,
    parentId: 'skeleton',
    subCategory: 'Skeleton Variant · Tundra',
    dimension: 'overworld',
    primaryBiome: 'snowy-tundra',
    biomes: ['snowy-tundra', 'caves-deep-dark'],
    status: 'playable',
    hasArena: true,
    accent: '#7dd3fc',
    tagline: 'Frosty hooded skeleton born in Powder Snow — every arrow inflicts freezing Slowness!',
    taglineId: 'Skeleton berjubah es dari Powder Snow — setiap panahnya memberi efek Slowness!',
    modes: ['book', 'pov', 'meet'],
    health: 20,
    highlightStat: 'Slowness Arrows',
  },
  {
    id: 'wither-skeleton',
    name: 'Wither Skeleton',
    nameId: 'Wither Skeleton',
    category: 'hostile',
    family: 'skeleton',
    isVariant: true,
    parentId: 'skeleton',
    subCategory: 'Skeleton Variant · Nether',
    dimension: 'nether',
    primaryBiome: 'nether',
    biomes: ['nether'],
    status: 'playable',
    hasArena: true,
    accent: '#94a3b8',
    tagline: 'Towering 2.4-block charred Nether guardian wielding a Stone Sword — fireproof & drops Wither Skulls!',
    taglineId: 'Penjaga Nether setinggi 2,4 blok bersenjata Pedang Batu — kebal api & menjatuhkan Wither Skull!',
    modes: ['book', 'pov', 'meet'],
    health: 20,
    highlightStat: '2.4m · Stone Sword',
  },
  {
    id: 'bogged',
    name: 'Bogged',
    nameId: 'Bogged (Skeleton Rawa)',
    category: 'hostile',
    family: 'skeleton',
    isVariant: true,
    parentId: 'skeleton',
    subCategory: 'Skeleton Variant · Swamp',
    dimension: 'overworld',
    primaryBiome: 'swamp',
    biomes: ['swamp', 'caves-deep-dark'],
    status: 'playable',
    hasArena: true,
    accent: '#a3e635',
    tagline: 'Moss-covered swamp skeleton with shearable mushrooms on its skull — shoots Poison arrows!',
    taglineId: 'Skeleton rawa berlumut dengan jamur di kepalanya — menembakkan panah Racun!',
    modes: ['book', 'pov', 'meet'],
    health: 16,
    highlightStat: 'Poison Arrows',
  },

  // =================== ICONIC STANDALONE (2) ===================
  {
    id: 'creeper',
    name: 'Creeper',
    nameId: 'Creeper',
    category: 'hostile',
    family: 'standalone',
    subCategory: 'Stealth · Explosive',
    dimension: 'overworld',
    primaryBiome: 'plains-village',
    biomes: ['plains-village', 'forest-taiga', 'desert', 'swamp', 'snowy-tundra', 'caves-deep-dark'],
    status: 'playable',
    hasArena: true,
    accent: '#4ade80',
    tagline: 'Silent footsteps, 1.5s swelling fuse, charges from lightning, and flees from Cats!',
    taglineId: 'Langkah senyap, sumbu meledak 1,5 detik, bermuatan petir, dan takut pada Kucing!',
    modes: ['book', 'pov', 'meet'],
    health: 20,
    highlightStat: 'Fuse & Charged',
  },
  {
    id: 'enderman',
    name: 'Enderman',
    nameId: 'Enderman',
    category: 'neutral',
    family: 'standalone',
    subCategory: 'Tall · Teleporter',
    dimension: 'end',
    primaryBiome: 'end',
    biomes: ['end', 'plains-village', 'nether', 'caves-deep-dark'],
    status: 'playable',
    hasArena: true,
    accent: '#c084fc',
    tagline: '2.9-block tall block-collector — stays calm until you stare into its eyes! Hates water.',
    taglineId: 'Setinggi 2,9 blok — tetap tenang sampai kamu menatap matanya! Sangat benci air.',
    modes: ['book', 'pov', 'meet'],
    health: 40,
    highlightStat: 'Teleport & Eye Aggro',
  },

  // =================== VILLAGE & ANIMALS (6) ===================
  {
    id: 'villager',
    name: 'Villager',
    nameId: 'Villager',
    category: 'passive',
    family: 'village',
    subCategory: 'Merchant · 14 Profession Variants',
    dimension: 'overworld',
    primaryBiome: 'plains-village',
    biomes: ['plains-village', 'desert', 'snowy-tundra', 'savanna-badlands', 'forest-taiga'],
    status: 'playable',
    hasArena: true,
    accent: '#34d399',
    tagline: '14 profession variants (Librarian, Armorer, Fletcher, Farmer & more) with full Minecraft Wiki trade tables!',
    taglineId: '14 varian profesi (Librarian, Armorer, Fletcher, Farmer, dll.) lengkap dengan tabel dagang Minecraft Wiki!',
    modes: ['book', 'pov', 'meet'],
    health: 20,
    highlightStat: '14 Trade Variants',
  },
  {
    id: 'iron-golem',
    name: 'Iron Golem',
    nameId: 'Iron Golem',
    category: 'neutral',
    family: 'village',
    subCategory: 'Guardian · 100 HP Giant',
    dimension: 'overworld',
    primaryBiome: 'plains-village',
    biomes: ['plains-village', 'desert', 'snowy-tundra', 'savanna-badlands'],
    status: 'playable',
    hasArena: true,
    accent: '#e2e8f0',
    tagline: '2.7-block towering protector that launches Zombies sky-high, repairs with Iron Ingots, and gifts Poppies!',
    taglineId: 'Penjaga raksasa 2,7 blok yang melempar Zombi ke langit, diperbaiki Iron Ingot, dan memberi Poppy!',
    modes: ['book', 'pov', 'meet'],
    health: 100,
    highlightStat: '100 HP · Sky Slam',
  },
  {
    id: 'pig',
    name: 'Pig',
    nameId: 'Babi (Pig)',
    category: 'passive',
    family: 'village',
    subCategory: 'Animal · Mount',
    dimension: 'overworld',
    primaryBiome: 'plains-village',
    biomes: ['plains-village', 'forest-taiga', 'jungle', 'savanna-badlands'],
    status: 'playable',
    hasArena: true,
    accent: '#f9a8d4',
    tagline: 'Saddle up with a Carrot on a Stick — and watch out for Lightning turning Pigs into Zombified Piglins!',
    taglineId: 'Pasang pelana dengan Carrot on a Stick — dan awas Petir yang mengubahnya jadi Zombified Piglin!',
    modes: ['book', 'pov', 'meet'],
    health: 10,
    highlightStat: 'Carrot Mount',
  },
  {
    id: 'cow',
    name: 'Cow',
    nameId: 'Sapi (Cow)',
    category: 'passive',
    family: 'village',
    subCategory: 'Animal · Livestock',
    dimension: 'overworld',
    primaryBiome: 'plains-village',
    biomes: ['plains-village', 'forest-taiga', 'savanna-badlands'],
    status: 'playable',
    hasArena: true,
    accent: '#d6b48c',
    tagline: 'Follows Wheat, drops Leather for Enchanting Bookshelves, and supplies infinite status-curing Milk!',
    taglineId: 'Mengikuti Gandum, sumber Kulit untuk Bookshelf, dan menghasilkan Susu penghapus efek status!',
    modes: ['book', 'pov', 'meet'],
    health: 10,
    highlightStat: 'Infinite Milk Cure',
  },
  {
    id: 'cat',
    name: 'Cat',
    nameId: 'Kucing (Cat)',
    category: 'passive',
    family: 'village',
    subCategory: 'Tameable · Creeper Repellent',
    dimension: 'overworld',
    primaryBiome: 'swamp',
    biomes: ['swamp', 'plains-village', 'desert'],
    status: 'playable',
    hasArena: true,
    accent: '#fb923c',
    tagline: '100% immune to fall damage, scares Creepers & Phantoms away, sits on chests, and brings morning gifts!',
    taglineId: 'Kebal jatuh 100%, mengusir Creeper & Phantom, suka duduk di chest, dan membawa hadiah pagi!',
    modes: ['book', 'pov', 'meet'],
    health: 10,
    highlightStat: 'Scares Creepers',
  },
  {
    id: 'wolf',
    name: 'Wolf',
    nameId: 'Serigala (Wolf)',
    category: 'neutral',
    family: 'village',
    subCategory: 'Tameable · Pack Hunter',
    dimension: 'overworld',
    primaryBiome: 'forest-taiga',
    biomes: ['forest-taiga', 'snowy-tundra', 'savanna-badlands'],
    status: 'playable',
    hasArena: true,
    accent: '#cbd5e1',
    tagline: 'Tame with Bones (jumps to 40 HP!), read its tail angle for health, and watch it hunt Skeletons!',
    taglineId: 'Jinakkan dengan Tulang (HP naik jadi 40!), cek ekor untuk HP, dan saksikan ia memburu Skeleton!',
    modes: ['book', 'pov', 'meet'],
    health: 8,
    highlightStat: 'Hunts Skeletons',
  },
];

const WIKI_CATALOG_ENTRIES: MobCatalogEntry[] = WIKI_MOBS.map((w: WikiMobEntry) => ({
  id: w.id,
  name: w.name,
  nameId: w.nameId,
  category: w.catalogCategory,
  family: w.catalogCategory === 'passive' ? 'village' : 'standalone',
  subCategory: w.subCategory,
  dimension: w.catalogDimension,
  primaryBiome: w.primaryBiome,
  biomes: w.catalogBiomes,
  status: 'playable',
  hasArena: false,
  accent: w.accent,
  tagline: w.tagline,
  taglineId: w.taglineId,
  modes: ['book'],
  health: w.stats.health,
  highlightStat: w.highlightStat,
}));

export const MOB_CATALOG: MobCatalogEntry[] = [...FLAGSHIP_ENTRIES, ...WIKI_CATALOG_ENTRIES];

export const MOB_CATALOG_MAP: Record<string, MobCatalogEntry> = Object.fromEntries(
  MOB_CATALOG.map((m) => [m.id, m])
);
