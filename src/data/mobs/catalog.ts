import zombieData from './zombie.json';
import skeletonData from './skeleton.json';
import creeperData from './creeper.json';
import endermanData from './enderman.json';
import { VARIANT_MOB_DATA, MobBookData } from './variants';
import { FRIENDLY_MOB_DATA, FRIENDLY_QUIZ_DATA } from './friendlyMobs';

export type MobCategory = 'hostile' | 'neutral' | 'passive';
export type MobDimension = 'overworld' | 'nether' | 'end';
export type MobFamily = 'zombie' | 'skeleton' | 'village' | 'standalone';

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
  status: 'playable' | 'coming_soon';
  accent: string;
  tagline: string;
  taglineId: string;
  modes: ('book' | 'pov' | 'meet' | 'siege')[];
  health: number;
  highlightStat: string;
}

export const PLAYABLE_MOB_DATA: Record<string, MobBookData> = {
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

export type FriendlyMobId = 'villager' | 'iron-golem' | 'pig' | 'cow' | 'cat' | 'wolf';

export type PlayableMobId =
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

export const QUIZ_MOBS = {
  zombie: zombieData,
  skeleton: skeletonData,
  creeper: creeperData,
  enderman: endermanData,
  friendly: FRIENDLY_QUIZ_DATA,
} as const;

export type QuizMobId = keyof typeof QUIZ_MOBS;

export const ALL_FACTS = Object.values(PLAYABLE_MOB_DATA).flatMap((m) => m.funFacts);

export const ZOMBIE_FAMILY_IDS: PlayableMobId[] = ['zombie', 'drowned', 'husk', 'zombie-villager'];
export const SKELETON_FAMILY_IDS: PlayableMobId[] = ['skeleton', 'stray', 'wither-skeleton', 'bogged'];
export const VILLAGE_ANIMAL_IDS: FriendlyMobId[] = ['villager', 'iron-golem', 'pig', 'cow', 'cat', 'wolf'];

export const MOB_CATALOG: MobCatalogEntry[] = [
  // =================== ZOMBIE FAMILY (4) ===================
  {
    id: 'zombie',
    name: 'Zombie',
    nameId: 'Zombi',
    category: 'hostile',
    family: 'zombie',
    subCategory: 'Undead · Melee',
    dimension: 'overworld',
    status: 'playable',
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
    status: 'playable',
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
    status: 'playable',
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
    status: 'playable',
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
    status: 'playable',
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
    status: 'playable',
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
    status: 'playable',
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
    status: 'playable',
    accent: '#a3e635',
    tagline: 'Moss-covered swamp skeleton with shearable mushrooms on its skull — shoots Poison arrows!',
    taglineId: 'Skeleton rawa berlumut dengan jamur di kepalanya — menembakkan panah Racun!',
    modes: ['book', 'pov', 'meet'],
    health: 16,
    highlightStat: 'Poison Arrows',
  },

  // =================== ICONIC STANDALONE MOBS ===================
  {
    id: 'creeper',
    name: 'Creeper',
    nameId: 'Creeper',
    category: 'hostile',
    family: 'standalone',
    subCategory: 'Stealth · Explosive',
    dimension: 'overworld',
    status: 'playable',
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
    status: 'playable',
    accent: '#c084fc',
    tagline: '2.9-block tall block-collector — stays calm until you stare into its eyes! Hates water.',
    taglineId: 'Setinggi 2,9 blok — tetap tenang sampai kamu menatap matanya! Sangat benci air.',
    modes: ['book', 'pov', 'meet'],
    health: 40,
    highlightStat: 'Teleport & Eye Aggro',
  },

  // =================== VILLAGE & ANIMALS (6 PLAYABLE) ===================
  {
    id: 'villager',
    name: 'Villager',
    nameId: 'Villager',
    category: 'passive',
    family: 'village',
    subCategory: 'Merchant · 14 Profession Variants',
    dimension: 'overworld',
    status: 'playable',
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
    status: 'playable',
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
    status: 'playable',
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
    status: 'playable',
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
    status: 'playable',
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
    status: 'playable',
    accent: '#cbd5e1',
    tagline: 'Tame with Bones (jumps to 40 HP!), read its tail angle for health, and watch it hunt Skeletons!',
    taglineId: 'Jinakkan dengan Tulang (HP naik jadi 40!), cek ekor untuk HP, dan saksikan ia memburu Skeleton!',
    modes: ['book', 'pov', 'meet'],
    health: 8,
    highlightStat: 'Hunts Skeletons',
  },

  // =================== UPCOMING ROSTER ===================
  {
    id: 'bee',
    name: 'Bee',
    nameId: 'Lebah (Bee)',
    category: 'neutral',
    family: 'standalone',
    subCategory: 'Flying · Pollinator',
    dimension: 'overworld',
    status: 'coming_soon',
    accent: '#facc15',
    tagline: 'Collects flower pollen to grow crops and swarms anyone who breaks its hive.',
    taglineId: 'Mengumpulkan serbuk sari bunga dan menyerang balik jika sarangnya diganggu.',
    modes: [],
    health: 10,
    highlightStat: 'Flight & Pollen',
  },
  {
    id: 'ghast',
    name: 'Ghast',
    nameId: 'Ghast',
    category: 'hostile',
    family: 'standalone',
    subCategory: 'Flying · Fireball',
    dimension: 'nether',
    status: 'coming_soon',
    accent: '#f8fafc',
    tagline: 'Giant floating Nether phantom whose fireballs can be batted right back at it.',
    taglineId: 'Hantu raksasa terbang di Nether yang bola apinya bisa dipukul balik.',
    modes: [],
    health: 10,
    highlightStat: 'Reflectable Fireballs',
  },
];
