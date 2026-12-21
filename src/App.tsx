import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { MobBookPage } from './pages/MobBookPage';
import { QuizPage } from './pages/QuizPage';
import { AboutPage } from './pages/AboutPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Lazy-load 3D game pages so the peeking Zombie landing page loads fast
const PovGamePage = lazy(() =>
  import('./pages/PovGamePage').then((m) => ({ default: m.PovGamePage }))
);
const MeetGamePage = lazy(() =>
  import('./pages/MeetGamePage').then((m) => ({ default: m.MeetGamePage }))
);

function GameLoader() {
  return (
    <div className="min-h-screen bg-[#0d130e] flex items-center justify-center">
      <div className="mc-panel px-6 py-4 font-pixel-title text-xs text-[#a8ff60]">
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
          <Route path="/mobs" element={<Navigate to="/mob/zombie" replace />} />
          <Route path="/mob/zombie" element={<MobBookPage />} />
          <Route path="/mob/zombie/pov" element={<PovGamePage />} />
          <Route path="/mob/zombie/meet" element={<MeetGamePage />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
