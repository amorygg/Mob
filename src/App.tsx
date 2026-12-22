import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { MobCatalogPage } from './pages/MobCatalogPage';
import { MobBookPage } from './pages/MobBookPage';
import { QuizPage } from './pages/QuizPage';
import { AboutPage } from './pages/AboutPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Lazy-load 3D game pages so landing & catalog load instantaneously
const PovGamePage = lazy(() =>
  import('./pages/PovGamePage').then((m) => ({ default: m.PovGamePage }))
);
const MeetGamePage = lazy(() =>
  import('./pages/MeetGamePage').then((m) => ({ default: m.MeetGamePage }))
);
const SiegeGamePage = lazy(() =>
  import('./pages/SiegeGamePage').then((m) => ({ default: m.SiegeGamePage }))
);
const SkeletonPovPage = lazy(() =>
  import('./pages/SkeletonPovPage').then((m) => ({ default: m.SkeletonPovPage }))
);
const SkeletonMeetPage = lazy(() =>
  import('./pages/SkeletonMeetPage').then((m) => ({ default: m.SkeletonMeetPage }))
);
const CreeperPovPage = lazy(() =>
  import('./pages/CreeperPovPage').then((m) => ({ default: m.CreeperPovPage }))
);
const CreeperMeetPage = lazy(() =>
  import('./pages/CreeperMeetPage').then((m) => ({ default: m.CreeperMeetPage }))
);
const EndermanPovPage = lazy(() =>
  import('./pages/EndermanPovPage').then((m) => ({ default: m.EndermanPovPage }))
);
const EndermanMeetPage = lazy(() =>
  import('./pages/EndermanMeetPage').then((m) => ({ default: m.EndermanMeetPage }))
);
const FriendlyPovPage = lazy(() =>
  import('./pages/FriendlyPovPage').then((m) => ({ default: m.FriendlyPovPage }))
);
const FriendlyMeetPage = lazy(() =>
  import('./pages/FriendlyMeetPage').then((m) => ({ default: m.FriendlyMeetPage }))
);
const CaveArenaPage = lazy(() =>
  import('./pages/CaveArenaPage').then((m) => ({ default: m.CaveArenaPage }))
);
const BiomesPage = lazy(() =>
  import('./pages/BiomesPage').then((m) => ({ default: m.BiomesPage }))
);
const WikiMobPovPage = lazy(() =>
  import('./pages/WikiMobPovPage').then((m) => ({ default: m.WikiMobPovPage }))
);

function GameLoader() {
  return (
    <div className="min-h-screen bg-[#070812] flex items-center justify-center">
      <div className="dungeons-card px-6 py-4 font-pixel-title text-xs text-[#9dff4d]">
        BUILDING VOXEL CHUNKS...
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<GameLoader />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/mobs" element={<MobCatalogPage />} />
          <Route path="/biomes" element={<BiomesPage />} />
          <Route path="/mob/:id" element={<MobBookPage />} />

          {/* Zombie Family (Zombie, Drowned, Husk, Zombie Villager) */}
          <Route path="/mob/zombie/pov" element={<PovGamePage variant="normal" />} />
          <Route path="/mob/zombie/meet" element={<MeetGamePage defaultVariant="normal" />} />
          <Route path="/mob/zombie/siege" element={<SiegeGamePage />} />
          <Route path="/mob/drowned/pov" element={<PovGamePage variant="drowned" />} />
          <Route path="/mob/drowned/meet" element={<MeetGamePage defaultVariant="drowned" />} />
          <Route path="/mob/husk/pov" element={<PovGamePage variant="husk" />} />
          <Route path="/mob/husk/meet" element={<MeetGamePage defaultVariant="husk" />} />
          <Route path="/mob/zombie-villager/pov" element={<PovGamePage variant="zombie-villager" />} />
          <Route path="/mob/zombie-villager/meet" element={<MeetGamePage defaultVariant="zombie-villager" />} />

          {/* Skeleton Family (Skeleton, Stray, Wither Skeleton, Bogged) */}
          <Route path="/mob/skeleton/pov" element={<SkeletonPovPage variant="normal" />} />
          <Route path="/mob/skeleton/meet" element={<SkeletonMeetPage variant="normal" />} />
          <Route path="/mob/stray/pov" element={<SkeletonPovPage variant="stray" />} />
          <Route path="/mob/stray/meet" element={<SkeletonMeetPage variant="stray" />} />
          <Route path="/mob/wither-skeleton/pov" element={<SkeletonPovPage variant="wither" />} />
          <Route path="/mob/wither-skeleton/meet" element={<SkeletonMeetPage variant="wither" />} />
          <Route path="/mob/bogged/pov" element={<SkeletonPovPage variant="bogged" />} />
          <Route path="/mob/bogged/meet" element={<SkeletonMeetPage variant="bogged" />} />

          {/* Creeper & Enderman */}
          <Route path="/mob/creeper/pov" element={<CreeperPovPage />} />
          <Route path="/mob/creeper/meet" element={<CreeperMeetPage />} />
          <Route path="/mob/enderman/pov" element={<EndermanPovPage />} />
          <Route path="/mob/enderman/meet" element={<EndermanMeetPage />} />

          {/* Village & Animals (Villager, Iron Golem, Pig, Cow, Cat, Wolf) */}
          <Route path="/mob/villager/pov" element={<FriendlyPovPage mobId="villager" />} />
          <Route path="/mob/villager/meet" element={<FriendlyMeetPage mobId="villager" />} />
          <Route path="/mob/iron-golem/pov" element={<FriendlyPovPage mobId="iron-golem" />} />
          <Route path="/mob/iron-golem/meet" element={<FriendlyMeetPage mobId="iron-golem" />} />
          <Route path="/mob/pig/pov" element={<FriendlyPovPage mobId="pig" />} />
          <Route path="/mob/pig/meet" element={<FriendlyMeetPage mobId="pig" />} />
          <Route path="/mob/cow/pov" element={<FriendlyPovPage mobId="cow" />} />
          <Route path="/mob/cow/meet" element={<FriendlyMeetPage mobId="cow" />} />
          <Route path="/mob/cat/pov" element={<FriendlyPovPage mobId="cat" />} />
          <Route path="/mob/cat/meet" element={<FriendlyMeetPage mobId="cat" />} />
          <Route path="/mob/wolf/pov" element={<FriendlyPovPage mobId="wolf" />} />
          <Route path="/mob/wolf/meet" element={<FriendlyMeetPage mobId="wolf" />} />

          {/* Universal First-Person 3D POV Mode for ALL 62 Minecraft Wiki Mobs! */}
          <Route path="/mob/:id/pov" element={<WikiMobPovPage />} />

          {/* Underground 3D Cave Explorer Arena */}
          <Route path="/arena/cave" element={<CaveArenaPage />} />

          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
