import type { ItemIconId } from '../../components/ItemIcon';

export type VillagerProfessionId =
  | 'librarian'
  | 'armorer'
  | 'farmer'
  | 'fletcher'
  | 'cleric'
  | 'weaponsmith'
  | 'toolsmith'
  | 'cartographer'
  | 'butcher'
  | 'fisherman'
  | 'leatherworker'
  | 'mason'
  | 'shepherd'
  | 'nitwit';

export type TradeTier = 'Novice' | 'Apprentice' | 'Journeyman' | 'Expert' | 'Master';

export interface TradeSlotItem {
  label: string;
  curedLabel?: string;
  icon: ItemIconId;
}

export interface VillagerTradeRow {
  tier: TradeTier;
  direction: 'earn' | 'buy';
  slot1: TradeSlotItem;
  slot2?: TradeSlotItem;
  output: TradeSlotItem;
  note?: string;
}

export interface VillagerProfessionData {
  id: VillagerProfessionId;
  name: string;
  nameId: string;
  jobSite: string;
  jobSiteId: string;
  accent: string;
  robeColor: number;
  apronColor: number;
  hatColor: number;
  summary: string;
  summaryId: string;
  heroGift: string;
  proTip: string;
  proTipId: string;
  trades: VillagerTradeRow[];
}

export const TIER_BADGES: Record<TradeTier, { label: string; color: string; bg: string; xp: string }> = {
  Novice: { label: 'Novice (Stone)', color: '#cbd5e1', bg: '#272c38', xp: '0 XP' },
  Apprentice: { label: 'Apprentice (Iron)', color: '#f1f5f9', bg: '#334155', xp: '10 XP' },
  Journeyman: { label: 'Journeyman (Gold)', color: '#fde047', bg: '#423310', xp: '70 XP' },
  Expert: { label: 'Expert (Emerald)', color: '#4ade80', bg: '#143823', xp: '150 XP' },
  Master: { label: 'Master (Diamond)', color: '#38bdf8', bg: '#103147', xp: '250 XP' },
};

/**
 * Verified Java Edition Villager Professions & 2-Slot Trading Tables based on Minecraft Wiki (minecraft.wiki/w/Trading).
 */
export const VILLAGER_PROFESSIONS: VillagerProfessionData[] = [
  {
    id: 'librarian',
    name: 'Librarian',
    nameId: 'Pustakawan (Librarian)',
    jobSite: 'Lectern',
    jobSiteId: 'Lectern',
    accent: '#f87171',
    robeColor: 0x7a4f34,
    apronColor: 0xe6dfd3,
    hatColor: 0xb82929,
    summary:
      'The #1 most valuable villager — sells Enchanted Books (including Mending!), Bookshelves, Glass, Lanterns, and Name Tags.',
    summaryId:
      'Villager paling berharga — menjual Enchanted Book (termasuk Mending!), Bookshelf, Kaca, Lentera, dan Name Tag.',
    heroGift: 'Book',
    proTip:
      'Break and replace the Lectern BEFORE your first trade to reroll the Novice Enchanted Book until you get Mending or Unbreaking III!',
    proTipId:
      'Hancurkan & pasang ulang Lectern SEBELUM transaksi pertama untuk mengacak Enchanted Book hingga mendapat Mending!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '24 Paper', curedLabel: '1–19 Paper', icon: 'paper' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '5–64 Emeralds', curedLabel: '1–44 Emeralds', icon: 'emerald' },
        slot2: { label: '1 Book', icon: 'book' },
        output: { label: '1 Enchanted Book (incl. Mending!)', icon: 'enchanted_book' },
        note: 'Treasure enchantments cost 2× base price',
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '9 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Bookshelf', icon: 'bookshelf' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '4 Books', curedLabel: '1 Book', icon: 'book' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '5–64 Emeralds', curedLabel: '1–44 Emeralds', icon: 'emerald' },
        slot2: { label: '1 Book', icon: 'book' },
        output: { label: '1 Enchanted Book', icon: 'enchanted_book' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Lantern', icon: 'lantern' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '5 Ink Sacs', curedLabel: '1 Ink Sac', icon: 'ink_sac' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '4 Glass', icon: 'glass' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '5–64 Emeralds', curedLabel: '1–44 Emeralds', icon: 'emerald' },
        slot2: { label: '1 Book', icon: 'book' },
        output: { label: '1 Enchanted Book', icon: 'enchanted_book' },
      },
      {
        tier: 'Expert',
        direction: 'earn',
        slot1: { label: '2 Book & Quill', curedLabel: '1 Book & Quill', icon: 'book' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '5 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Clock or Compass', icon: 'clock' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '5–64 Emeralds', curedLabel: '1–44 Emeralds', icon: 'emerald' },
        slot2: { label: '1 Book', icon: 'book' },
        output: { label: '1 Enchanted Book', icon: 'enchanted_book' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '20 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Name Tag', icon: 'nametag' },
      },
    ],
  },
  {
    id: 'fletcher',
    name: 'Fletcher',
    nameId: 'Pembuat Panah (Fletcher)',
    jobSite: 'Fletching Table',
    jobSiteId: 'Fletching Table',
    accent: '#a3e635',
    robeColor: 0x6b5336,
    apronColor: 0x4b5e36,
    hatColor: 0x4d7c0f,
    summary:
      'Best early-game Emerald printer! Buys renewable Sticks (32 Sticks → 1 Emerald) and sells Bows, Crossbows, & Tipped Arrows.',
    summaryId:
      'Pencetak Emerald terbaik di awal game! Membeli 32 Stick untuk 1 Emerald dan menjual Busur, Crossbow, & Panah Efek.',
    heroGift: 'Arrows or Tipped Arrows',
    proTip:
      '4 Spruce Logs craft into 32 Sticks → 1 Emerald! Plant giant 2×2 Spruce trees for effortless stacks of Emeralds on Day 1.',
    proTipId:
      '4 kayu log menjadi 32 Stick → 1 Emerald! Tanam pohon Spruce besar untuk panen Emerald super cepat.',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '32 Sticks', curedLabel: '26 Sticks (1 after cures)', icon: 'stick' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '16 Arrows', icon: 'arrow' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        slot2: { label: '10 Gravel', icon: 'gravel' },
        output: { label: '10 Flint', icon: 'flint' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '26 Flint', curedLabel: '21 Flint', icon: 'flint' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '2 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Bow', icon: 'bow' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '14 String', curedLabel: '9 String', icon: 'string' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '3 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Crossbow', icon: 'crossbow' },
      },
      {
        tier: 'Expert',
        direction: 'earn',
        slot1: { label: '24 Feathers', curedLabel: '19 Feathers', icon: 'feather' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '7–21 Emeralds', curedLabel: '1–5 Emeralds', icon: 'emerald' },
        output: { label: '1 Enchanted Bow', icon: 'bow' },
      },
      {
        tier: 'Master',
        direction: 'earn',
        slot1: { label: '8 Tripwire Hooks', curedLabel: '3 Tripwire Hooks', icon: 'tripwire_hook' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '8–22 Emeralds', curedLabel: '1–6 Emeralds', icon: 'emerald' },
        output: { label: '1 Enchanted Crossbow', icon: 'crossbow' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '2 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        slot2: { label: '5 Arrows', icon: 'arrow' },
        output: { label: '5 Tipped Arrows', icon: 'tipped_arrow' },
      },
    ],
  },
  {
    id: 'armorer',
    name: 'Armorer',
    nameId: 'Pembuat Armor (Armorer)',
    jobSite: 'Blast Furnace',
    jobSiteId: 'Blast Furnace',
    accent: '#94a3b8',
    robeColor: 0x52525b,
    apronColor: 0x27272a,
    hatColor: 0x3f3f46,
    summary:
      'Outfits you in full Iron, Chainmail, Shield, and Enchanted Diamond Armor without mining a single Diamond!',
    summaryId:
      'Menjual set lengkap Armor Besi, Chainmail, Perisai, hingga Enchanted Diamond Armor tanpa perlu menambang Diamond!',
    heroGift: 'Chainmail Armor piece',
    proTip:
      'Level an Armorer to Expert & Master to get full Enchanted Diamond Armor using only Emeralds — then strip bad enchants on a Grindstone!',
    proTipId:
      'Naikkan Armorer ke Expert & Master untuk mendapat set penuh Diamond Armor hanya dengan Emerald!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '15 Coal', curedLabel: '1–10 Coal', icon: 'coal' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '4–9 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: 'Iron Boots / Helmet / Leggings / Chestplate', icon: 'iron_armor' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '4 Iron Ingots', curedLabel: '1 Iron Ingot', icon: 'iron_ingot' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '36 Emeralds', curedLabel: '16 Emeralds', icon: 'emerald' },
        output: { label: '1 Bell', icon: 'bell' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '1–3 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: 'Chainmail Boots or Leggings', icon: 'chain_armor' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '1 Lava Bucket', icon: 'lava_bucket' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '1 Diamond', icon: 'diamond' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '1–5 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: 'Chainmail Helmet / Chestplate or Shield', icon: 'shield' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '13–27 Emeralds', curedLabel: '1–7 Emeralds', icon: 'emerald' },
        output: { label: 'Enchanted Diamond Boots', icon: 'diamond_armor' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '19–33 Emeralds', curedLabel: '1–13 Emeralds', icon: 'emerald' },
        output: { label: 'Enchanted Diamond Leggings', icon: 'diamond_armor' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '13–27 Emeralds', curedLabel: '1–7 Emeralds', icon: 'emerald' },
        output: { label: 'Enchanted Diamond Helmet', icon: 'diamond_armor' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '21–35 Emeralds', curedLabel: '1–15 Emeralds', icon: 'emerald' },
        output: { label: 'Enchanted Diamond Chestplate', icon: 'diamond_armor' },
      },
    ],
  },
  {
    id: 'farmer',
    name: 'Farmer',
    nameId: 'Petani (Farmer)',
    jobSite: 'Composter',
    jobSiteId: 'Composter',
    accent: '#facc15',
    robeColor: 0x7c5838,
    apronColor: 0x63442a,
    hatColor: 0xeab308,
    summary:
      'Buys farm crops (Wheat, Carrots, Potatoes, Pumpkins, Melons) and sells the #1 best saturation food in Minecraft: Golden Carrots!',
    summaryId:
      'Membeli hasil panen (Gandum, Wortel, Kentang, Labu, Melon) dan menjual makanan terbaik di Minecraft: Golden Carrot!',
    heroGift: 'Bread, Pumpkin Pie, or Cookie',
    proTip:
      'Master Farmers sell 3 Golden Carrots for just 3 Emeralds (1 Emerald when cured!) — never craft Golden Carrots with gold again!',
    proTipId:
      'Farmer level Master menjual 3 Golden Carrot hanya seharga 3 Emerald — makanan saturasi tertinggi di game!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '20 Wheat / 26 Potatoes / 22 Carrots', curedLabel: '1–15 Crops', icon: 'wheat' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '6 Bread', icon: 'bread' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '6 Pumpkins', curedLabel: '1 Pumpkin', icon: 'pumpkin' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Pumpkin Pie or 4 Apples', icon: 'pumpkin_pie' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '4 Melons', curedLabel: '1 Melon', icon: 'melon' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '3 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '18 Cookies', icon: 'cookie' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Cake', icon: 'cake' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Suspicious Stew', icon: 'stew' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '3 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '3 Golden Carrots', icon: 'golden_carrot' },
        note: 'Best saturation food in Minecraft!',
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '4 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '3 Glistering Melon Slices', icon: 'melon' },
      },
    ],
  },
  {
    id: 'cleric',
    name: 'Cleric',
    nameId: 'Pendeta (Cleric)',
    jobSite: 'Brewing Stand',
    jobSiteId: 'Brewing Stand',
    accent: '#c084fc',
    robeColor: 0x6b21a8,
    apronColor: 0x9333ea,
    hatColor: 0xa855f7,
    summary:
      'Turns useless Rotten Flesh into Emeralds and sells Redstone, Lapis Lazuli, Glowstone, Ender Pearls, and Bottles o’ Enchanting!',
    summaryId:
      'Mengubah Rotten Flesh menjadi Emerald dan menjual Redstone, Lapis Lazuli, Glowstone, Ender Pearl, serta Bottle o’ Enchanting!',
    heroGift: 'Redstone Dust or Lapis Lazuli',
    proTip:
      'Best way to get Ender Pearls safely without hunting Endermen, and infinite Bottles o’ Enchanting to repair Mending gear!',
    proTipId:
      'Cara teraman mendapat Ender Pearl tanpa melawan Enderman, plus Bottle o’ Enchanting untuk memperbaiki gear Mending!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '32 Rotten Flesh', curedLabel: '1–26 Rotten Flesh', icon: 'rotten_flesh' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '2 Redstone Dust', icon: 'redstone' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '3 Gold Ingots', curedLabel: '1 Gold Ingot', icon: 'gold_ingot' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Lapis Lazuli', icon: 'lapis' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '2 Rabbit’s Foot', curedLabel: '1 Rabbit’s Foot', icon: 'rabbit_foot' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '4 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Glowstone', icon: 'glowstone' },
      },
      {
        tier: 'Expert',
        direction: 'earn',
        slot1: { label: '4 Turtle Scutes', curedLabel: '1 Scute', icon: 'scute' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '5 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Ender Pearl', icon: 'ender_pearl' },
      },
      {
        tier: 'Master',
        direction: 'earn',
        slot1: { label: '22 Nether Wart', curedLabel: '17 Nether Wart', icon: 'nether_wart' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '3 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Bottle o’ Enchanting', icon: 'xp_bottle' },
      },
    ],
  },
  {
    id: 'weaponsmith',
    name: 'Weaponsmith',
    nameId: 'Pandai Senjata (Weaponsmith)',
    jobSite: 'Grindstone',
    jobSiteId: 'Grindstone',
    accent: '#60a5fa',
    robeColor: 0x3b3f4a,
    apronColor: 0x1e2028,
    hatColor: 0x111318,
    summary:
      'Wears a cool blacksmith eye-patch and sells Enchanted Iron & Diamond Swords, Enchanted Diamond Axes, and Village Bells!',
    summaryId:
      'Memakai penutup mata pandai besi — menjual Pedang & Kapak Diamond ter-enchant serta Lonceng Desa!',
    heroGift: 'Iron Axe',
    proTip:
      'Pair a Weaponsmith with a Toolsmith and Armorer to buy full Enchanted Diamond Tools, Armor, and Weapons with zero mining!',
    proTipId:
      'Gabungkan Weaponsmith + Toolsmith + Armorer untuk membeli seluruh perlengkapan Diamond hanya dengan Emerald!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '15 Coal', curedLabel: '1–10 Coal', icon: 'coal' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '3 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Iron Axe', icon: 'iron_tool' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '7–21 Emeralds', curedLabel: '1–5 Emeralds', icon: 'emerald' },
        output: { label: '1 Enchanted Iron Sword', icon: 'iron_sword' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '4 Iron Ingots', curedLabel: '1 Iron Ingot', icon: 'iron_ingot' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '36 Emeralds', curedLabel: '16 Emeralds', icon: 'emerald' },
        output: { label: '1 Bell', icon: 'bell' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '24 Flint', curedLabel: '19 Flint', icon: 'flint' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Expert',
        direction: 'earn',
        slot1: { label: '1 Diamond', icon: 'diamond' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '17–31 Emeralds', curedLabel: '1–11 Emeralds', icon: 'emerald' },
        output: { label: '1 Enchanted Diamond Axe', icon: 'diamond_tool' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '13–27 Emeralds', curedLabel: '1–7 Emeralds', icon: 'emerald' },
        output: { label: '1 Enchanted Diamond Sword', icon: 'diamond_sword' },
      },
    ],
  },
  {
    id: 'toolsmith',
    name: 'Toolsmith',
    nameId: 'Pandai Alat (Toolsmith)',
    jobSite: 'Smithing Table',
    jobSiteId: 'Smithing Table',
    accent: '#38bdf8',
    robeColor: 0x475569,
    apronColor: 0x1f2937,
    hatColor: 0x334155,
    summary:
      'Sells Stone tools, Enchanted Iron tools, Bells, and Enchanted Diamond Pickaxes, Shovels, Axes, and Diamond Hoes!',
    summaryId:
      'Menjual alat Batu, Besi ter-enchant, Lonceng, hingga Pickaxe, Shovel, Axe, dan Hoe Diamond ter-enchant!',
    heroGift: 'Stone Pickaxe / Axe / Shovel / Hoe',
    proTip:
      'A Master Toolsmith always unlocks an Enchanted Diamond Pickaxe — your easiest backup pickaxe source if you lose gear in lava!',
    proTipId:
      'Toolsmith level Master selalu menjual Enchanted Diamond Pickaxe — cadangan terbaik jika alatmu hilang!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '15 Coal', curedLabel: '1–10 Coal', icon: 'coal' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Stone Tool (Pick / Axe / Shovel / Hoe)', icon: 'stone_tool' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '4 Iron Ingots', curedLabel: '1 Iron Ingot', icon: 'iron_ingot' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '36 Emeralds', curedLabel: '16 Emeralds', icon: 'emerald' },
        output: { label: '1 Bell', icon: 'bell' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '30 Flint', curedLabel: '25 Flint', icon: 'flint' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '6–22 Emeralds', curedLabel: '1–6 Emeralds', icon: 'emerald' },
        output: { label: 'Enchanted Iron Pick / Axe / Shovel', icon: 'iron_tool' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '4 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Diamond Hoe', icon: 'diamond_tool' },
      },
      {
        tier: 'Expert',
        direction: 'earn',
        slot1: { label: '1 Diamond', icon: 'diamond' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '10–31 Emeralds', curedLabel: '1–11 Emeralds', icon: 'emerald' },
        output: { label: 'Enchanted Diamond Axe or Shovel', icon: 'diamond_tool' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '18–32 Emeralds', curedLabel: '1–12 Emeralds', icon: 'emerald' },
        output: { label: '1 Enchanted Diamond Pickaxe', icon: 'diamond_tool' },
      },
    ],
  },
  {
    id: 'cartographer',
    name: 'Cartographer',
    nameId: 'Pembuat Peta (Cartographer)',
    jobSite: 'Cartography Table',
    jobSiteId: 'Cartography Table',
    accent: '#fbbf24',
    robeColor: 0x3b5998,
    apronColor: 0xd4c4a8,
    hatColor: 0xf59e0b,
    summary:
      'Wears a golden monocle and sells Ocean Monument, Trial Chamber, & Woodland Mansion Explorer Maps plus the rare Globe Banner Pattern!',
    summaryId:
      'Memakai lensa emas — menjual Peta Ocean Monument, Trial Chamber, & Woodland Mansion serta pola Banner Globe!',
    heroGift: 'Map or Paper',
    proTip:
      'Cartographers are the ONLY survival source of the Globe Banner Pattern and the fastest way to locate Trial Chambers & Woodland Mansions!',
    proTipId:
      'Cartographer adalah satu-satunya sumber Globe Banner Pattern dan cara tercepat menemukan Trial Chamber & Woodland Mansion!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '24 Paper', curedLabel: '19 Paper', icon: 'paper' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '7 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Empty Map', icon: 'map' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '11 Glass Panes', curedLabel: '6 Glass Panes', icon: 'glass' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '13 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        slot2: { label: '1 Compass', icon: 'compass' },
        output: { label: '1 Ocean Explorer Map', icon: 'map' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '1 Compass', icon: 'compass' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '14 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        slot2: { label: '1 Compass', icon: 'compass' },
        output: { label: '1 Woodland Explorer Map', icon: 'map' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '12 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        slot2: { label: '1 Compass', icon: 'compass' },
        output: { label: '1 Trial Explorer Map (1.21+)', icon: 'map' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '7 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Item Frame', icon: 'item_frame' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '3 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Colored Banner', icon: 'banner' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '8 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Globe Banner Pattern', icon: 'globe' },
        note: 'Exclusive survival source!',
      },
    ],
  },
  {
    id: 'butcher',
    name: 'Butcher',
    nameId: 'Tukang Daging (Butcher)',
    jobSite: 'Smoker',
    jobSiteId: 'Smoker',
    accent: '#fb7185',
    robeColor: 0x8f4f3c,
    apronColor: 0xf1f5f9,
    hatColor: 0xdc2626,
    summary:
      'Wears a red headband & crisp white apron — buys raw farm meats & Sweet Berries, and sells Cooked Porkchops & Rabbit Stew!',
    summaryId:
      'Memakai ikat kepala merah & celemek putih — membeli daging mentah & Sweet Berries, menjual daging matang & Rabbit Stew!',
    heroGift: 'Cooked Porkchop, Chicken, or Beef',
    proTip:
      'Master Butchers buy 10 Sweet Berries for 1 Emerald — one tiny Sweet Berry bush row gives endless Emeralds!',
    proTipId:
      'Butcher Master membeli 10 Sweet Berry seharga 1 Emerald — kebun Sweet Berry kecil langsung jadi tambang Emerald!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '14 Chicken / 7 Pork / 4 Rabbit', curedLabel: '1–9 Raw Meat', icon: 'raw_meat' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Rabbit Stew', icon: 'stew' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '15 Coal', curedLabel: '10 Coal', icon: 'coal' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '5 Cooked Pork or 8 Cooked Chicken', icon: 'cooked_meat' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '7 Raw Mutton or 10 Raw Beef', curedLabel: '2–5 Raw Meat', icon: 'raw_meat' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Expert',
        direction: 'earn',
        slot1: { label: '10 Dried Kelp Blocks', curedLabel: '5 Dried Kelp Blocks', icon: 'kelp' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Master',
        direction: 'earn',
        slot1: { label: '10 Sweet Berries', curedLabel: '5 Sweet Berries', icon: 'sweet_berries' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
    ],
  },
  {
    id: 'fisherman',
    name: 'Fisherman',
    nameId: 'Nelayan (Fisherman)',
    jobSite: 'Barrel',
    jobSiteId: 'Barrel',
    accent: '#2dd4bf',
    robeColor: 0x2d6a6a,
    apronColor: 0x5c4033,
    hatColor: 0x7c5c3b,
    summary:
      'Wears a wide brown fishing hat — buys String, Coal, Fish, & Wooden Boats, and sells Campfires & Enchanted Fishing Rods!',
    summaryId:
      'Memakai topi nelayan coklat — membeli Benang, Ikan, & Perahu Kayu, serta menjual Api Unggun & Pancingan ter-enchant!',
    heroGift: 'Raw Cod or Raw Salmon',
    proTip:
      'Master Fishermen buy Wooden Boats (just 5 planks!) for 1 Emerald each — wood type matches the villager’s biome!',
    proTipId:
      'Fisherman Master membeli Perahu Kayu (hanya 5 plank!) seharga 1 Emerald per perahu!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '20 String or 10 Coal', curedLabel: '5–15 items', icon: 'string' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        slot2: { label: '6 Raw Cod', icon: 'raw_fish' },
        output: { label: '6 Cooked Cod', icon: 'cooked_fish' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '3 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Bucket of Cod', icon: 'bucket_fish' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '15 Raw Cod', curedLabel: '10 Raw Cod', icon: 'raw_fish' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        slot2: { label: '6 Raw Salmon', icon: 'raw_fish' },
        output: { label: '6 Cooked Salmon', icon: 'cooked_fish' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '2 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Campfire', icon: 'campfire' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '13 Raw Salmon', curedLabel: '8 Raw Salmon', icon: 'raw_fish' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '7–21 Emeralds', curedLabel: '1–5 Emeralds', icon: 'emerald' },
        output: { label: '1 Enchanted Fishing Rod', icon: 'fishing_rod' },
      },
      {
        tier: 'Expert',
        direction: 'earn',
        slot1: { label: '6 Tropical Fish', curedLabel: '1 Tropical Fish', icon: 'raw_fish' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Master',
        direction: 'earn',
        slot1: { label: '4 Pufferfish or 1 Wooden Boat', curedLabel: '1 item', icon: 'boat' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
    ],
  },
  {
    id: 'leatherworker',
    name: 'Leatherworker',
    nameId: 'Pengrajin Kulit (Leatherworker)',
    jobSite: 'Cauldron',
    jobSiteId: 'Cauldron',
    accent: '#d97706',
    robeColor: 0x784421,
    apronColor: 0x9c5a2d,
    hatColor: 0x6b3a19,
    summary:
      'Crafts randomly dyed Leather Armor, Leather Horse Armor, and is a reliable renewable source of Saddles for Horses & Pigs!',
    summaryId:
      'Membuat Armor Kulit berwarna acak, Leather Horse Armor, dan sumber paling mudah untuk membeli Pelana (Saddle)!',
    heroGift: 'Leather',
    proTip:
      'Need Saddles for Pigs, Horses, or Striders? A Master Leatherworker guarantees 1 Saddle for 6 Emeralds!',
    proTipId:
      'Butuh Pelana (Saddle) untuk Babi atau Kuda? Leatherworker Master pasti menjual 1 Saddle seharga 6 Emerald!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '6 Leather', curedLabel: '1 Leather', icon: 'leather' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '3–7 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: 'Dyed Leather Pants or Tunic', icon: 'leather_armor' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '26 Flint', curedLabel: '21 Flint', icon: 'flint' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '4–5 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: 'Dyed Leather Boots or Cap', icon: 'leather_armor' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '9 Rabbit Hide', curedLabel: '4 Rabbit Hide', icon: 'rabbit_hide' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '7 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: 'Dyed Leather Tunic', icon: 'leather_armor' },
      },
      {
        tier: 'Expert',
        direction: 'earn',
        slot1: { label: '4 Turtle Scutes', curedLabel: '1 Scute', icon: 'scute' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '6 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Leather Horse Armor', icon: 'horse_armor' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '6 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Saddle', icon: 'saddle' },
        note: 'Guaranteed Master trade!',
      },
    ],
  },
  {
    id: 'mason',
    name: 'Mason',
    nameId: 'Tukang Batu (Mason)',
    jobSite: 'Stonecutter',
    jobSiteId: 'Stonecutter',
    accent: '#a8a29e',
    robeColor: 0x57534e,
    apronColor: 0x292524,
    hatColor: 0x78716c,
    summary:
      'Builder’s dream! Buys Clay, Stone, Granite, Andesite, & Diorite, and sells Bricks, Colored/Glazed Terracotta, and Blocks of Quartz!',
    summaryId:
      'Impian para builder! Membeli Clay, Stone, Andesite, Granite, & Diorite — menjual Bata, Terracotta, dan Blok Quartz!',
    heroGift: 'Clay Ball',
    proTip:
      'Master Masons sell infinite Quartz Blocks & Quartz Pillars for 1 Emerald each — zero dangerous Nether mining needed!',
    proTipId:
      'Mason Master menjual Blok & Pilar Quartz seharga 1 Emerald — tidak perlu menambang jauh ke Nether!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '10 Clay Balls', curedLabel: '5 Clay Balls', icon: 'clay' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '10 Bricks', icon: 'brick' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '20 Stone', curedLabel: '15 Stone', icon: 'stone' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '4 Chiseled Stone Bricks', icon: 'stone' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '16 Granite / Andesite / Diorite', curedLabel: '11 Stone', icon: 'stone' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '4 Polished Stone or Dripstone', icon: 'stone' },
      },
      {
        tier: 'Expert',
        direction: 'earn',
        slot1: { label: '12 Nether Quartz', curedLabel: '7 Nether Quartz', icon: 'quartz' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Colored / Glazed Terracotta', icon: 'terracotta' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Quartz Pillar or Quartz Block', icon: 'quartz' },
      },
    ],
  },
  {
    id: 'shepherd',
    name: 'Shepherd',
    nameId: 'Gembala (Shepherd)',
    jobSite: 'Loom',
    jobSiteId: 'Loom',
    accent: '#f472b6',
    robeColor: 0x855e42,
    apronColor: 0xe7e5e4,
    hatColor: 0xfafaf9,
    summary:
      'Wears a cozy white wool hat — buys Wool & Dyes in bulk and sells Shears, Colored Beds, Carpets, Banners, and Paintings!',
    summaryId:
      'Memakai topi wol putih — membeli Wol & Pewarna, serta menjual Gunting (Shears), Kasur berwarna, Karpet, Banner, & Lukisan!',
    heroGift: 'Colored Wool',
    proTip:
      'Shepherds buy 18 White/Gray/Black/Brown Wool for 1 Emerald — hook up an automatic Sheep farm for effortless passive Emeralds!',
    proTipId:
      'Shepherd membeli 18 Wol seharga 1 Emerald — peternakan Domba otomatis langsung menghasilkan Emerald terus-menerus!',
    trades: [
      {
        tier: 'Novice',
        direction: 'earn',
        slot1: { label: '18 White / Gray / Black / Brown Wool', curedLabel: '13 Wool', icon: 'wool' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Novice',
        direction: 'buy',
        slot1: { label: '2 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Shears', icon: 'shears' },
      },
      {
        tier: 'Apprentice',
        direction: 'earn',
        slot1: { label: '12 Dyes (random color)', curedLabel: '7 Dyes', icon: 'dye' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Apprentice',
        direction: 'buy',
        slot1: { label: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Colored Wool or 4 Carpets', icon: 'wool' },
      },
      {
        tier: 'Journeyman',
        direction: 'earn',
        slot1: { label: '12 Dyes (mid-tier)', curedLabel: '7 Dyes', icon: 'dye' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Journeyman',
        direction: 'buy',
        slot1: { label: '3 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Colored Bed', icon: 'bed' },
      },
      {
        tier: 'Expert',
        direction: 'earn',
        slot1: { label: '12 Dyes (rare)', curedLabel: '7 Dyes', icon: 'dye' },
        output: { label: '1 Emerald', icon: 'emerald' },
      },
      {
        tier: 'Expert',
        direction: 'buy',
        slot1: { label: '3 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '1 Colored Banner', icon: 'banner' },
      },
      {
        tier: 'Master',
        direction: 'buy',
        slot1: { label: '2 Emeralds', curedLabel: '1 Emerald', icon: 'emerald' },
        output: { label: '3 Paintings', icon: 'painting' },
      },
    ],
  },
  {
    id: 'nitwit',
    name: 'Nitwit',
    nameId: 'Nitwit (Jubah Hijau)',
    jobSite: 'None (Refuses ALL Jobs!)',
    jobSiteId: 'Tidak Ada (Menolak Semua Pekerjaan!)',
    accent: '#4ade80',
    robeColor: 0x2f7d32,
    apronColor: 0x226125,
    hatColor: 0x2f7d32,
    summary:
      'The famous green-robed village slacker! Cannot claim any job site block, sleeps 2,000 ticks later than everyone else, and shakes its head if you try to trade!',
    summaryId:
      'Warga berjubah hijau yang terkenal santai! Tidak bisa mengambil pekerjaan apa pun, tidur paling siang, dan menggeleng jika diajak berdagang!',
    heroGift: 'Seeds (throws Wheat Seeds!)',
    proTip:
      'Even though Nitwits never trade, they CAN still breed with other Villagers to produce normal baby Villagers and gossip to summon Iron Golems!',
    proTipId:
      'Meski Nitwit tidak bisa berdagang, mereka tetap bisa berkembang biak menghasilkan bayi Villager normal dan memanggil Iron Golem!',
    trades: [],
  },
];

export const VILLAGER_PROFESSION_MAP: Record<VillagerProfessionId, VillagerProfessionData> =
  Object.fromEntries(VILLAGER_PROFESSIONS.map((p) => [p.id, p])) as Record<
    VillagerProfessionId,
    VillagerProfessionData
  >;
