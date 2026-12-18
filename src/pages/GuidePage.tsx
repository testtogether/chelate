import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronRight, Layers } from 'lucide-react';
import { CFTOrbitalDiagram } from '../components/CFTOrbitalDiagram';
import { FlowchartVisualizer } from '../components/FlowchartVisualizer';
import { KatexMath } from '../components/KatexMath';
import { FLOWCHART_NODE_META } from '../engine/data';
import { predictComplex } from '../engine/predictor';
import type { CanonicalLigandId, FlowchartNodeId } from '../engine/types';

interface GuidePageProps {
  initialNodeId?: FlowchartNodeId | null;
  onTryExample: (formula: string) => void;
}

const TOC_ITEMS = [
  { id: 'master-flowchart', label: '1. Interactive Master Flowchart' },
  { id: 'rule-tables', label: '2. CN = 4 & CN = 6 Rule Tables' },
  { id: 'jee-traps', label: '3. Chemical Reasoning & JEE Traps' },
  { id: 'cft-comparison', label: '4. Side-by-Side CFT Splitting Lab' },
];

interface ToggleTopic {
  id: string;
  titleLatex?: string;
  titlePrefix: string;
  tag: string;
  paragraphs: Array<{ text: string; formulaLatex?: string }>;
  examples: string[];
}

const TOGGLE_TOPICS: ToggleTopic[] = [
  {
    id: 'dn-universal',
    titlePrefix: 'Why dⁿ = Group No. − OS works universally (4s → 3d shift in Ni(CO)₄ and [Fe(CO)₄]²⁻)',
    tag: 'Pre-Step',
    paragraphs: [
      {
        text: 'In a free transition metal atom like Ni (Z = 28), the ground configuration is [Ar] 3d⁸ 4s². However, as neutral or anionic π-acceptor ligands approach along coordination axes, the diffuse 4s orbital experiences much stronger electrostatic repulsion than the compact 3d orbitals, pushing 4s above 3d in energy.',
      },
      {
        text: 'As a result, the two 4s electrons drop cleanly into 3d before hybridisation occurs: Ni(0) becomes 3d¹⁰ (vacating 4s and 4p for sp³ tetrahedral bonding in Ni(CO)₄), and Fe(−2) in [Fe(CO)₄]²⁻ becomes 8 − (−2) = 10 electrons in 3d¹⁰ (also tetrahedral sp³). Because all valence electrons end up in d orbitals inside any complex, dⁿ = Group No. − OS gives the exact effective d-count across negative, zero, and positive oxidation states alike.',
      },
    ],
    examples: ['Ni(CO)4', '[Fe(CO)4]2-', 'Co(CO)3(NO)'],
  },
  {
    id: '4d-5d-pairing',
    titlePrefix: 'Why 4d and 5d metals always pair (Δ₀ > P), yet [Pt(PPh₃)₄] stays tetrahedral',
    tag: '4d / 5d Rule',
    paragraphs: [
      {
        text: 'Descending from 3d to 4d and 5d, the d orbitals become radially larger and overlap much more strongly with ligand orbitals—increasing Δ₀ by roughly 30–50% per row. Simultaneously, the larger orbital volume reduces inter-electronic repulsion inside an orbital, lowering the pairing energy P.',
      },
      {
        text: 'With Δ > P even for weak halides (like Cl⁻ in [PtCl₄]²⁻ or [PtCl₆]²⁻), 4d⁸/5d⁸ CN = 4 complexes always pair into dsp² square planar, and 4d/5d d⁴–d⁷ CN = 6 complexes always go Low Spin d²sp³. The classic JEE trap is [Pt(PPh₃)₄]: Pt(0) is 5d¹⁰, NOT 5d⁸. With all five 5d orbitals completely filled, no inner d orbital can be vacated for dsp², forcing sp³ tetrahedral geometry.',
      },
    ],
    examples: ['[PtCl4]2-', '[PtCl6]2-', '[Pt(PPh3)4]'],
  },
  {
    id: 'co3-vs-fe3-tie',
    titlePrefix: 'Why Co³⁺ pairs with O-donors (H₂O, ox²⁻) while Fe³⁺ stays high spin — and the [CoF₃(H₂O)₃] exception',
    tag: 'CN = 6 Trap',
    paragraphs: [
      {
        text: 'Co³⁺ (3d⁶) sits at a sweet spot: its high +3 charge pulls ligands closer than M²⁺ ions, and the low-spin t₂g⁶ state gains the maximum possible Octahedral CFSE (−2.4 Δ₀ + 2P vs −0.4 Δ₀ in high spin). This extra stabilization flips Δ₀ > P even for moderate O-donors like H₂O and C₂O₄²⁻ (ox²⁻), making [Co(H₂O)₆]³⁺ and [Co(ox)₃]³⁻ diamagnetic d²sp³.',
      },
      {
        text: 'By contrast, Fe³⁺ is 3d⁵, where the high-spin t₂g³ e_g² configuration enjoys zero CFSE loss and maximum exchange energy (10 parallel spin pairs!). Pairing 3d⁵ costs huge exchange energy, so Fe³⁺ stays High Spin with O-donors ([Fe(H₂O)₆]³⁺, [Fe(ox)₃]³⁻) and only pairs with strong C/N donors. Meanwhile, in [CoF₃(H₂O)₃], 3 F⁻ vs 3 H₂O creates a 3:3 tie where the overall field remains below P—making it the famous High Spin (sp³d², u = 4) tie exception.',
      },
    ],
    examples: ['[Co(H2O)6]3+', '[Fe(ox)3]3-', '[CoF3(H2O)3]'],
  },
  {
    id: 'ni-vs-pd-pph3',
    titlePrefix: 'Why [Ni(PPh₃)₂Cl₂] is tetrahedral while [Pd(PPh₃)₂Cl₂] is square planar',
    tag: 'CN = 4 Trap',
    paragraphs: [
      {
        text: 'Triphenylphosphine (PPh₃) is sterically bulky (cone angle ~145°). On the smaller 3d⁸ Ni²⁺ center, two bulky PPh₃ ligands and two Cl⁻ ligands suffer severe cis steric crowding in a 90° square plane—so the complex relaxes to 109.5° tetrahedral sp³ (paramagnetic, u = 2, 2.83 BM). That is why PPh₃ is explicitly excluded from CN = 4 Group A (ii).',
      },
      {
        text: 'On 4d⁸ Pd²⁺, the metal radius is substantially larger and the 4d–ligand splitting is much stronger. Pd²⁺ falls under CN = 4 Group A (i) (all 4d⁸/5d⁸ metals), easily accommodating trans-PPh₃ in a diamagnetic dsp² square planar geometry (u = 0).',
      },
    ],
    examples: ['[Ni(PPh3)2Cl2]', '[Pd(PPh3)2Cl2]'],
  },
  {
    id: 'd0-oxo-d3s',
    titlePrefix: 'Why MnO₄⁻ and CrO₄²⁻ are d³s instead of sp³',
    tag: 'd⁰ Oxo',
    paragraphs: [
      {
        text: 'In MnO₄⁻ (Mn⁷⁺, 3d⁰) and CrO₄²⁻ (Cr⁶⁺, 3d⁰), the extremely high positive oxidation state strongly contracts the 3d orbitals so their energies drop close to—and even below—the 4p orbitals, while all five 3d orbitals are completely empty.',
      },
      {
        text: 'Under Td symmetry, the t₂ set (d_xy, d_yz, d_xz) transforms identically to (p_x, p_y, p_z). Rather than promoting ligand electrons into high-lying 4p orbitals, the metal forms four tetrahedral σ bonds using 4s and the three t₂ 3d orbitals—giving d³s (often written sd³) hybridisation, with intense LMCT colour and 0 unpaired electrons.',
      },
    ],
    examples: ['MnO4-', 'CrO4^2-', 'Cr2O7^2-'],
  },
  {
    id: 'ncs-weak-field',
    titlePrefix: 'Why NCS⁻ stays high spin on Fe³⁺ and Ni²⁺ despite coordinating through Nitrogen',
    tag: 'Spectrochemical',
    paragraphs: [
      {
        text: 'Thiocyanate (NCS⁻) is an ambidentate ligand. Even when N-bonded (isothiocyanato), its lone pair is delocalized across the conjugated N=C=S⁻ π system, making it a relatively weak σ-donor and a π-donor rather than a π-acceptor—placing NCS⁻ right near H₂O/F⁻ in the spectrochemical series.',
      },
      {
        text: 'Because of this, NCS⁻ is explicitly excluded from CN = 6 Group A (iii) (3d⁺³ C/N donors) and CN = 4 Group A (ii) (3d⁸ SFL). Thus [Fe(NCS)₆]³⁻ (the blood-red salt-analysis complex) is High Spin sp³d² with u = 5, and [Ni(NCS)₄]²⁻ is tetrahedral sp³ with u = 2.',
      },
    ],
    examples: ['[Fe(NCS)6]3-', '[Ni(NCS)4]2-'],
  },
  {
    id: 'sq-planar-dz2',
    titlePrefix: 'Why Square Planar CFT drops d_z² below d_xy (and vacates d_{x²−y²})',
    tag: 'CFT Splitting',
    paragraphs: [
      {
        text: 'Start with an octahedral complex and completely remove the two axial ligands along the ±z axis while pulling the four equatorial ligands in the xy-plane slightly closer. Every orbital with a z-component (d_z², d_xz, d_yz) experiences a dramatic drop in electrostatic repulsion.',
      },
      {
        text: 'd_z² (whose main lobes point directly at the vanished z-ligands, leaving only a small equatorial torus) drops sharply below the in-plane d_xy orbital, landing just above the degenerate (d_xz, d_yz) pair. Meanwhile, d_{x²−y²} points straight at the four compressed xy-ligands and shoots sky-high in energy. For d⁸ metals (like [Ni(CN)₄]²⁻ or [PtCl₄]²⁻), all 8 electrons pair cleanly into the bottom four orbitals, leaving d_{x²−y²} empty to accept a ligand pair for dsp² hybridisation!',
      },
    ],
    examples: ['[Ni(CN)4]2-', '[Cu(NH3)4]2+', '[Co(CN)4]2-'],
  },
];

export function GuidePage({ initialNodeId, onTryExample }: GuidePageProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<FlowchartNodeId | null>(
    initialNodeId ?? 'cn4_a2'
  );
  const [openToggles, setOpenToggles] = useState<Record<string, boolean>>({
    'dn-universal': true,
    'co3-vs-fe3-tie': true,
  });

  // Side-by-side interactive CFT lab state
  const [labDCount, setLabDCount] = useState<number>(8);
  const [labOctSpin, setLabOctSpin] = useState<'low_spin' | 'high_spin'>('low_spin');

  useEffect(() => {
    if (initialNodeId) {
      setSelectedNodeId(initialNodeId);
      const el = document.getElementById('master-flowchart');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [initialNodeId]);

  const toggleSection = (id: string) => {
    setOpenToggles((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const selectedMeta = selectedNodeId ? FLOWCHART_NODE_META[selectedNodeId] : null;

  // Compute live predictions for the 3-geometry CFT lab using synthetic valid d^n targets
  const labPredictions = useMemo(() => {
    const octMap: Record<number, { metal: string; charge: number; lig: CanonicalLigandId }> = {
      0: { metal: 'Sc', charge: 3, lig: 'H2O' },
      1: { metal: 'Ti', charge: 3, lig: 'H2O' },
      2: { metal: 'V', charge: 3, lig: 'H2O' },
      3: { metal: 'Cr', charge: 3, lig: 'H2O' },
      4: { metal: 'Mn', charge: 3, lig: labOctSpin === 'low_spin' ? 'CN-' : 'H2O' },
      5: { metal: 'Fe', charge: 3, lig: labOctSpin === 'low_spin' ? 'CN-' : 'H2O' },
      6: { metal: 'Fe', charge: 2, lig: labOctSpin === 'low_spin' ? 'CN-' : 'H2O' },
      7: { metal: 'Co', charge: 2, lig: labOctSpin === 'low_spin' ? 'NO2-' : 'H2O' },
      8: { metal: 'Ni', charge: 2, lig: 'H2O' },
      9: { metal: 'Cu', charge: 2, lig: 'H2O' },
      10: { metal: 'Zn', charge: 2, lig: 'H2O' },
    };
    const octCfg = octMap[labDCount];
    const octLigCharge = octCfg.lig === 'CN-' || octCfg.lig === 'NO2-' ? -6 : 0;
    const octPred = predictComplex({
      metal: octCfg.metal,
      ligands: Array(6).fill(octCfg.lig),
      complexCharge: octCfg.charge + octLigCharge,
    });

    const tetMetalMap: Record<number, { metal: string; charge: number }> = {
      0: { metal: 'Mn', charge: 7 },
      1: { metal: 'V', charge: 4 },
      2: { metal: 'Cr', charge: 4 },
      3: { metal: 'Cr', charge: 3 },
      4: { metal: 'Cr', charge: 2 },
      5: { metal: 'Fe', charge: 3 },
      6: { metal: 'Fe', charge: 2 },
      7: { metal: 'Co', charge: 2 },
      8: { metal: 'Ni', charge: 2 },
      9: { metal: 'Cu', charge: 2 },
      10: { metal: 'Zn', charge: 2 },
    };
    const tetCfg = tetMetalMap[labDCount];
    const tetPred = predictComplex({
      metal: tetCfg.metal,
      ligands: ['Cl-', 'Cl-', 'Cl-', 'Cl-'],
      complexCharge: tetCfg.charge - 4,
    });

    const sqMetalMap: Record<number, { metal: string; charge: number }> = {
      0: { metal: 'Ti', charge: 4 },
      1: { metal: 'V', charge: 4 },
      2: { metal: 'V', charge: 3 },
      3: { metal: 'Cr', charge: 3 },
      4: { metal: 'Cr', charge: 2 },
      5: { metal: 'Mn', charge: 2 },
      6: { metal: 'Fe', charge: 2 },
      7: { metal: 'Co', charge: 2 },
      8: { metal: 'Ni', charge: 2 },
      9: { metal: 'Cu', charge: 2 },
      10: { metal: 'Zn', charge: 2 },
    };
    const sqCfg = sqMetalMap[labDCount];
    // For square planar comparison use macrocycle porphyrin for d0..d9 so Group A (iv) gives square_planar cleanly, or build d10 directly
    const sqPred =
      labDCount <= 9
        ? predictComplex({
            metal: sqCfg.metal,
            ligands: ['porphyrin'],
            complexCharge: sqCfg.charge - 2,
          })
        : {
            ...tetPred,
            geometry: 'square_planar' as const,
            spin: 'low_spin' as const,
            cftConfigLatex: '(d_{xz},d_{yz})^4\\,d_{z^2}^2\\,d_{xy}^2\\,d_{x^2-y^2}^2',
            unpaired: 0,
            orbitalOccupancies: [
              { id: 'd_xz' as const, latex: 'd_{xz}', electrons: 2 as const, tier: 0 },
              { id: 'd_yz' as const, latex: 'd_{yz}', electrons: 2 as const, tier: 0 },
              { id: 'd_z2' as const, latex: 'd_{z^2}', electrons: 2 as const, tier: 1 },
              { id: 'd_xy' as const, latex: 'd_{xy}', electrons: 2 as const, tier: 2 },
              { id: 'd_x2y2' as const, latex: 'd_{x^2-y^2}', electrons: 2 as const, tier: 3 },
            ],
          };

    return { octPred, tetPred, sqPred };
  }, [labDCount, labOctSpin]);

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-6 sm:px-8 sm:py-8">
      <div className="flex flex-col gap-10 xl:flex-row">
        {/* Main Notion Document Column */}
        <div className="min-w-0 flex-1 space-y-10">
          {/* Doc Header */}
          <header className="border-b border-[var(--border-hairline)] pb-5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Study Reference
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              Flowchart & Coordination Theory
            </h1>
            <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              Complete JEE Main & Advanced decision rules for Coordination Numbers 2–6, Group A/B tables, and the chemical physics behind every common trap.
            </p>
          </header>

          {/* 1. Interactive Master Flowchart */}
          <section id="master-flowchart" className="scroll-mt-8 space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                1. Interactive Master Flowchart
              </h2>
              <span className="text-xs text-[var(--text-muted)]">Click any node</span>
            </div>

            <FlowchartVisualizer
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => setSelectedNodeId(id)}
            />

            <AnimatePresence mode="wait">
              {selectedMeta && (
                <motion.div
                  key={selectedMeta.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--accent-cobalt-border)] bg-[var(--accent-cobalt-bg)] p-4"
                >
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2">
                      <span className="rounded border border-[var(--accent-cobalt-border)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--accent-cobalt)]">
                        {selectedMeta.ruleLabel}
                      </span>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {selectedMeta.shortTitle}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {selectedMeta.explanation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTryExample(selectedMeta.exampleFormula)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[var(--accent-cobalt)] px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
                  >
                    <span>
                      Try <code className="font-mono">{selectedMeta.exampleFormula}</code> in Solver
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* 2. The Two Rule Tables */}
          <section id="rule-tables" className="scroll-mt-8 space-y-6">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                2. The Two Rule Tables
              </h2>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                Click any complex chip inside the tables to inspect its live flowchart trace in the Solver.
              </p>
            </div>

            {/* Table 1: CN = 4 */}
            <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  CN = 4 Database — Group A (Square Planar, <KatexMath math="dsp^2" />) vs Group B (Tetrahedral)
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">5 Group A rules</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="px-4 py-2.5 font-medium">Group / Rule</th>
                      <th className="px-4 py-2.5 font-medium">Electronic & Ligand Condition</th>
                      <th className="px-4 py-2.5 font-medium">Output</th>
                      <th className="px-4 py-2.5 font-medium">Key Examples & Traps</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-emerald)]">
                        Group A (i)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        Any <KatexMath math="4d^8" /> or <KatexMath math="5d^8" /> metal (<KatexMath math="\text{Pd}^{2+}, \text{Pt}^{2+}, \text{Au}^{3+}, \text{Rh}^+, \text{Ir}^+" />)
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-emerald-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                          Sq. Planar · <KatexMath math="dsp^2" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {['[PtCl4]2-', '[Pd(PPh3)2Cl2]', '[PtCl3(C2H4)]-', '[RhCl(PPh3)3]'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => onTryExample(ex)}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-emerald)]">
                        Group A (ii)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        <KatexMath math="3d^8" /> with SFL:{' '}
                        <KatexMath math="\text{NH}_3, \text{en}, \text{NO}_2^-, \text{CN}^-, \text{CO}, \text{dmg}^-, \text{gly}^-" />{' '}
                        <span className="text-[var(--accent-rose)]">(excl. PPh₃, NCS⁻)</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-emerald-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                          Sq. Planar · <KatexMath math="dsp^2" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {['[Ni(CN)4]2-', '[Ni(dmg)2]'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => onTryExample(ex)}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-emerald)]">
                        Group A (iii)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        <KatexMath math="3d^9" /> (<KatexMath math="\text{Cu}^{2+}" />) with all ligands except halides (<KatexMath math="\text{F}^-, \text{Cl}^-, \text{Br}^-, \text{I}^-" />)
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-emerald-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                          Sq. Planar · <KatexMath math="dsp^2" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {['[Cu(NH3)4]2+', '[Cu(gly)2]'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => onTryExample(ex)}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-emerald)]">
                        Group A (iv)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        Planar tetradentate macrocycles: <code className="font-mono text-xs">porphyrin</code>,{' '}
                        <code className="font-mono text-xs">phthalocyanine</code>, <code className="font-mono text-xs">salen</code>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-emerald-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                          Sq. Planar · <KatexMath math="dsp^2" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => onTryExample('[Co(porphyrin)]')}
                          className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                        >
                          [Co(porphyrin)]
                        </button>
                      </td>
                    </tr>
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-emerald)]">
                        Group A (v)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        <KatexMath math="3d^7" /> (<KatexMath math="\text{Co}^{2+}" />) with <KatexMath math="\text{CN}^-" /> or <KatexMath math="\text{dmg}^-" />
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-emerald-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                          Sq. Planar · <KatexMath math="dsp^2" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {['[Co(CN)4]2-', '[Co(dmg)2]'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => onTryExample(ex)}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-amber)]">
                        Group B
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        All other CN = 4 (incl. <KatexMath math="d^{10}" />, <KatexMath math="\text{Ni(PPh}_3)_2\text{Cl}_2" />, <KatexMath math="[\text{CuCl}_4]^{2-}" />, <KatexMath math="d^0" /> oxo)
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-amber-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-amber)]">
                          Tetrahedral · <KatexMath math="sp^3" /> / <KatexMath math="d^3s" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {['Ni(CO)4', '[Ni(PPh3)2Cl2]', '[Ni(NCS)4]2-', 'MnO4-'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => onTryExample(ex)}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Table 2: CN = 6 */}
            <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  CN = 6 Database (Octahedral) — <KatexMath math="d^4\text{–}d^7" /> Group A (Low Spin <KatexMath math="d^2sp^3" />) vs Group B (High Spin <KatexMath math="sp^3d^2" />)
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  d⁰–d³ → d²sp³ · d⁸–d¹⁰ → sp³d²
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="px-4 py-2.5 font-medium">Group / Rule</th>
                      <th className="px-4 py-2.5 font-medium">Condition (within <KatexMath math="d^4\text{–}d^7" />)</th>
                      <th className="px-4 py-2.5 font-medium">Output</th>
                      <th className="px-4 py-2.5 font-medium">Key Examples & Traps</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-emerald)]">
                        Group A (i)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        Any <KatexMath math="4d" /> or <KatexMath math="5d" /> transition metal (regardless of ligand)
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-emerald-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                          Low Spin · <KatexMath math="d^2sp^3" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => onTryExample('[PtCl6]2-')}
                          className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                        >
                          [PtCl6]2-
                        </button>
                      </td>
                    </tr>
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-emerald)]">
                        Group A (ii)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        <KatexMath math="3d" /> metal with <KatexMath math="\text{OS} \le 0" /> or <KatexMath math="\text{OS} \ge +4" />
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-emerald-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                          Low Spin · <KatexMath math="d^2sp^3" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {['Na2[NiF6]', 'Mn2(CO)10'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => onTryExample(ex)}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-emerald)]">
                        Group A (iii)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        <KatexMath math="3d" />, <KatexMath math="\text{OS} = +3" />: all C and N donors{' '}
                        <span className="text-[var(--accent-rose)]">except NCS⁻</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-emerald-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                          Low Spin · <KatexMath math="d^2sp^3" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {['[Fe(CN)6]3-', '[Fe(NCS)6]3-'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => onTryExample(ex)}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-emerald)]">
                        Group A (iv)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        <KatexMath math="3d" />, <KatexMath math="\text{OS} = +2" />:{' '}
                        <KatexMath math="\text{CO}, \text{CN}^-, \text{NO}_2^-, \text{bipy}, \text{phen}" /> (+ <KatexMath math="\text{NO}^+" />)
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-emerald-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                          Low Spin · <KatexMath math="d^2sp^3" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {['K4[Fe(CN)6]', '[Co(NO2)6]4-', 'Na2[Fe(CN)5(NO)]'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => onTryExample(ex)}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-emerald)]">
                        Group A (v)
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        <KatexMath math="\text{Co}^{3+}" /> (<KatexMath math="3d^6" />): all non-halide donors (incl. <KatexMath math="\text{H}_2\text{O}, \text{ox}^{2-}" />)
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-emerald-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-emerald)]">
                          Low Spin · <KatexMath math="d^2sp^3" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {['[Co(H2O)6]3+', '[Co(ox)3]3-'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => onTryExample(ex)}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                    <tr className="bg-[var(--accent-amber-bg)]/50 hover:bg-[var(--accent-amber-bg)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-amber)]">
                        Tie Exception
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        <KatexMath math="[\text{CoF}_3(\text{H}_2\text{O})_3]" /> — 3 halide vs 3 O-donor tie stays High Spin
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-amber-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-amber)]">
                          High Spin · <KatexMath math="sp^3d^2" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => onTryExample('[CoF3(H2O)3]')}
                          className="rounded border border-[var(--accent-amber-border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--accent-amber)]"
                        >
                          [CoF3(H2O)3]
                        </button>
                      </td>
                    </tr>
                    <tr className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs font-medium text-[var(--accent-amber)]">
                        Group B
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text-primary)]">
                        All other <KatexMath math="3d" /> <KatexMath math="d^4\text{–}d^7" /> (incl. <KatexMath math="\text{Fe}^{2+}/\text{Fe}^{3+}" /> with <KatexMath math="\text{H}_2\text{O}" />, <KatexMath math="\text{Co}^{2+}" /> with <KatexMath math="\text{NH}_3" />, Brown Ring)
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded bg-[var(--accent-amber-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-amber)]">
                          High Spin · <KatexMath math="sp^3d^2" />
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {['[Fe(H2O)6]3+', '[Fe(NH3)6]2+', '[Co(NH3)6]2+', '[Fe(H2O)5(NO)]2+'].map((ex) => (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => onTryExample(ex)}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                            >
                              {ex}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* 3. Collapsible Notion Toggle Blocks */}
          <section id="jee-traps" className="scroll-mt-8 space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
              3. Chemical Reasoning & JEE Traps
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)]">
              Why each flowchart rule holds physically—and how examiners test the edge cases.
            </p>

            <div className="space-y-2 pt-1">
              {TOGGLE_TOPICS.map((topic) => {
                const isOpen = Boolean(openToggles[topic.id]);
                return (
                  <div
                    key={topic.id}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)]"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSection(topic.id)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-hover)]"
                      aria-expanded={isOpen}
                    >
                      <div className="flex items-start gap-2.5">
                        <motion.span
                          animate={{ rotate: isOpen ? 90 : 0 }}
                          transition={{ duration: 0.16 }}
                          className="mt-0.5 shrink-0 text-[var(--text-muted)]"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </motion.span>
                        <span className="text-[13.5px] font-medium text-[var(--text-primary)]">
                          {topic.titlePrefix}
                        </span>
                      </div>
                      <span className="shrink-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                        {topic.tag}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="space-y-2.5 border-t border-[var(--border-hairline)] px-4 py-3.5 pl-10 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                            {topic.paragraphs.map((p, idx) => (
                              <p key={idx}>{p.text}</p>
                            ))}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                                Inspect in Solver:
                              </span>
                              {topic.examples.map((ex) => (
                                <button
                                  key={ex}
                                  type="button"
                                  onClick={() => onTryExample(ex)}
                                  className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)] transition-colors hover:border-[var(--accent-cobalt-border)] hover:text-[var(--accent-cobalt)]"
                                >
                                  {ex}
                                  <ArrowRight className="h-2.5 w-2.5" />
                                </button>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4. Interactive Side-by-Side CFT Comparison */}
          <section id="cft-comparison" className="scroll-mt-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                  <Layers className="h-4 w-4 text-[var(--accent-cobalt)]" />
                  4. Side-by-Side CFT Splitting Comparison
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                  Compare Octahedral, Tetrahedral, and Square Planar orbital orderings across{' '}
                  <KatexMath math="d^0\text{–}d^{10}" />.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                  <span>Count:</span>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={labDCount}
                    onChange={(e) => setLabDCount(Number(e.target.value))}
                    className="w-24 accent-[var(--accent-cobalt)]"
                  />
                  <span className="w-8 font-mono text-xs font-semibold text-[var(--accent-cobalt)]">
                    <KatexMath math={`d^{${labDCount}}`} />
                  </span>
                </label>

                <div
                  className={`inline-flex rounded border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-0.5 text-[11px] transition-opacity ${
                    labDCount >= 4 && labDCount <= 7 ? 'opacity-100' : 'pointer-events-none opacity-35'
                  }`}
                >
                  <button
                    type="button"
                    disabled={labDCount < 4 || labDCount > 7}
                    onClick={() => setLabOctSpin('low_spin')}
                    className={`rounded px-2 py-0.5 font-medium transition-colors ${
                      labOctSpin === 'low_spin'
                        ? 'bg-[var(--accent-emerald-bg)] text-[var(--accent-emerald)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Oct LS
                  </button>
                  <button
                    type="button"
                    disabled={labDCount < 4 || labDCount > 7}
                    onClick={() => setLabOctSpin('high_spin')}
                    className={`rounded px-2 py-0.5 font-medium transition-colors ${
                      labOctSpin === 'high_spin'
                        ? 'bg-[var(--accent-amber-bg)] text-[var(--accent-amber)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Oct HS
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between px-1 text-xs font-semibold text-[var(--text-primary)]">
                  <span>Octahedral</span>
                  <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">
                    u = {labPredictions.octPred.unpaired}
                  </span>
                </div>
                <CFTOrbitalDiagram
                  geometry="octahedral"
                  dElectrons={labDCount}
                  spin={labPredictions.octPred.spin}
                  orbitalOccupancies={labPredictions.octPred.orbitalOccupancies}
                  compact
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between px-1 text-xs font-semibold text-[var(--text-primary)]">
                  <span>Tetrahedral</span>
                  <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">
                    u = {labPredictions.tetPred.unpaired}
                  </span>
                </div>
                <CFTOrbitalDiagram
                  geometry="tetrahedral"
                  dElectrons={labDCount}
                  spin="high_spin"
                  orbitalOccupancies={labPredictions.tetPred.orbitalOccupancies}
                  compact
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between px-1 text-xs font-semibold text-[var(--text-primary)]">
                  <span>Square Planar</span>
                  <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">
                    u = {labPredictions.sqPred.unpaired}
                  </span>
                </div>
                <CFTOrbitalDiagram
                  geometry="square_planar"
                  dElectrons={labDCount}
                  spin="low_spin"
                  orbitalOccupancies={labPredictions.sqPred.orbitalOccupancies}
                  compact
                />
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Right-Hand "On this page" Mini-TOC */}
        <aside className="hidden w-52 shrink-0 xl:block">
          <div className="sticky top-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              On this page
            </div>
            <nav className="space-y-1">
              {TOC_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="block rounded px-2 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </aside>
      </div>
    </div>
  );
}

