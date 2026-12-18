import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Info,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { CFTOrbitalDiagram } from '../components/CFTOrbitalDiagram';
import { FlowchartVisualizer } from '../components/FlowchartVisualizer';
import { KatexMath } from '../components/KatexMath';
import { FLOWCHART_NODE_META } from '../engine/data';
import { formatParsedLatex } from '../engine/parser';
import { solveFormula } from '../engine/predictor';
import type { FlowchartNodeId } from '../engine/types';

const QUICK_CHIPS: string[] = [
  '[FeCl4]-',
  '[Fe(OH)2]+',
  'Ni(CO)4',
  '[Ni(PPh3)2Cl2]',
  '[CoF3(H2O)3]',
  'MnO4-',
  '[Fe(NCS)6]3-',
  '[Fe(H2O)5(NO)]2+',
  '[PtCl3(C2H4)]-',
  '[Co(ox)3]3-',
];

interface SolverPageProps {
  formula: string;
  onChangeFormula: (next: string) => void;
  onRecordRecent: (formula: string, latex: string) => void;
  onOpenRuleInGuide: (nodeId: FlowchartNodeId) => void;
}

export function SolverPage({
  formula,
  onChangeFormula,
  onRecordRecent,
  onOpenRuleInGuide,
}: SolverPageProps) {
  const [noOverride, setNoOverride] = useState<boolean | undefined>(undefined);
  const [inspectedNodeId, setInspectedNodeId] = useState<FlowchartNodeId | null>(null);

  // Reset manual NO override whenever user changes the formula text
  useEffect(() => {
    setNoOverride(undefined);
    setInspectedNodeId(null);
  }, [formula]);

  const result = useMemo(() => solveFormula(formula, noOverride), [formula, noOverride]);

  const previewLatex = useMemo(() => {
    if (!result.ok) return null;
    return formatParsedLatex(result.parsed, result.noAsPlus);
  }, [result]);

  const handleCommitFormula = (target: string) => {
    const res = solveFormula(target);
    if (res.ok) {
      onRecordRecent(target, res.parsed.sphereLatex);
    }
  };

  const handleChipClick = (chip: string) => {
    onChangeFormula(chip);
    handleCommitFormula(chip);
  };

  const spinBadgeClass = (spin: 'low_spin' | 'high_spin' | 'na') => {
    if (spin === 'low_spin') {
      return 'border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]';
    }
    if (spin === 'high_spin') {
      return 'border-[var(--accent-amber-border)] bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]';
    }
    return 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]';
  };

  const inspectedMeta = inspectedNodeId ? FLOWCHART_NODE_META[inspectedNodeId] : null;

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-6 sm:px-8 sm:py-8">
      {/* Page Title */}
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Complex Solver
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            Enter a coordination formula to trace geometry, hybridisation, spin state, and CFT occupancy.
          </p>
        </div>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">
          CN 2–6 · 3d / 4d / 5d
        </span>
      </div>

      {/* Command-style Formula Input Block */}
      <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 shadow-2xs transition-colors focus-within:border-[var(--accent-cobalt)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-2.5">
            <Terminal className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <input
              type="text"
              value={formula}
              onChange={(e) => onChangeFormula(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleCommitFormula(formula);
                }
              }}
              placeholder="e.g. [Fe(CN)6]4-, K4[Fe(CN)6], MnO4-, [CoF3(H2O)3]..."
              aria-label="Coordination complex formula"
              className="w-full bg-transparent font-mono text-[15px] font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              spellCheck={false}
              autoComplete="off"
            />
            {formula && (
              <button
                type="button"
                onClick={() => onChangeFormula('')}
                className="rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                title="Clear input"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Live KaTeX Preview beside input */}
          {result.ok && previewLatex && (
            <div className="flex shrink-0 items-center gap-2 border-t border-[var(--border-hairline)] pt-2 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Parsed
              </span>
              <div className="rounded-md bg-[var(--bg-surface)] px-2.5 py-1 text-[15px] text-[var(--text-primary)]">
                <KatexMath math={previewLatex} />
              </div>
            </div>
          )}
        </div>

        {/* Inline Context Row: Counterions / Nitrosyl NO vs NO+ Toggle */}
        {result.ok && (result.parsed.hasNitrosyl || result.parsed.counterionNote || result.parsed.specialStructureNote) && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-xs">
            {result.parsed.counterionNote && (
              <span className="inline-flex items-center gap-1.5 rounded bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                <Info className="h-3 w-3 text-[var(--accent-cobalt)]" />
                {result.parsed.counterionNote}
              </span>
            )}
            {result.parsed.specialStructureNote && (
              <span className="inline-flex items-center gap-1.5 rounded bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                <Info className="h-3 w-3 text-[var(--accent-cobalt)]" />
                {result.parsed.specialStructureNote}
              </span>
            )}
            {result.parsed.hasNitrosyl && (
              <div className="ml-auto flex items-center gap-2">
                <span className="text-[11px] text-[var(--text-secondary)]">
                  Nitrosyl ligand:
                </span>
                <div className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setNoOverride(false)}
                    className={`rounded px-2 py-0.5 font-medium transition-colors ${
                      !result.noAsPlus
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-2xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Neutral NO (0)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoOverride(true)}
                    className={`rounded px-2 py-0.5 font-medium transition-colors ${
                      result.noAsPlus
                        ? 'bg-[var(--accent-cobalt-bg)] text-[var(--accent-cobalt)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    Nitrosonium NO⁺ (+1)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quick-Test JEE Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-medium text-[var(--text-muted)]">
          Quick test:
        </span>
        {QUICK_CHIPS.map((chip) => {
          const active = formula.trim() === chip;
          return (
            <button
              key={chip}
              type="button"
              onClick={() => handleChipClick(chip)}
              className={`rounded-md border px-2 py-1 font-mono text-[11.5px] transition-colors ${
                active
                  ? 'border-[var(--accent-cobalt-border)] bg-[var(--accent-cobalt-bg)] font-medium text-[var(--accent-cobalt)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              }`}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* Error State or Full Solved Workspace */}
      <AnimatePresence mode="wait">
        {!result.ok ? (
          <motion.div
            key="parse-error"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            className="mt-6 rounded-lg border border-[var(--accent-rose-border)] bg-[var(--accent-rose-bg)] p-4"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-rose)]" />
              <div>
                <div className="text-sm font-medium text-[var(--accent-rose)]">
                  {result.error}
                </div>
                {result.hint && (
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{result.hint}</p>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={`${result.parsed.normalizedInput}-${result.noAsPlus}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="mt-6 space-y-4"
          >
            {/* Non-blocking d-count warnings */}
            {result.prediction.warnings.length > 0 && (
              <div className="rounded-lg border border-[var(--accent-amber-border)] bg-[var(--accent-amber-bg)] px-3.5 py-2.5 text-xs text-[var(--accent-amber)]">
                {result.prediction.warnings[0]}
              </div>
            )}

            {/* Results Block: Notion Property Grid */}
            <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--border-hairline)] gap-px sm:grid-cols-2 xl:grid-cols-3">
              {/* 1. Geometry */}
              <div className="bg-[var(--bg-elevated)] p-4">
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Geometry
                </div>
                <div className="mt-1.5 text-[17px] font-semibold tracking-tight text-[var(--text-primary)]">
                  {result.prediction.geometryLabel}
                </div>
                <div className="mt-1 text-xs text-[var(--text-secondary)]">
                  Coordination Number {result.prediction.cn}
                </div>
              </div>

              {/* 2. Hybridisation */}
              <div className="bg-[var(--bg-elevated)] p-4">
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Hybridisation
                </div>
                <div className="mt-1.5 flex items-baseline gap-2 text-[19px] font-semibold text-[var(--text-primary)]">
                  <KatexMath math={result.prediction.hybridisationLatex} />
                  {result.prediction.hybridisationNote && (
                    <span className="text-xs font-normal text-[var(--text-secondary)]">
                      ({result.prediction.hybridisationNote})
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs text-[var(--text-secondary)]">
                  {result.prediction.hybridisation.startsWith('d')
                    ? 'Inner-orbital complex'
                    : result.prediction.cn >= 4 &&
                        (result.prediction.hybridisation === 'sp3d2' ||
                          result.prediction.hybridisation === 'sp3d')
                      ? 'Outer-orbital complex'
                      : 'Valence-shell orbital set'}
                </div>
              </div>

              {/* 3. Spin State */}
              <div className="bg-[var(--bg-elevated)] p-4">
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Spin State
                </div>
                <div className="mt-2">
                  <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-medium ${spinBadgeClass(
                      result.prediction.spin
                    )}`}
                  >
                    {result.prediction.spinLabel}
                  </span>
                </div>
                <div className="mt-1.5 text-xs text-[var(--text-secondary)]">
                  {result.prediction.spin === 'low_spin'
                    ? 'Spin-paired (Δ > P)'
                    : result.prediction.spin === 'high_spin'
                      ? 'Hund’s rule maximum spin'
                      : 'Fixed configuration regardless of ligand'}
                </div>
              </div>

              {/* 4. CFT Configuration */}
              <div className="bg-[var(--bg-elevated)] p-4">
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  CFT Configuration
                </div>
                <div className="mt-1.5 text-[15px] font-medium text-[var(--text-primary)]">
                  <KatexMath math={result.prediction.cftConfigLatex} />
                </div>
                <div className="mt-1 text-xs text-[var(--text-secondary)]">
                  Crystal field ground-state filling
                </div>
              </div>

              {/* 5. Metal State */}
              <div className="bg-[var(--bg-elevated)] p-4">
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Metal State & Donors
                </div>
                <div className="mt-1.5 flex items-center gap-2 text-[15px] font-medium text-[var(--text-primary)]">
                  <KatexMath
                    math={`\\text{${result.parsed.metal}}^{${
                      result.prediction.os === 0
                        ? '0'
                        : result.prediction.os > 0
                          ? `+${result.prediction.os}`
                          : `${result.prediction.os}`
                    }}\\,(${result.prediction.series}d^{${result.prediction.dElectrons}})`}
                  />
                  <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                    CN = {result.prediction.cn}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {result.prediction.donorSummary.map((d) => (
                    <span
                      key={d}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>

              {/* 6. Magnetic Moment */}
              <div className="bg-[var(--bg-elevated)] p-4">
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Magnetic Moment
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="text-[16px] font-semibold text-[var(--text-primary)]">
                    <KatexMath math={`\\mu = ${result.prediction.muBM.toFixed(2)}\\text{ BM}`} />
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                      result.prediction.isDiamagnetic
                        ? 'border-[var(--accent-emerald-border)] bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]'
                        : 'border-[var(--accent-cobalt-border)] bg-[var(--accent-cobalt-bg)] text-[var(--accent-cobalt)]'
                    }`}
                  >
                    {result.prediction.isDiamagnetic ? 'Diamagnetic' : 'Paramagnetic'}
                  </span>
                </div>
                <div className="mt-1 text-xs text-[var(--text-secondary)]">
                  <KatexMath
                    math={`u = ${result.prediction.unpaired}\\text{ unpaired }e^-\\;(\\sqrt{u(u+2)})`}
                  />
                </div>
              </div>
            </div>

            {/* CFT Orbital Diagram + Numbered Decision Trace Callout */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <CFTOrbitalDiagram
                  geometry={result.prediction.geometry}
                  dElectrons={result.prediction.dElectrons}
                  spin={result.prediction.spin}
                  orbitalOccupancies={result.prediction.orbitalOccupancies}
                />
              </div>

              <div className="flex flex-col rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 lg:col-span-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                    Decision Trace
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {result.prediction.steps.length} steps
                  </span>
                </div>

                <ol className="space-y-2.5">
                  {result.prediction.steps.map((step, idx) => {
                    const isFocused = inspectedNodeId === step.nodeId;
                    return (
                      <motion.li
                        key={`${step.nodeId}-${idx}`}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.2, delay: idx * 0.08 }}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setInspectedNodeId(isFocused ? null : step.nodeId)
                          }
                          className={`flex w-full items-start gap-2.5 rounded-md border p-2.5 text-left transition-colors ${
                            isFocused
                              ? 'border-[var(--accent-cobalt-border)] bg-[var(--accent-cobalt-bg)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] font-mono text-[10px] font-semibold text-[var(--accent-cobalt)] border border-[var(--border-hairline)]">
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[var(--text-primary)]">
                                {step.title}
                              </span>
                              <span className="shrink-0 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] border border-[var(--border-hairline)]">
                                {step.ruleTag}
                              </span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                              {step.detail}
                            </p>
                          </div>
                        </button>
                      </motion.li>
                    );
                  })}
                </ol>
              </div>
            </div>

            {/* Live Flowchart Path Visualizer */}
            <FlowchartVisualizer
              activeNodeIds={result.prediction.activeNodeIds}
              selectedNodeId={inspectedNodeId}
              onSelectNode={(id) => setInspectedNodeId(id === inspectedNodeId ? null : id)}
              traceKey={`${result.parsed.normalizedInput}-${result.noAsPlus}`}
            />

            {/* Fixed-slot node explanation callout (no layout jump on click) */}
            <div
              className={`flex min-h-[74px] flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 transition-colors ${
                inspectedMeta
                  ? 'border-[var(--accent-rose-border)] bg-[var(--accent-rose-bg)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
              }`}
            >
              {inspectedMeta ? (
                <>
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-rose)]">
                      <span>{inspectedMeta.shortTitle}</span>
                      <span className="rounded border border-[var(--accent-rose-border)] px-1.5 py-0.5 font-mono text-[10px]">
                        {inspectedMeta.ruleLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                      {inspectedMeta.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRuleInGuide(inspectedMeta.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--accent-rose-border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--accent-rose)] transition-colors hover:bg-[var(--bg-hover)]"
                  >
                    Read in Guide
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : (
                <div className="text-xs text-[var(--text-muted)]">
                  Click any node in the flowchart or Decision Trace above to inspect its rule.
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

