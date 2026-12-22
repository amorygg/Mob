export interface MobBookData {
  id: string;
  name: string;
  nameId: string;
  type: string;
  category: string;
  dimension: string;
  parentFamily?: 'zombie' | 'skeleton';
  biomes: string[];
  stats: {
    health: number;
    armor: number;
    speed: number;
    eyeHeight: number;
    height: number;
    attackDamage: number;
    detectionRange: number;
  };
  drops: { item: string; chance: string }[];
  funFacts: {
    id: string;
    title: string;
    titleId: string;
    text: string;
    textId: string;
    unlockHint: string;
    unlockHintId: string;
  }[];
  quiz?: {
    id: string;
    question: string;
    questionId: string;
    options: string[];
    optionsId: string[];
    answerIndex: number;
    factId: string;
    explanation: string;
    explanationId: string;
  }[];
}

export const VARIANT_MOB_DATA: Record<string, MobBookData> = {
  // ======================= ZOMBIE VARIANTS =======================
  drowned: {
    id: 'drowned',
    name: 'Drowned',
    nameId: 'Drowned (Zombi Air)',
    type: 'hostile',
    category: 'undead · zombie variant',
    dimension: 'overworld',
    parentFamily: 'zombie',
    biomes: ['Oceans', 'Rivers', 'Dripstone Caves', 'Underwater Ruins'],
    stats: {
      health: 20,
      armor: 2,
      speed: 0.23,
      eyeHeight: 1.62,
      height: 1.95,
      attackDamage: 3,
      detectionRange: 40,
    },
    drops: [
      { item: 'Rotten Flesh', chance: '0-2 (common)' },
      { item: 'Copper Ingot', chance: 'Rare (11%)' },
      { item: 'Trident', chance: '8.5% (if holding Trident)' },
      { item: 'Nautilus Shell', chance: '100% if holding one' },
    ],
    funFacts: [
      {
        id: 'drowned-transform',
        title: "Born From Submerged Zombies",
        titleId: 'Berubah dari Zombi Tenggelam',
        text: 'If a regular Zombie stays underwater for 30 seconds (+15s shaking), it transforms into a glowing aqua Drowned!',
        textId: 'Jika Zombi biasa berada di bawah air selama 30 detik (+15 detik bergetar), ia berubah menjadi Drowned!',
        unlockHint: 'Play Drowned POV or reveal in the Mob Book.',
        unlockHintId: 'Mainkan mode POV Drowned atau buka di Buku Mob.',
      },
      {
        id: 'drowned-trident',
        title: 'Only Source of Tridents',
        titleId: 'Satu-Satunya Sumber Trident',
        text: 'Drowned are the ONLY mob in the game that naturally spawns holding and dropping the legendary Trident!',
        textId: 'Drowned adalah satu-satunya mob yang secara alami membawa dan menjatuhkan senjata Trident!',
        unlockHint: 'Inspect the 3D Drowned holding its Trident in Mob Book.',
        unlockHintId: 'Lihat model 3D Drowned memegang Trident di Buku Mob.',
      },
      {
        id: 'drowned-daylight-water',
        title: 'Peaceful in Sunlight Water',
        titleId: 'Tenang di Air Siang Hari',
        text: 'During daytime, Drowned stay submerged in water and will not chase players on land unless you enter the water!',
        textId: 'Di siang hari, Drowned diam di air dan tidak mengejar pemain di darat kecuali kamu masuk ke air!',
        unlockHint: 'Meet a Drowned in the village arena.',
        unlockHintId: 'Temui Drowned di arena desa.',
      },
    ],
  },

  husk: {
    id: 'husk',
    name: 'Husk',
    nameId: 'Husk (Zombi Gurun)',
    type: 'hostile',
    category: 'undead · zombie variant',
    dimension: 'overworld',
    parentFamily: 'zombie',
    biomes: ['Desert', 'Desert Villages'],
    stats: {
      health: 20,
      armor: 2,
      speed: 0.23,
      eyeHeight: 1.74,
      height: 1.95,
      attackDamage: 3,
      detectionRange: 40,
    },
    drops: [
      { item: 'Rotten Flesh', chance: '0-2 (common)' },
      { item: 'Iron Ingot / Carrot / Potato', chance: 'Rare (2.5%)' },
    ],
    funFacts: [
      {
        id: 'husk-sunproof',
        title: 'Immune to Direct Sunlight!',
        titleId: 'Kebal Sinar Matahari!',
        text: 'Unlike regular Zombies, desert Husks NEVER burn in direct sunlight — making deserts perilous even at noon!',
        textId: 'Berbeda dengan Zombi biasa, Husk gurun TIDAK PERNAH terbakar di bawah sinar matahari langsung!',
        unlockHint: 'Play Husk POV mode and walk straight through noon sunlight!',
        unlockHintId: 'Mainkan mode POV Husk dan berjalan santai di bawah matahari siang!',
      },
      {
        id: 'husk-hunger',
        title: 'Inflicts the Hunger Effect',
        titleId: 'Memberi Efek Lapar (Hunger)',
        text: 'Being struck by a Husk drains your food bar with the Hunger status effect (7s on Normal, 13s on Hard).',
        textId: 'Diserang oleh Husk langsung menguras bar makananmu dengan efek Hunger!',
        unlockHint: 'Face a Husk in Meet mode.',
        unlockHintId: 'Hadapi Husk di mode Meet.',
      },
      {
        id: 'husk-rehydrate',
        title: 'Turns Back Into a Zombie in Water',
        titleId: 'Kembali Jadi Zombi di Air',
        text: 'If a Husk drowns underwater, it first rehydrates into a regular Zombie — and only then into a Drowned!',
        textId: 'Jika Husk tenggelam, ia berubah dulu menjadi Zombi biasa sebelum akhirnya menjadi Drowned!',
        unlockHint: 'Reveal in the Husk Mob Book.',
        unlockHintId: 'Buka di Buku Mob Husk.',
      },
    ],
  },

  'zombie-villager': {
    id: 'zombie-villager',
    name: 'Zombie Villager',
    nameId: 'Zombie Villager',
    type: 'hostile',
    category: 'undead · zombie variant',
    dimension: 'overworld',
    parentFamily: 'zombie',
    biomes: ['Overworld Night (5% of Zombies)', 'Abandoned Villages', 'Igloo Basements'],
    stats: {
      health: 20,
      armor: 2,
      speed: 0.23,
      eyeHeight: 1.62,
      height: 1.95,
      attackDamage: 3,
      detectionRange: 40,
    },
    drops: [
      { item: 'Rotten Flesh', chance: '0-2 (common)' },
      { item: 'Iron Ingot / Carrot / Potato', chance: 'Rare (2.5%)' },
    ],
    funFacts: [
      {
        id: 'zv-cure-discount',
        title: 'Huge Permanent Trade Discounts',
        titleId: 'Diskon Dagang Permanen',
        text: 'Curing a Zombie Villager with Splash Weakness + Golden Apple restores a Villager who gives massive permanent trade discounts!',
        textId: 'Menyembuhkan Zombie Villager dengan Weakness + Golden Apple memberimu diskon dagang permanen!',
        unlockHint: 'Cure a Zombie Villager in Meet mode.',
        unlockHintId: 'Sembuhkan Zombie Villager di mode Meet.',
      },
      {
        id: 'zv-igloo',
        title: 'Secret Igloo Cure Lab',
        titleId: 'Lab Penyembuhan Rahasia di Igloo',
        text: 'Half of all Snowy Igloos hide a secret basement with a Villager, a Zombie Villager, a Weakness potion, and a Golden Apple to teach curing!',
        textId: 'Separuh Igloo salju menyembunyikan ruang bawah tanah dengan ramuan Weakness & Apel Emas untuk mengajar penyembuhan!',
        unlockHint: 'Reveal in the Zombie Villager Mob Book.',
        unlockHintId: 'Buka di Buku Mob Zombie Villager.',
      },
    ],
  },

  // ======================= SKELETON VARIANTS =======================
  stray: {
    id: 'stray',
    name: 'Stray',
    nameId: 'Stray (Skeleton Es)',
    type: 'hostile',
    category: 'undead · skeleton variant',
    dimension: 'overworld',
    parentFamily: 'skeleton',
    biomes: ['Snowy Plains', 'Ice Spikes', 'Frozen Rivers', 'Trial Chambers'],
    stats: {
      health: 20,
      armor: 0,
      speed: 0.25,
      eyeHeight: 1.74,
      height: 1.99,
      attackDamage: 4,
      detectionRange: 16,
    },
    drops: [
      { item: 'Bones', chance: '0-2 (common)' },
      { item: 'Arrows', chance: '0-2 (common)' },
      { item: 'Arrow of Slowness', chance: '50% (on player kill)' },
    ],
    funFacts: [
      {
        id: 'stray-slowness',
        title: 'Shoots Frost Slowness Arrows',
        titleId: 'Menembakkan Panah Slowness',
        text: 'Every arrow fired by a Stray inflicts 30 seconds of Slowness, making it tough to dodge or close the gap!',
        textId: 'Setiap panah Stray memberi efek Slowness selama 30 detik, membuatmu melambat saat menghindar!',
        unlockHint: 'Face a Stray archer in Meet mode.',
        unlockHintId: 'Hadapi pemanah Stray di mode Meet.',
      },
      {
        id: 'stray-powder-snow',
        title: 'Born From Freezing Powder Snow',
        titleId: 'Terbentuk dari Powder Snow',
        text: 'Regular Skeletons trapped in Powder Snow shiver and freeze into icy hooded Strays after ~22 seconds!',
        textId: 'Skeleton biasa yang terjebak di Powder Snow akan membeku menjadi Stray berjubah es setelah ~22 detik!',
        unlockHint: 'Inspect the 3D Stray in Mob Book.',
        unlockHintId: 'Lihat model 3D Stray di Buku Mob.',
      },
    ],
  },

  'wither-skeleton': {
    id: 'wither-skeleton',
    name: 'Wither Skeleton',
    nameId: 'Wither Skeleton',
    type: 'hostile',
    category: 'undead · skeleton variant',
    dimension: 'nether',
    parentFamily: 'skeleton',
    biomes: ['Nether Fortresses'],
    stats: {
      health: 20,
      armor: 0,
      speed: 0.25,
      eyeHeight: 2.1,
      height: 2.4,
      attackDamage: 8,
      detectionRange: 16,
    },
    drops: [
      { item: 'Coal', chance: '0-1 (common)' },
      { item: 'Bones', chance: '0-2 (common)' },
      { item: 'Wither Skeleton Skull', chance: 'Rare (2.5% — summons the Wither!)' },
      { item: 'Stone Sword', chance: '8.5%' },
    ],
    funFacts: [
      {
        id: 'wither-boss-key',
        title: 'Summons the Wither Boss',
        titleId: 'Kunci Memanggil Boss Wither',
        text: 'Collecting 3 rare Wither Skeleton Skulls and placing them on Soul Sand in a T-shape summons the Wither Boss!',
        textId: 'Mengumpulkan 3 Wither Skeleton Skull di atas Soul Sand berbentuk huruf T memanggil Boss Wither!',
        unlockHint: 'Inspect the towering Wither Skeleton in Mob Book.',
        unlockHintId: 'Lihat Wither Skeleton raksasa di Buku Mob.',
      },
      {
        id: 'wither-tall-fireproof',
        title: '2.4 Blocks Tall & Fireproof',
        titleId: 'Tinggi 2,4 Blok & Kebal Api',
        text: 'Wither Skeletons are completely immune to fire, lava, and sunlight — and too tall to pass under 2-block Nether Fortress arches!',
        textId: 'Wither Skeleton kebal api, lava, dan matahari — tapi terlalu tinggi (2,4 blok) untuk melewati gerbang 2 blok!',
        unlockHint: 'Face a Stone-Sword Wither Skeleton in Meet mode.',
        unlockHintId: 'Hadapi Wither Skeleton berpedang batu di mode Meet.',
      },
    ],
  },

  bogged: {
    id: 'bogged',
    name: 'Bogged',
    nameId: 'Bogged (Skeleton Rawa)',
    type: 'hostile',
    category: 'undead · skeleton variant',
    dimension: 'overworld',
    parentFamily: 'skeleton',
    biomes: ['Swamp', 'Mangrove Swamp', 'Trial Chambers'],
    stats: {
      health: 16,
      armor: 0,
      speed: 0.25,
      eyeHeight: 1.74,
      height: 1.99,
      attackDamage: 4,
      detectionRange: 16,
    },
    drops: [
      { item: 'Bones', chance: '0-2 (common)' },
      { item: 'Arrows', chance: '0-2 (common)' },
      { item: 'Arrow of Poison', chance: '50% (on player kill)' },
      { item: 'Red / Brown Mushrooms', chance: 'Shearable directly off its head!' },
    ],
    funFacts: [
      {
        id: 'bogged-poison',
        title: 'Fires Poison Swamp Arrows',
        titleId: 'Menembakkan Panah Racun',
        text: 'The Bogged has less HP (16 HP) and fires slower than a normal Skeleton, but every arrow inflicts Poison!',
        textId: 'Bogged punya HP lebih sedikit (16 HP) dan tembakan lebih lambat, tetapi setiap panahnya beracun!',
        unlockHint: 'Face a Bogged archer in Meet mode.',
        unlockHintId: 'Hadapi pemanah Bogged di mode Meet.',
      },
      {
        id: 'bogged-shear',
        title: 'Shear Mushrooms Off Its Skull!',
        titleId: 'Jamur di Kepalanya Bisa Dicukur!',
        text: 'Just like Mooshrooms, you can use Shears on a live Bogged to harvest 2 mushrooms right off its mossy head!',
        textId: 'Seperti Mooshroom, kamu bisa memakai Gunting (Shears) untuk memanen 2 jamur langsung dari kepala Bogged!',
        unlockHint: 'Inspect the mushroom-topped 3D Bogged in Mob Book.',
        unlockHintId: 'Lihat model 3D Bogged berjamur di Buku Mob.',
      },
    ],
  },
};
