import { useState } from 'react';
import { Brain, Check, Copy, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { QUIZ_MOBS, QuizMobId } from '../data/mobs/catalog';
import { useGameStore } from '../store/gameStore';
import { useTranslation } from '../i18n/useTranslation';
import { soundEngine } from '../game/audio/soundEngine';

const MOBDLE_CLUES = [
  'Dimension: Overworld · Type: Hostile · Category: Undead',
  'Weakness: Direct Sunlight (unless wearing a helmet or standing in shade/water)',
  'Special Ability: Detects players from 40 blocks away & breaks wooden doors on Hard',
];

const MOBDLE_CHOICES = ['Skeleton', 'Creeper', 'Zombie', 'Enderman', 'Spider'];

export function QuizPage() {
  const { lang } = useTranslation();
  const unlockFact = useGameStore((s) => s.unlockFact);
  const unlockAchievement = useGameStore((s) => s.unlockAchievement);

  // Mini Mobdle State
  const [mobdleGuesses, setMobdleGuesses] = useState<string[]>([]);
  const [mobdleWon, setMobdleWon] = useState(false);

  // Quiz State (supports Zombie, Skeleton, Creeper & Enderman!)
  const [quizMob, setQuizMob] = useState<QuizMobId>('zombie');
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [copied, setCopied] = useState(false);

  const activeMobData = QUIZ_MOBS[quizMob];
  const currentQ = activeMobData.quiz[qIdx];
  const quizDone = results.length === activeMobData.quiz.length;

  const switchQuizMob = (m: QuizMobId) => {
    soundEngine.playClick();
    setQuizMob(m);
    setQIdx(0);
    setSelectedOpt(null);
    setResults([]);
    setCopied(false);
  };

  const handleMobdleGuess = (mob: string) => {
    if (mobdleWon || mobdleGuesses.includes(mob)) return;
    const next = [...mobdleGuesses, mob];
    setMobdleGuesses(next);
    if (mob === 'Zombie') {
      setMobdleWon(true);
      soundEngine.playWin();
      unlockAchievement('mobdle-solver', 'Daily Mobdle Solver', 'Guessed the Zombie silhouette in Mini Mobdle!');
    } else {
      soundEngine.playHit();
    }
  };

  const handleAnswer = (idx: number) => {
    if (selectedOpt !== null) return;
    setSelectedOpt(idx);
    const correct = idx === currentQ.answerIndex;
    if (correct) {
      soundEngine.playCureChime();
      unlockFact(currentQ.factId);
    } else {
      soundEngine.playLose();
    }
    setResults((r) => [...r, correct]);
  };

  const nextQuestion = () => {
    soundEngine.playClick();
    setSelectedOpt(null);
    if (qIdx + 1 < activeMobData.quiz.length) {
      setQIdx(qIdx + 1);
    }
  };

  const resetQuiz = () => {
    soundEngine.playClick();
    setQIdx(0);
    setSelectedOpt(null);
    setResults([]);
    setCopied(false);
  };

  const score = results.filter(Boolean).length;
  const emojiBar = results.map((ok) => (ok ? '🟩' : '⬛')).join('');
  const shareText = `Mob — ${activeMobData.name} Quiz ${score}/${activeMobData.quiz.length}\n${emojiBar}\nPlay: https://mob.my.id/mob/${quizMob}`;

  const copyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      soundEngine.playClick();
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const blurPx = mobdleWon ? 0 : Math.max(2, 14 - mobdleGuesses.length * 4);

  return (
    <Layout>
      <div className="space-y-6">
        {/* MINI DAILY MOBDLE PREVIEW */}
        <section className="mc-panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="px-2 py-0.5 bg-[#3b1d54] border border-[#9b59d6] font-pixel-ui text-[10px] text-[#f3e8ff]">
                DAILY MOBDLE · ZOMBIE PREVIEW
              </span>
              <h1 className="font-pixel-title text-lg sm:text-xl text-white mt-2">
                GUESS THE MYSTERY MOB
              </h1>
            </div>
            <button
              onClick={() => soundEngine.playZombieGroan(0.95)}
              className="mc-btn mc-btn-amber px-3 py-1.5 text-xs"
            >
              <Volume2 className="w-4 h-4" /> Play Sound Clue
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-4 flex flex-col items-center justify-center bg-[#101711] border-2 border-[#080c08] p-5">
              <img
                src="/favicon.svg"
                alt="Mystery Mob Silhouette"
                className="w-28 h-28 transition-all duration-300"
                style={{
                  filter: mobdleWon
                    ? 'none'
                    : `blur(${blurPx}px) brightness(${mobdleGuesses.length >= 2 ? 0.55 : 0.15})`,
                }}
              />
              <span className="mt-3 font-pixel-ui text-[10px] text-[#90b08a]">
                {mobdleWon ? 'IT IS THE ZOMBIE!' : `BLUR LEVEL: ${blurPx}px`}
              </span>
            </div>

            <div className="md:col-span-8 space-y-3">
              <div className="space-y-1.5">
                {MOBDLE_CLUES.slice(0, Math.min(MOBDLE_CLUES.length, mobdleGuesses.length + 1)).map(
                  (clue, i) => (
                    <div
                      key={i}
                      className="bg-[#152017] border border-[#324a36] px-3 py-2 text-lg text-[#d7ebd2]"
                    >
                      <span className="font-pixel-ui text-xs text-[#a8ff60] mr-2">CLUE {i + 1}:</span>
                      {clue}
                    </div>
                  )
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {MOBDLE_CHOICES.map((mob) => {
                  const tried = mobdleGuesses.includes(mob);
                  const isWin = tried && mob === 'Zombie';
                  return (
                    <button
                      key={mob}
                      disabled={tried || mobdleWon}
                      onClick={() => handleMobdleGuess(mob)}
                      className={`mc-btn px-3.5 py-2 text-xs ${
                        isWin
                          ? 'mc-btn-green'
                          : tried
                            ? 'mc-btn-danger'
                            : 'mc-btn-stone'
                      }`}
                    >
                      {mob}
                    </button>
                  );
                })}
              </div>

              {mobdleWon && (
                <div className="text-[#a8ff60] font-pixel-ui text-xs flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Solved in {mobdleGuesses.length} {mobdleGuesses.length === 1 ? 'try' : 'tries'}!
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 5-QUESTION MULTI-MOB FUN-FACT QUIZ */}
        <section className="mc-panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-pixel-title text-sm sm:text-base text-[#a8ff60] flex items-center gap-2">
                <Brain className="w-5 h-5" /> {activeMobData.name.toUpperCase()} QUIZ
              </h2>
              <div className="flex flex-wrap gap-1.5 ml-1">
                {(
                  [
                    { id: 'zombie', label: 'Zombie' },
                    { id: 'skeleton', label: 'Skeleton' },
                    { id: 'creeper', label: 'Creeper' },
                    { id: 'enderman', label: 'Enderman' },
                    { id: 'friendly', label: 'Village & Animals' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => switchQuizMob(m.id)}
                    className={`mc-btn px-2.5 py-1 text-[10px] ${
                      quizMob === m.id ? 'mc-btn-green' : 'mc-btn-stone'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <span className="font-pixel-ui text-xs text-[#ffd866]">
              {Math.min(results.length + (quizDone ? 0 : 1), activeMobData.quiz.length)} /{' '}
              {activeMobData.quiz.length}
            </span>
          </div>

          {!quizDone ? (
            <div className="space-y-4">
              <p className="text-2xl text-white leading-snug">
                {lang === 'id' ? currentQ.questionId : currentQ.question}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(lang === 'id' ? currentQ.optionsId : currentQ.options).map((opt, idx) => {
                  const picked = selectedOpt === idx;
                  const isRight = idx === currentQ.answerIndex;
                  let btnClass = 'mc-btn-stone';
                  if (selectedOpt !== null) {
                    if (isRight) btnClass = 'mc-btn-green';
                    else if (picked) btnClass = 'mc-btn-danger';
                  }

                  return (
                    <button
                      key={idx}
                      disabled={selectedOpt !== null}
                      onClick={() => handleAnswer(idx)}
                      className={`mc-btn ${btnClass} px-4 py-3 text-left justify-start text-sm`}
                    >
                      <span className="opacity-70 mr-1">{String.fromCharCode(65 + idx)}.</span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedOpt !== null && (
                <div className="bg-[#141f16] border-2 border-[#4ea832] p-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-lg text-[#d6ebd1] flex-1">
                    {lang === 'id' ? currentQ.explanationId : currentQ.explanation}
                  </p>
                  {qIdx + 1 < activeMobData.quiz.length && (
                    <button onClick={nextQuestion} className="mc-btn mc-btn-green px-4 py-2 text-xs">
                      Next Question →
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#121a13] border-2 border-[#4ea832] p-6 text-center space-y-4">
              <div className="font-pixel-title text-xl text-[#a8ff60]">
                SCORE: {score} / {activeMobData.quiz.length}
              </div>
              <div className="text-3xl tracking-widest">{emojiBar}</div>
              <p className="text-lg text-[#cde3c8]">
                {score === activeMobData.quiz.length
                  ? `Certified ${activeMobData.name} Scholar! Every Mob Dex fact from the quiz is now unlocked.`
                  : 'Nice run! Play POV & Meet modes to discover even more secrets.'}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <button onClick={copyShare} className="mc-btn mc-btn-green px-4 py-2.5 text-xs">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copied Score Card!' : 'Copy Emoji Score'}
                </button>
                <button onClick={resetQuiz} className="mc-btn mc-btn-stone px-4 py-2.5 text-xs">
                  <RotateCcw className="w-4 h-4" /> Play Again
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
