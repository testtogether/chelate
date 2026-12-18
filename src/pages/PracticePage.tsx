import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CFTOrbitalDiagram } from '../components/CFTOrbitalDiagram';
import { KatexMath } from '../components/KatexMath';
import {
  generateDynamicComplex,
  getBenchmarkDrills,
  type DrillComplex,
} from '../engine/benchmark';
import { GEOMETRY_LABELS, HYBRIDISATION_LATEX } from '../engine/data';
import type { GeometryType, HybridisationType, Prediction } from '../engine/types';

export type PracticeMode = 'geometry' | 'hybridisation' | 'cft' | 'all';
export type PoolMode = 'benchmark' | 'mixed';

interface SessionStats {
  correct: number;
  total: number;
  streak: number;
  bestStreak: number;
}

const STATS_STORAGE_KEY = 'chelate_practice_stats_v1';

function loadStats(): SessionStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return { correct: 0, total: 0, streak: 0, bestStreak: 0 };
    const parsed = JSON.parse(raw) as Partial<SessionStats>;
    return {
      correct: Number(parsed.correct) || 0,
      total: Number(parsed.total) || 0,
      streak: Number(parsed.streak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
    };
  } catch {
    return { correct: 0, total: 0, streak: 0, bestStreak: 0 };
  }
}

function deterministicShuffle<T>(items: T[], seedText: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = Math.abs(h) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface CftOption {
  key: string;
  latex: string;
  unpaired: number;
}

function buildGeometryOptions(pred: Prediction, seed: string): GeometryType[] {
  const poolByCn: Record<number, GeometryType[]> = {
    2: ['linear', 'trigonal_planar', 'tetrahedral', 'square_planar'],
    3: ['trigonal_planar', 'linear', 'tetrahedral', 'tbp'],
    4: ['tetrahedral', 'square_planar', 'tbp', 'trigonal_planar'],
    5: ['tbp', 'sq_pyr', 'both_tbp_sq_pyr', 'octahedral'],
    6: ['octahedral', 'tbp', 'sq_pyr', 'square_planar'],
  };
  const base = poolByCn[pred.cn] ?? ['octahedral', 'tetrahedral', 'square_planar', 'tbp'];
  const opts = Array.from(new Set<GeometryType>([pred.geometry, ...base])).slice(0, 4);
  return deterministicShuffle(opts, `geom:${seed}`);
}

function buildHybridisationOptions(pred: Prediction, seed: string): HybridisationType[] {
  const poolByCn: Record<number, HybridisationType[]> = {
    2: ['sp', 'sp2', 'sp3', 'dsp2'],
    3: ['sp2', 'sp', 'sp3', 'dsp2'],
    4: ['dsp2', 'sp3', 'd3s', 'dsp3'],
    5: ['dsp3', 'sp3d', 'd2sp3', 'dsp2'],
    6: ['d2sp3', 'sp3d2', 'dsp3', 'dsp2'],
  };
  const base = poolByCn[pred.cn] ?? ['d2sp3', 'sp3d2', 'dsp2', 'sp3'];
  const opts = Array.from(new Set<HybridisationType>([pred.hybridisation, ...base])).slice(0, 4);
  return deterministicShuffle(opts, `hyb:${seed}`);
}

function buildCftOptions(pred: Prediction, seed: string): CftOption[] {
  const trueKey = `${pred.cftConfig}|${pred.unpaired}`;
  const candidates: CftOption[] = [
    {
      key: trueKey,
      latex: `${pred.cftConfigLatex}\\;(u = ${pred.unpaired})`,
      unpaired: pred.unpaired,
    },
  ];

  const d = Math.max(0, Math.min(10, pred.dElectrons));
  const pushCandidate = (key: string, latex: string, unpaired: number) => {
    if (!candidates.some((c) => c.key === key)) {
      candidates.push({ key, latex, unpaired });
    }
  };

  if (pred.geometry === 'octahedral') {
    // Include opposite spin / wrong pairing options
    if (d >= 4 && d <= 7) {
      if (d === 4) {
        pushCandidate('t2g^4 eg^0|2', 't_{2g}^{4}\\,e_{g}^{0}\\;(u = 2)', 2);
        pushCandidate('t2g^3 eg^1|4', 't_{2g}^{3}\\,e_{g}^{1}\\;(u = 4)', 4);
        pushCandidate('t2g^2 eg^2|4', 't_{2g}^{2}\\,e_{g}^{2}\\;(u = 4)', 4);
      } else if (d === 5) {
        pushCandidate('t2g^5 eg^0|1', 't_{2g}^{5}\\,e_{g}^{0}\\;(u = 1)', 1);
        pushCandidate('t2g^3 eg^2|5', 't_{2g}^{3}\\,e_{g}^{2}\\;(u = 5)', 5);
        pushCandidate('t2g^4 eg^1|3', 't_{2g}^{4}\\,e_{g}^{1}\\;(u = 3)', 3);
      } else if (d === 6) {
        pushCandidate('t2g^6 eg^0|0', 't_{2g}^{6}\\,e_{g}^{0}\\;(u = 0)', 0);
        pushCandidate('t2g^4 eg^2|4', 't_{2g}^{4}\\,e_{g}^{2}\\;(u = 4)', 4);
        pushCandidate('t2g^5 eg^1|2', 't_{2g}^{5}\\,e_{g}^{1}\\;(u = 2)', 2);
      } else {
        pushCandidate('t2g^6 eg^1|1', 't_{2g}^{6}\\,e_{g}^{1}\\;(u = 1)', 1);
        pushCandidate('t2g^5 eg^2|3', 't_{2g}^{5}\\,e_{g}^{2}\\;(u = 3)', 3);
        pushCandidate('t2g^4 eg^3|3', 't_{2g}^{4}\\,e_{g}^{3}\\;(u = 3)', 3);
      }
    }
    pushCandidate('t2g^6 eg^2|2', 't_{2g}^{6}\\,e_{g}^{2}\\;(u = 2)', 2);
    pushCandidate('t2g^3 eg^0|3', 't_{2g}^{3}\\,e_{g}^{0}\\;(u = 3)', 3);
    pushCandidate('t2g^6 eg^0|0', 't_{2g}^{6}\\,e_{g}^{0}\\;(u = 0)', 0);
    pushCandidate('t2g^5 eg^2|3', 't_{2g}^{5}\\,e_{g}^{2}\\;(u = 3)', 3);
  } else if (pred.geometry === 'tetrahedral' || pred.geometry === 'square_planar') {
    if (d === 8) {
      pushCandidate('e^4 t2^4|2', 'e^{4}\\,t_{2}^{4}\\;(u = 2)', 2);
      pushCandidate(
        '(dxz,dyz)^4 dz2^2 dxy^2 dx2-y2^0|0',
        '(d_{xz},d_{yz})^{4}\\,d_{z^2}^{2}\\,d_{xy}^{2}\\,d_{x^2-y^2}^{0}\\;(u = 0)',
        0
      );
      pushCandidate(
        '(dxz,dyz)^4 dz2^2 dxy^1 dx2-y2^1|2',
        '(d_{xz},d_{yz})^{4}\\,d_{z^2}^{2}\\,d_{xy}^{1}\\,d_{x^2-y^2}^{1}\\;(u = 2)',
        2
      );
      pushCandidate('t2g^6 eg^2|2', 't_{2g}^{6}\\,e_{g}^{2}\\;(u = 2)', 2);
    } else if (d === 9) {
      pushCandidate('e^4 t2^5|1', 'e^{4}\\,t_{2}^{5}\\;(u = 1)', 1);
      pushCandidate(
        '(dxz,dyz)^4 dz2^2 dxy^2 dx2-y2^1|1',
        '(d_{xz},d_{yz})^{4}\\,d_{z^2}^{2}\\,d_{xy}^{2}\\,d_{x^2-y^2}^{1}\\;(u = 1)',
        1
      );
      pushCandidate('e^3 t2^6|1', 'e^{3}\\,t_{2}^{6}\\;(u = 1)', 1);
      pushCandidate('t2g^6 eg^3|1', 't_{2g}^{6}\\,e_{g}^{3}\\;(u = 1)', 1);
    } else if (d === 7) {
      pushCandidate('e^4 t2^3|3', 'e^{4}\\,t_{2}^{3}\\;(u = 3)', 3);
      pushCandidate(
        '(dxz,dyz)^4 dz2^2 dxy^1 dx2-y2^0|1',
        '(d_{xz},d_{yz})^{4}\\,d_{z^2}^{2}\\,d_{xy}^{1}\\,d_{x^2-y^2}^{0}\\;(u = 1)',
        1
      );
      pushCandidate('e^4 t2^3|1', 'e^{4}\\,t_{2}^{3}\\;(u = 1)', 1);
      pushCandidate('t2g^5 eg^2|3', 't_{2g}^{5}\\,e_{g}^{2}\\;(u = 3)', 3);
    } else if (d === 10) {
      pushCandidate('e^4 t2^6|0', 'e^{4}\\,t_{2}^{6}\\;(u = 0)', 0);
      pushCandidate('e^4 t2^4|2', 'e^{4}\\,t_{2}^{4}\\;(u = 2)', 2);
      pushCandidate('t2g^6 eg^2|2', 't_{2g}^{6}\\,e_{g}^{2}\\;(u = 2)', 2);
      pushCandidate('e^2 t2^6|2', 'e^{2}\\,t_{2}^{6}\\;(u = 2)', 2);
    } else {
      pushCandidate('e^0 t2^0|0', 'e^{0}\\,t_{2}^{0}\\;(u = 0)', 0);
      pushCandidate('e^2 t2^3|5', 'e^{2}\\,t_{2}^{3}\\;(u = 5)', 5);
      pushCandidate('e^2 t2^2|4', 'e^{2}\\,t_{2}^{2}\\;(u = 4)', 4);
      pushCandidate('e^4 t2^2|2', 'e^{4}\\,t_{2}^{2}\\;(u = 2)', 2);
    }
  } else {
    // CN = 2, 3, 5
    const altU = pred.unpaired === 0 ? 2 : pred.unpaired === 1 ? 3 : 0;
    pushCandidate(
      `alt1_${d}|${altU}`,
      `${pred.cftConfigLatex.split('\\;')[0]}\\;(u = ${altU})`,
      altU
    );
    pushCandidate(
      `alt2_${d}|${(altU + 1) % 5}`,
      `d^{${d}}\\;(\\text{alt spin},\\;u = ${(altU + 1) % 5})`,
      (altU + 1) % 5
    );
    pushCandidate(`alt3_${d}|${d <= 5 ? d : 10 - d}`, `d^{${d}}\\;(u = ${d <= 5 ? d : 10 - d})`, d <= 5 ? d : 10 - d);
    pushCandidate('e^4 t2^6|0', 'e^{4}\\,t_{2}^{6}\\;(u = 0)', 0);
  }

  return deterministicShuffle(candidates.slice(0, 4), `cft:${seed}`);
}

interface PracticePageProps {
  onOpenInSolver: (formula: string) => void;
}

export function PracticePage({ onOpenInSolver }: PracticePageProps) {
  const benchmarkDrills = useMemo(() => getBenchmarkDrills(), []);

  const [mode, setMode] = useState<PracticeMode>('geometry');
  const [poolMode, setPoolMode] = useState<PoolMode>('benchmark');
  const [stats, setStats] = useState<SessionStats>(loadStats);

  // Queue state so benchmark complexes don't repeat back-to-back
  const [questionIndex, setQuestionIndex] = useState(0);
  const [currentDrill, setCurrentDrill] = useState<DrillComplex>(() => {
    const idx = Math.floor(Math.random() * benchmarkDrills.length);
    return benchmarkDrills[idx];
  });

  // Selection states
  const [selectedGeom, setSelectedGeom] = useState<GeometryType | null>(null);
  const [selectedHyb, setSelectedHyb] = useState<HybridisationType | null>(null);
  const [selectedCftKey, setSelectedCftKey] = useState<string | null>(null);

  const [submitted, setSubmitted] = useState(false);
  const [showTrace, setShowTrace] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage quota errors
    }
  }, [stats]);

  const seed = `${currentDrill.id}:${questionIndex}`;
  const geomOptions = useMemo(
    () => buildGeometryOptions(currentDrill.prediction, seed),
    [currentDrill.prediction, seed]
  );
  const hybOptions = useMemo(
    () => buildHybridisationOptions(currentDrill.prediction, seed),
    [currentDrill.prediction, seed]
  );
  const cftOptions = useMemo(
    () => buildCftOptions(currentDrill.prediction, seed),
    [currentDrill.prediction, seed]
  );

  const trueCftKey = `${currentDrill.prediction.cftConfig}|${currentDrill.prediction.unpaired}`;

  const pickNextQuestion = useCallback(
    (nextPool: PoolMode = poolMode) => {
      let next: DrillComplex;
      if (nextPool === 'mixed' && Math.random() < 0.45) {
        next = generateDynamicComplex();
      } else {
        const candidates = benchmarkDrills.filter((b) => b.formula !== currentDrill.formula);
        next = candidates[Math.floor(Math.random() * candidates.length)] ?? benchmarkDrills[0];
      }
      setCurrentDrill(next);
      setQuestionIndex((i) => i + 1);
      setSelectedGeom(null);
      setSelectedHyb(null);
      setSelectedCftKey(null);
      setSubmitted(false);
      setShowTrace(false);
    },
    [benchmarkDrills, currentDrill.formula, poolMode]
  );

  const canSubmit = useMemo(() => {
    if (submitted) return false;
    if (mode === 'geometry') return selectedGeom !== null;
    if (mode === 'hybridisation') return selectedHyb !== null;
    if (mode === 'cft') return selectedCftKey !== null;
    return selectedGeom !== null && selectedHyb !== null && selectedCftKey !== null;
  }, [mode, selectedCftKey, selectedGeom, selectedHyb, submitted]);

  const gradeResult = useMemo(() => {
    const geomOk = selectedGeom === currentDrill.prediction.geometry;
    const hybOk = selectedHyb === currentDrill.prediction.hybridisation;
    const cftOk = selectedCftKey === trueCftKey;
    const allOk =
      mode === 'geometry'
        ? geomOk
        : mode === 'hybridisation'
          ? hybOk
          : mode === 'cft'
            ? cftOk
            : geomOk && hybOk && cftOk;
    const partialCount = [geomOk, hybOk, cftOk].filter(Boolean).length;
    return { geomOk, hybOk, cftOk, allOk, partialCount };
  }, [currentDrill.prediction, mode, selectedCftKey, selectedGeom, selectedHyb, trueCftKey]);

  const handleSubmit = useCallback(() => {
    if (!canSubmit) return;
    setSubmitted(true);
    setShowTrace(!gradeResult.allOk);

    setStats((prev) => {
      const nextStreak = gradeResult.allOk ? prev.streak + 1 : 0;
      return {
        correct: prev.correct + (gradeResult.allOk ? 1 : 0),
        total: prev.total + 1,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
      };
    });
  }, [canSubmit, gradeResult.allOk]);

  // Keyboard shortcuts: 1-4 select option (in single modes), Enter submits or advances
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (['1', '2', '3', '4'].includes(e.key) && !submitted && mode !== 'all') {
        const idx = Number(e.key) - 1;
        if (mode === 'geometry' && geomOptions[idx]) {
          setSelectedGeom(geomOptions[idx]);
        } else if (mode === 'hybridisation' && hybOptions[idx]) {
          setSelectedHyb(hybOptions[idx]);
        } else if (mode === 'cft' && cftOptions[idx]) {
          setSelectedCftKey(cftOptions[idx].key);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!submitted) {
          handleSubmit();
        } else {
          pickNextQuestion();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cftOptions, geomOptions, handleSubmit, hybOptions, mode, pickNextQuestion, submitted]);

  const accuracyPct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;

  const MODES: Array<{ id: PracticeMode; label: string }> = [
    { id: 'geometry', label: 'Geometry' },
    { id: 'hybridisation', label: 'Hybridisation' },
    { id: 'cft', label: 'CFT Config & Unpaired e⁻' },
    { id: 'all', label: 'All (Full Gauntlet)' },
  ];

  const handleModeChange = (nextMode: PracticeMode) => {
    setMode(nextMode);
    setSelectedGeom(null);
    setSelectedHyb(null);
    setSelectedCftKey(null);
    setSubmitted(false);
    setShowTrace(false);
  };

  return (
    <div className="mx-auto max-w-[920px] px-4 py-6 sm:px-8 sm:py-8">
      {/* Header & Session Telemetry Strip */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Practice Arena
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            Every answer is graded live by the deterministic flowchart engine.
          </p>
        </div>

        {/* Compact Notion Status Strip */}
        <div className="flex flex-wrap items-center divide-x divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs">
          <div className="px-3 py-1.5">
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Score
            </span>
            <div className="font-mono font-semibold text-[var(--text-primary)]">
              {stats.correct}/{stats.total}
            </div>
          </div>
          <div className="px-3 py-1.5">
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Accuracy
            </span>
            <div className="font-mono font-semibold text-[var(--text-primary)]">
              {accuracyPct}%
            </div>
          </div>
          <div className="px-3 py-1.5">
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Streak
            </span>
            <div className="font-mono font-semibold text-[var(--accent-cobalt)]">
              {stats.streak}
            </div>
          </div>
          <div className="px-3 py-1.5">
            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Best
            </span>
            <div className="font-mono font-semibold text-[var(--text-primary)]">
              {stats.bestStreak}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStats({ correct: 0, total: 0, streak: 0, bestStreak: 0 })}
            className="px-2.5 py-2 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
            title="Reset session telemetry"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mode Selector + Pool Toggle */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        {/* Segmented Mode Bar */}
        <div className="inline-flex flex-wrap rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeChange(m.id)}
                className={`relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="practice-mode-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-2xs"
                  />
                )}
                <span className="relative z-10">{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Question Pool Toggle */}
        <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setPoolMode('benchmark');
              pickNextQuestion('benchmark');
            }}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              poolMode === 'benchmark'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-2xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            JEE Traps & PYQs (53)
          </button>
          <button
            type="button"
            onClick={() => {
              setPoolMode('mixed');
              pickNextQuestion('mixed');
            }}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
              poolMode === 'mixed'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-2xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sparkles className="h-3 w-3 text-[var(--accent-cobalt)]" />
            Mixed Practice
          </button>
        </div>
      </div>

      {/* Active Drill Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={seed}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
          className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 sm:p-6"
        >
          {/* Complex Prompt Display */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Determine {mode === 'all' ? 'Geometry, Hybridisation & CFT State' : MODES.find((m) => m.id === mode)?.label}
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-3">
                <span className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  <KatexMath math={currentDrill.latexFormula} />
                </span>
                {currentDrill.formula.includes('per Mn') && (
                  <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
                    per Mn center
                  </span>
                )}
              </div>
            </div>

            {submitted && (
              <div className="flex items-center gap-2">
                <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)]">
                  {currentDrill.source}
                </span>
              </div>
            )}
          </div>

          {/* Options Area */}
          <div className="mt-5 space-y-5">
            {(mode === 'geometry' || mode === 'all') && (
              <div>
                {mode === 'all' && (
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                    <span>1. Geometry</span>
                    {submitted && (
                      <span
                        className={
                          gradeResult.geomOk
                            ? 'text-[var(--accent-emerald)]'
                            : 'text-[var(--accent-rose)]'
                        }
                      >
                        {gradeResult.geomOk
                          ? 'Correct'
                          : `Expected: ${currentDrill.prediction.geometryLabel}`}
                      </span>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {geomOptions.map((opt, idx) => {
                    const isSelected = selectedGeom === opt;
                    const isCorrect = opt === currentDrill.prediction.geometry;
                    let cardStyle =
                      'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]';
                    if (submitted) {
                      if (isCorrect) {
                        cardStyle =
                          'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]';
                      } else if (isSelected && !isCorrect) {
                        cardStyle =
                          'border-[var(--accent-rose)] bg-[var(--accent-rose-bg)] text-[var(--accent-rose)]';
                      }
                    } else if (isSelected) {
                      cardStyle =
                        'border-[var(--accent-cobalt)] bg-[var(--accent-cobalt-bg)] text-[var(--accent-cobalt)]';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() => setSelectedGeom(opt)}
                        className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${cardStyle}`}
                      >
                        <span>{GEOMETRY_LABELS[opt]}</span>
                        {mode !== 'all' && (
                          <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                            {idx + 1}
                          </kbd>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(mode === 'hybridisation' || mode === 'all') && (
              <div>
                {mode === 'all' && (
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                    <span>2. Hybridisation</span>
                    {submitted && (
                      <span
                        className={
                          gradeResult.hybOk
                            ? 'text-[var(--accent-emerald)]'
                            : 'text-[var(--accent-rose)]'
                        }
                      >
                        {gradeResult.hybOk ? (
                          'Correct'
                        ) : (
                          <>
                            Expected:{' '}
                            <KatexMath math={currentDrill.prediction.hybridisationLatex} />
                          </>
                        )}
                      </span>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {hybOptions.map((opt, idx) => {
                    const isSelected = selectedHyb === opt;
                    const isCorrect = opt === currentDrill.prediction.hybridisation;
                    let cardStyle =
                      'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]';
                    if (submitted) {
                      if (isCorrect) {
                        cardStyle =
                          'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]';
                      } else if (isSelected && !isCorrect) {
                        cardStyle =
                          'border-[var(--accent-rose)] bg-[var(--accent-rose-bg)] text-[var(--accent-rose)]';
                      }
                    } else if (isSelected) {
                      cardStyle =
                        'border-[var(--accent-cobalt)] bg-[var(--accent-cobalt-bg)] text-[var(--accent-cobalt)]';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() => setSelectedHyb(opt)}
                        className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-[15px] font-medium transition-colors ${cardStyle}`}
                      >
                        <KatexMath math={HYBRIDISATION_LATEX[opt]} />
                        {mode !== 'all' && (
                          <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                            {idx + 1}
                          </kbd>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(mode === 'cft' || mode === 'all') && (
              <div>
                {mode === 'all' && (
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
                    <span>3. CFT Config & Unpaired e⁻</span>
                    {submitted && (
                      <span
                        className={
                          gradeResult.cftOk
                            ? 'text-[var(--accent-emerald)]'
                            : 'text-[var(--accent-rose)]'
                        }
                      >
                        {gradeResult.cftOk ? (
                          'Correct'
                        ) : (
                          <>
                            Expected:{' '}
                            <KatexMath
                              math={`${currentDrill.prediction.cftConfigLatex}\\;(u=${currentDrill.prediction.unpaired})`}
                            />
                          </>
                        )}
                      </span>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {cftOptions.map((opt, idx) => {
                    const isSelected = selectedCftKey === opt.key;
                    const isCorrect = opt.key === trueCftKey;
                    let cardStyle =
                      'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]';
                    if (submitted) {
                      if (isCorrect) {
                        cardStyle =
                          'border-[var(--accent-emerald)] bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]';
                      } else if (isSelected && !isCorrect) {
                        cardStyle =
                          'border-[var(--accent-rose)] bg-[var(--accent-rose-bg)] text-[var(--accent-rose)]';
                      }
                    } else if (isSelected) {
                      cardStyle =
                        'border-[var(--accent-cobalt)] bg-[var(--accent-cobalt-bg)] text-[var(--accent-cobalt)]';
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={submitted}
                        onClick={() => setSelectedCftKey(opt.key)}
                        className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-[13.5px] font-medium transition-colors ${cardStyle}`}
                      >
                        <KatexMath math={opt.latex} />
                        {mode !== 'all' && (
                          <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                            {idx + 1}
                          </kbd>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            <div className="text-[11px] text-[var(--text-muted)]">
              {mode !== 'all' && !submitted
                ? 'Press 1–4 to pick, Enter to submit'
                : submitted
                  ? 'Press Enter for next complex'
                  : 'Select all 3 properties, then press Enter'}
            </div>

            <div className="flex items-center gap-2">
              {!submitted ? (
                <>
                  <button
                    type="button"
                    onClick={() => pickNextQuestion()}
                    className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    disabled={!canSubmit}
                    onClick={handleSubmit}
                    className="inline-flex items-center gap-2 rounded-md bg-[var(--accent-cobalt)] px-4 py-1.5 text-xs font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Check Answer
                    <kbd className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px]">
                      ↵
                    </kbd>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setShowTrace((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    {showTrace ? 'Hide' : 'Show'} Flowchart Trace
                    {showTrace ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInSolver(currentDrill.formula)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    Open in Solver
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => pickNextQuestion()}
                    className="inline-flex items-center gap-2 rounded-md bg-[var(--accent-cobalt)] px-4 py-1.5 text-xs font-medium text-white"
                  >
                    Next Complex
                    <kbd className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px]">
                      ↵
                    </kbd>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Instant Diagnostic Verdict + Inline Trace + CFT Orbital Diagram */}
          <AnimatePresence>
            {submitted && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <div
                  className={`mt-5 rounded-lg border p-3.5 ${
                    gradeResult.allOk
                      ? 'border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-bg)]'
                      : 'border-[var(--accent-rose-border)] bg-[var(--accent-rose-bg)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {gradeResult.allOk ? (
                        <CheckCircle2 className="h-4 w-4 text-[var(--accent-emerald)]" />
                      ) : (
                        <XCircle className="h-4 w-4 text-[var(--accent-rose)]" />
                      )}
                      <span
                        className={`text-sm font-semibold ${
                          gradeResult.allOk
                            ? 'text-[var(--accent-emerald)]'
                            : 'text-[var(--accent-rose)]'
                        }`}
                      >
                        {gradeResult.allOk
                          ? mode === 'all'
                            ? '3/3 Perfect'
                            : 'Correct'
                          : mode === 'all'
                            ? `${gradeResult.partialCount}/3 Partial`
                            : 'Incorrect'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-primary)]">
                      <span>{currentDrill.prediction.geometryLabel}</span>
                      <span>·</span>
                      <KatexMath math={currentDrill.prediction.hybridisationLatex} />
                      <span>·</span>
                      <KatexMath math={currentDrill.prediction.cftConfigLatex} />
                      <span>·</span>
                      <KatexMath
                        math={`u=${currentDrill.prediction.unpaired}\\;(\\mu=${currentDrill.prediction.muBM.toFixed(2)}\\text{ BM})`}
                      />
                    </div>
                  </div>
                </div>

                {showTrace && (
                  <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 lg:col-span-5">
                      <div className="mb-2.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                        Algorithm Trace
                      </div>
                      <ol className="space-y-2">
                        {currentDrill.prediction.steps.map((s, i) => (
                          <li key={`${s.nodeId}-${i}`} className="flex gap-2 text-xs">
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] font-mono text-[10px] font-semibold text-[var(--accent-cobalt)]">
                              {i + 1}
                            </span>
                            <div>
                              <span className="font-semibold text-[var(--text-primary)]">
                                {s.title}:{' '}
                              </span>
                              <span className="text-[var(--text-secondary)]">{s.detail}</span>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div className="lg:col-span-7">
                      <CFTOrbitalDiagram
                        geometry={currentDrill.prediction.geometry}
                        dElectrons={currentDrill.prediction.dElectrons}
                        spin={currentDrill.prediction.spin}
                        orbitalOccupancies={currentDrill.prediction.orbitalOccupancies}
                        compact
                      />
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

