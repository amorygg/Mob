import { Link } from 'react-router-dom';
import { ShieldCheck, Sparkles, Volume2, Box } from 'lucide-react';
import { Layout } from '../components/Layout';

export function AboutPage() {
  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="mc-panel p-6 space-y-3">
          <h1 className="font-pixel-title text-xl sm:text-2xl text-[#a8ff60] pixel-shadow-sm">
            ABOUT MOB.MY.ID
          </h1>
          <p className="text-xl text-[#d4e8cf]">
            <b>mob.my.id</b> is an interactive browser game &amp; mob encyclopedia where you don&apos;t
            just read about blocky mobs — you step into their eyes in first-person POV or meet them
            face-to-face in a 3D voxel arena.
          </p>
          <p className="text-lg text-[#a4bfa0]">
            This is <b>Version 0.1 — Zombie Edition</b>, our first playable vertical slice featuring
            the interactive peeking Zombie landing page, Shade Stealth POV mode, 5-slot Hotbar Meet
            mode, 3D Mob Book, unlockable Mob Dex, and Zombie Quiz / Mini Mobdle.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="mc-panel p-4 space-y-2">
            <Box className="w-5 h-5 text-[#a8ff60]" />
            <div className="font-pixel-ui text-xs text-white">100% ORIGINAL ART</div>
            <p className="text-base text-[#b3ccb0]">
              Every 16×16 block texture, Zombie rig, and Villager model is generated procedurally on
              HTML5 Canvas &amp; Three.js — zero ripped game assets.
            </p>
          </div>
          <div className="mc-panel p-4 space-y-2">
            <Volume2 className="w-5 h-5 text-[#ffd866]" />
            <div className="font-pixel-ui text-xs text-white">PROCEDURAL AUDIO</div>
            <p className="text-base text-[#b3ccb0]">
              All groans, fire sizzles, door bashes, and sword slashes are synthesized live in your
              browser with the Web Audio API.
            </p>
          </div>
          <div className="mc-panel p-4 space-y-2">
            <Sparkles className="w-5 h-5 text-[#93c5fd]" />
            <div className="font-pixel-ui text-xs text-white">OPEN ROADMAP</div>
            <p className="text-base text-[#b3ccb0]">
              Next up: Creeper, Enderman, Wolf, Bee, Daily Mobdle archive, and more biome arenas!
            </p>
          </div>
        </div>

        <div className="mc-panel p-5 border-l-4 border-[#f59e0b] space-y-2">
          <div className="flex items-center gap-2 font-pixel-ui text-xs text-[#ffd866]">
            <ShieldCheck className="w-4 h-4" /> LEGAL NOTICE
          </div>
          <p className="font-pixel-ui text-xs text-[#e5ede4] leading-relaxed">
            NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR
            MICROSOFT.
          </p>
          <p className="text-base text-[#a2baa0]">
            This fan-made educational &amp; entertainment site uses original voxel art, original
            character designs, and synthesized audio. All game-mechanic fun facts are factual
            references checked against community documentation.
          </p>
        </div>

        <div>
          <Link to="/" className="mc-btn mc-btn-green px-4 py-2.5 text-xs">
            ← Back to Peeking Zombie
          </Link>
        </div>
      </div>
    </Layout>
  );
}
