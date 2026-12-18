import { LIGAND_TABLE } from './data';
import { parseFormula } from './parser';
import { predictComplex } from './predictor';
import type { BenchmarkEntry, CanonicalLigandId, Prediction } from './types';

export const BENCHMARK_DATA: BenchmarkEntry[] = [
  { formula: '[Ag(NH3)2]+', metal: 'Ag', ligands: ['NH3', 'NH3'], complex_charge: 1, gt_geometry: 'linear', gt_hybridisation: 'sp', gt_spin: 'na', gt_unpaired: 0, source: 'NCERT' },
  { formula: '[Cu(CN)2]-', metal: 'Cu', ligands: ['CN-', 'CN-'], complex_charge: -1, gt_geometry: 'linear', gt_hybridisation: 'sp', gt_spin: 'na', gt_unpaired: 0, source: 'JD Lee' },
  { formula: '[HgI3]-', metal: 'Hg', ligands: ['I-', 'I-', 'I-'], complex_charge: -1, gt_geometry: 'trigonal_planar', gt_hybridisation: 'sp2', gt_spin: 'na', gt_unpaired: 0, source: 'JD Lee' },
  { formula: 'Ni(CO)4', metal: 'Ni', ligands: ['CO', 'CO', 'CO', 'CO'], complex_charge: 0, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 0, source: 'NCERT / JEE Main' },
  { formula: '[Ni(CN)4]2-', metal: 'Ni', ligands: ['CN-', 'CN-', 'CN-', 'CN-'], complex_charge: -2, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 0, source: 'NCERT / JEE Main' },
  { formula: '[Ni(CN)4]4-', metal: 'Ni', ligands: ['CN-', 'CN-', 'CN-', 'CN-'], complex_charge: -4, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 0, source: 'JEE Adv' },
  { formula: '[NiCl4]2-', metal: 'Ni', ligands: ['Cl-', 'Cl-', 'Cl-', 'Cl-'], complex_charge: -2, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 2, source: 'NCERT' },
  { formula: '[Ni(NCS)4]2-', metal: 'Ni', ligands: ['NCS-', 'NCS-', 'NCS-', 'NCS-'], complex_charge: -2, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 2, source: 'JD Lee' },
  { formula: '[Ni(dmg)2]', metal: 'Ni', ligands: ['dmg-', 'dmg-'], complex_charge: 0, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 0, source: 'NCERT / Salt Analysis' },
  { formula: '[Ni(PPh3)2Cl2]', metal: 'Ni', ligands: ['PPh3', 'PPh3', 'Cl-', 'Cl-'], complex_charge: 0, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 2, source: 'JEE Adv PYQ' },
  { formula: '[Pd(PPh3)2Cl2]', metal: 'Pd', ligands: ['PPh3', 'PPh3', 'Cl-', 'Cl-'], complex_charge: 0, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 0, source: 'JEE Adv PYQ' },
  { formula: '[PtCl4]2-', metal: 'Pt', ligands: ['Cl-', 'Cl-', 'Cl-', 'Cl-'], complex_charge: -2, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 0, source: 'NCERT' },
  { formula: '[Pt(NH3)2Cl2]', metal: 'Pt', ligands: ['NH3', 'NH3', 'Cl-', 'Cl-'], complex_charge: 0, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 0, source: 'NCERT Cisplatin' },
  { formula: '[Pt(PPh3)4]', metal: 'Pt', ligands: ['PPh3', 'PPh3', 'PPh3', 'PPh3'], complex_charge: 0, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 0, source: 'JD Lee' },
  { formula: '[RhCl(PPh3)3]', metal: 'Rh', ligands: ['Cl-', 'PPh3', 'PPh3', 'PPh3'], complex_charge: 0, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 0, source: 'Wilkinson Catalyst' },
  { formula: '[PtCl3(C2H4)]-', metal: 'Pt', ligands: ['Cl-', 'Cl-', 'Cl-', 'C2H4'], complex_charge: -1, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 0, source: 'Zeise Salt / JEE Adv' },
  { formula: '[AuCl4]-', metal: 'Au', ligands: ['Cl-', 'Cl-', 'Cl-', 'Cl-'], complex_charge: -1, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 0, source: 'JD Lee' },
  { formula: '[Fe(CO)4]2-', metal: 'Fe', ligands: ['CO', 'CO', 'CO', 'CO'], complex_charge: -2, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 0, source: 'JEE Adv 2021' },
  { formula: 'Co(CO)3(NO)', metal: 'Co', ligands: ['CO', 'CO', 'CO', 'NO'], complex_charge: 0, no_as_plus: true, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 0, source: 'JEE Adv' },
  { formula: 'Fe(CO)2(NO)2', metal: 'Fe', ligands: ['CO', 'CO', 'NO', 'NO'], complex_charge: 0, no_as_plus: true, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 0, source: 'JEE Adv' },
  { formula: '[Cu(NH3)4]2+', metal: 'Cu', ligands: ['NH3', 'NH3', 'NH3', 'NH3'], complex_charge: 2, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 1, source: 'NCERT / JEE Main' },
  { formula: '[Cu(gly)2]', metal: 'Cu', ligands: ['gly-', 'gly-'], complex_charge: 0, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 1, source: 'JEE Adv' },
  { formula: '[CuCl4]2-', metal: 'Cu', ligands: ['Cl-', 'Cl-', 'Cl-', 'Cl-'], complex_charge: -2, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 1, source: 'JD Lee' },
  { formula: '[Cu(CN)4]3-', metal: 'Cu', ligands: ['CN-', 'CN-', 'CN-', 'CN-'], complex_charge: -3, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 0, source: 'JEE Adv 2024' },
  { formula: '[Co(CN)4]2-', metal: 'Co', ligands: ['CN-', 'CN-', 'CN-', 'CN-'], complex_charge: -2, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 1, source: 'JD Lee / JEE' },
  { formula: '[Co(dmg)2]', metal: 'Co', ligands: ['dmg-', 'dmg-'], complex_charge: 0, gt_geometry: 'square_planar', gt_hybridisation: 'dsp2', gt_spin: 'low_spin', gt_unpaired: 1, source: 'JD Lee' },
  { formula: '[CoCl4]2-', metal: 'Co', ligands: ['Cl-', 'Cl-', 'Cl-', 'Cl-'], complex_charge: -2, gt_geometry: 'tetrahedral', gt_hybridisation: 'sp3', gt_spin: 'high_spin', gt_unpaired: 3, source: 'NCERT' },
  { formula: 'MnO4-', metal: 'Mn', ligands: ['O2-', 'O2-', 'O2-', 'O2-'], complex_charge: -1, gt_geometry: 'tetrahedral', gt_hybridisation: 'd3s', gt_spin: 'high_spin', gt_unpaired: 0, source: 'JEE Adv Oxo Trap' },
  { formula: 'CrO4^2-', metal: 'Cr', ligands: ['O2-', 'O2-', 'O2-', 'O2-'], complex_charge: -2, gt_geometry: 'tetrahedral', gt_hybridisation: 'd3s', gt_spin: 'high_spin', gt_unpaired: 0, source: 'JEE Adv Oxo Trap' },
  { formula: 'Fe(CO)5', metal: 'Fe', ligands: ['CO', 'CO', 'CO', 'CO', 'CO'], complex_charge: 0, gt_geometry: 'tbp', gt_hybridisation: 'dsp3', gt_spin: 'low_spin', gt_unpaired: 0, source: 'NCERT' },
  { formula: '[CuCl5]3-', metal: 'Cu', ligands: ['Cl-', 'Cl-', 'Cl-', 'Cl-', 'Cl-'], complex_charge: -3, gt_geometry: 'tbp', gt_hybridisation: 'sp3d', gt_spin: 'high_spin', gt_unpaired: 1, source: 'JD Lee' },
  { formula: 'VO(acac)2', metal: 'V', ligands: ['O2-', 'acac-', 'acac-'], complex_charge: 0, gt_geometry: 'sq_pyr', gt_hybridisation: 'dsp3', gt_spin: 'low_spin', gt_unpaired: 1, source: 'JEE Adv' },
  { formula: '[Ni(CN)5]3-', metal: 'Ni', ligands: ['CN-', 'CN-', 'CN-', 'CN-', 'CN-'], complex_charge: -3, gt_geometry: 'both_tbp_sq_pyr', gt_hybridisation: 'dsp3', gt_spin: 'low_spin', gt_unpaired: 0, source: 'JEE Adv' },
  { formula: '[Fe(H2O)6]2+', metal: 'Fe', ligands: ['H2O', 'H2O', 'H2O', 'H2O', 'H2O', 'H2O'], complex_charge: 2, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'high_spin', gt_unpaired: 4, source: 'NCERT' },
  { formula: '[Fe(H2O)6]3+', metal: 'Fe', ligands: ['H2O', 'H2O', 'H2O', 'H2O', 'H2O', 'H2O'], complex_charge: 3, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'high_spin', gt_unpaired: 5, source: 'NCERT' },
  { formula: '[Fe(ox)3]3-', metal: 'Fe', ligands: ['ox2-', 'ox2-', 'ox2-'], complex_charge: -3, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'high_spin', gt_unpaired: 5, source: 'JEE Main PYQ' },
  { formula: '[Fe(NCS)6]3-', metal: 'Fe', ligands: ['NCS-', 'NCS-', 'NCS-', 'NCS-', 'NCS-', 'NCS-'], complex_charge: -3, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'high_spin', gt_unpaired: 5, source: 'Salt Analysis / JEE Adv' },
  { formula: '[Fe(CN)6]4-', metal: 'Fe', ligands: ['CN-', 'CN-', 'CN-', 'CN-', 'CN-', 'CN-'], complex_charge: -4, gt_geometry: 'octahedral', gt_hybridisation: 'd2sp3', gt_spin: 'low_spin', gt_unpaired: 0, source: 'NCERT' },
  { formula: '[Fe(NH3)6]2+', metal: 'Fe', ligands: ['NH3', 'NH3', 'NH3', 'NH3', 'NH3', 'NH3'], complex_charge: 2, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'high_spin', gt_unpaired: 4, source: 'JD Lee' },
  { formula: '[Mn(H2O)6]2+', metal: 'Mn', ligands: ['H2O', 'H2O', 'H2O', 'H2O', 'H2O', 'H2O'], complex_charge: 2, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'high_spin', gt_unpaired: 5, source: 'NCERT' },
  { formula: '[Co(H2O)6]3+', metal: 'Co', ligands: ['H2O', 'H2O', 'H2O', 'H2O', 'H2O', 'H2O'], complex_charge: 3, gt_geometry: 'octahedral', gt_hybridisation: 'd2sp3', gt_spin: 'low_spin', gt_unpaired: 0, source: 'NCERT / JEE Main' },
  { formula: '[Co(ox)3]3-', metal: 'Co', ligands: ['ox2-', 'ox2-', 'ox2-'], complex_charge: -3, gt_geometry: 'octahedral', gt_hybridisation: 'd2sp3', gt_spin: 'low_spin', gt_unpaired: 0, source: 'NCERT' },
  { formula: '[CoF6]3-', metal: 'Co', ligands: ['F-', 'F-', 'F-', 'F-', 'F-', 'F-'], complex_charge: -3, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'high_spin', gt_unpaired: 4, source: 'NCERT' },
  { formula: '[CoF3(H2O)3]', metal: 'Co', ligands: ['F-', 'F-', 'F-', 'H2O', 'H2O', 'H2O'], complex_charge: 0, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'high_spin', gt_unpaired: 4, source: 'JEE Main 2020' },
  { formula: '[NiF6]2-', metal: 'Ni', ligands: ['F-', 'F-', 'F-', 'F-', 'F-', 'F-'], complex_charge: -2, gt_geometry: 'octahedral', gt_hybridisation: 'd2sp3', gt_spin: 'low_spin', gt_unpaired: 0, source: 'JEE Adv' },
  { formula: '[PtCl6]2-', metal: 'Pt', ligands: ['Cl-', 'Cl-', 'Cl-', 'Cl-', 'Cl-', 'Cl-'], complex_charge: -2, gt_geometry: 'octahedral', gt_hybridisation: 'd2sp3', gt_spin: 'low_spin', gt_unpaired: 0, source: 'JD Lee' },
  { formula: '[Fe(H2O)5(NO)]2+', metal: 'Fe', ligands: ['H2O', 'H2O', 'H2O', 'H2O', 'H2O', 'NO'], complex_charge: 2, no_as_plus: true, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'high_spin', gt_unpaired: 3, source: 'Brown Ring / JEE Adv' },
  { formula: '[Fe(CN)5(NO)]2-', metal: 'Fe', ligands: ['CN-', 'CN-', 'CN-', 'CN-', 'CN-', 'NO'], complex_charge: -2, no_as_plus: true, gt_geometry: 'octahedral', gt_hybridisation: 'd2sp3', gt_spin: 'low_spin', gt_unpaired: 0, source: 'Nitroprusside / JEE Adv' },
  { formula: '[Mn2(CO)10] (per Mn)', metal: 'Mn', ligands: ['CO', 'CO', 'CO', 'CO', 'CO', 'M-M'], complex_charge: 0, gt_geometry: 'octahedral', gt_hybridisation: 'd2sp3', gt_spin: 'low_spin', gt_unpaired: 1, source: 'JEE Adv (per-Mn site; dimer diamag via M-M)' },
  { formula: '[Co(NH3)6]2+', metal: 'Co', ligands: ['NH3', 'NH3', 'NH3', 'NH3', 'NH3', 'NH3'], complex_charge: 2, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'high_spin', gt_unpaired: 3, source: 'JD Lee' },
  { formula: '[Co(NO2)6]4-', metal: 'Co', ligands: ['NO2-', 'NO2-', 'NO2-', 'NO2-', 'NO2-', 'NO2-'], complex_charge: -4, gt_geometry: 'octahedral', gt_hybridisation: 'd2sp3', gt_spin: 'low_spin', gt_unpaired: 1, source: 'JEE Adv Transference' },
  { formula: '[Cr(H2O)6]3+', metal: 'Cr', ligands: ['H2O', 'H2O', 'H2O', 'H2O', 'H2O', 'H2O'], complex_charge: 3, gt_geometry: 'octahedral', gt_hybridisation: 'd2sp3', gt_spin: 'na', gt_unpaired: 3, source: 'NCERT' },
  { formula: '[Ni(NH3)6]2+', metal: 'Ni', ligands: ['NH3', 'NH3', 'NH3', 'NH3', 'NH3', 'NH3'], complex_charge: 2, gt_geometry: 'octahedral', gt_hybridisation: 'sp3d2', gt_spin: 'na', gt_unpaired: 2, source: 'NCERT' },
];

export interface DrillComplex {
  id: string;
  formula: string;
  latexFormula: string;
  source: string;
  isBenchmark: boolean;
  metal: string;
  ligands: CanonicalLigandId[];
  complexCharge: number;
  noAsPlus: boolean;
  prediction: Prediction;
}

function buildDrillComplex(
  formula: string,
  source: string,
  isBenchmark: boolean,
  noAsPlusOverride?: boolean
): DrillComplex | null {
  const parsedRes = parseFormula(formula);
  if (!parsedRes.ok) return null;
  const { parsed } = parsedRes;
  const noAsPlus = noAsPlusOverride !== undefined ? noAsPlusOverride : parsed.defaultNoAsPlus;
  const prediction = predictComplex({
    metal: parsed.metal,
    ligands: parsed.ligands,
    complexCharge: parsed.complexCharge,
    noAsPlus,
    formulaHint: formula,
  });
  return {
    id: `${formula}|${noAsPlus}`,
    formula,
    latexFormula: parsed.sphereLatex,
    source,
    isBenchmark,
    metal: parsed.metal,
    ligands: parsed.ligands,
    complexCharge: parsed.complexCharge,
    noAsPlus,
    prediction,
  };
}

export function getBenchmarkDrills(): DrillComplex[] {
  const list: DrillComplex[] = [];
  for (const entry of BENCHMARK_DATA) {
    const item = buildDrillComplex(
      entry.formula,
      entry.source,
      true,
      Boolean(entry.no_as_plus)
    );
    if (item) list.push(item);
  }
  return list;
}

interface MetalTemplate {
  metal: string;
  os: number;
  cns: number[];
}

const VALID_METAL_TEMPLATES: MetalTemplate[] = [
  // CN=2/3
  { metal: 'Ag', os: 1, cns: [2] },
  { metal: 'Cu', os: 1, cns: [2, 4] },
  { metal: 'Au', os: 1, cns: [2] },
  { metal: 'Hg', os: 2, cns: [2, 3, 4] },
  // CN=4 & 6
  { metal: 'Ni', os: 0, cns: [4] },
  { metal: 'Ni', os: 2, cns: [4, 6] },
  { metal: 'Ni', os: 4, cns: [6] },
  { metal: 'Pd', os: 2, cns: [4] },
  { metal: 'Pt', os: 2, cns: [4] },
  { metal: 'Pt', os: 4, cns: [6] },
  { metal: 'Pt', os: 0, cns: [4] },
  { metal: 'Au', os: 3, cns: [4] },
  { metal: 'Rh', os: 1, cns: [4] },
  { metal: 'Rh', os: 3, cns: [6] },
  { metal: 'Ir', os: 1, cns: [4] },
  { metal: 'Ir', os: 3, cns: [6] },
  { metal: 'Cu', os: 2, cns: [4, 5, 6] },
  { metal: 'Zn', os: 2, cns: [4, 6] },
  { metal: 'Cd', os: 2, cns: [4, 5, 6] },
  { metal: 'Co', os: 2, cns: [4, 6] },
  { metal: 'Co', os: 3, cns: [6] },
  { metal: 'Fe', os: -2, cns: [4] },
  { metal: 'Fe', os: 0, cns: [5] },
  { metal: 'Fe', os: 2, cns: [4, 6] },
  { metal: 'Fe', os: 3, cns: [4, 6] },
  { metal: 'Mn', os: 2, cns: [4, 6] },
  { metal: 'Mn', os: 3, cns: [6] },
  { metal: 'Mn', os: 7, cns: [4] },
  { metal: 'Cr', os: 6, cns: [4] },
  { metal: 'Cr', os: 3, cns: [6] },
  { metal: 'Cr', os: 0, cns: [6] },
  { metal: 'V', os: 3, cns: [6] },
  { metal: 'V', os: 4, cns: [5] },
  { metal: 'Ti', os: 3, cns: [6] },
  { metal: 'Ru', os: 2, cns: [6] },
  { metal: 'Ru', os: 3, cns: [6] },
  { metal: 'Os', os: 8, cns: [4] },
];

function formatGeneratedFormula(metal: string, ligands: CanonicalLigandId[], charge: number): string {
  const counts = new Map<CanonicalLigandId, number>();
  for (const l of ligands) counts.set(l, (counts.get(l) ?? 0) + 1);
  const parts: string[] = [];
  for (const [id, cnt] of counts.entries()) {
    const raw = id.replace(/\^?(\d*[+-])$/, ''); // strip charge for formula string
    const base = ['Cl-', 'F-', 'Br-', 'I-', 'O2-'].includes(id)
      ? raw.replace(/2$/, '')
      : `(${raw === 'ox2-' ? 'ox' : raw === 'O2-' ? 'O' : raw === 'CO3^2-' ? 'CO3' : raw})`;
    parts.push(cnt > 1 ? `${base}${cnt}` : base);
  }
  const chgStr =
    charge === 0 ? '' : charge === 1 ? '+' : charge === -1 ? '-' : charge > 0 ? `${charge}+` : `${Math.abs(charge)}-`;
  return `[${metal}${parts.join('')}]${chgStr}`;
}

export function generateDynamicComplex(rng: () => number = Math.random): DrillComplex {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const tpl = VALID_METAL_TEMPLATES[Math.floor(rng() * VALID_METAL_TEMPLATES.length)];
    const cn = tpl.cns[Math.floor(rng() * tpl.cns.length)];
    let ligands: CanonicalLigandId[] = [];

    if (tpl.os >= 6 && cn === 4) {
      ligands = ['O2-', 'O2-', 'O2-', 'O2-'];
    } else if (tpl.metal === 'V' && tpl.os === 4 && cn === 5) {
      ligands = ['O2-', 'acac-', 'acac-'];
    } else if (tpl.os <= 0) {
      const zeroPool: CanonicalLigandId[] =
        tpl.metal === 'Pt' ? ['PPh3', 'PF3', 'CO'] : ['CO', 'PF3'];
      const chosen = zeroPool[Math.floor(rng() * zeroPool.length)];
      ligands = Array(cn).fill(chosen);
    } else if (cn === 2) {
      const pool: CanonicalLigandId[] = ['NH3', 'CN-', 'Cl-'];
      const l = pool[Math.floor(rng() * pool.length)];
      ligands = [l, l];
    } else if (cn === 3) {
      const pool: CanonicalLigandId[] = ['I-', 'Cl-', 'CN-'];
      const l = pool[Math.floor(rng() * pool.length)];
      ligands = [l, l, l];
    } else if (cn === 4) {
      const r = rng();
      if (r < 0.16 && tpl.os === 2) {
        const mac: CanonicalLigandId[] = ['porphyrin', 'salen', 'phthalocyanine'];
        ligands = [mac[Math.floor(rng() * mac.length)]];
      } else if (r < 0.34 && tpl.os === 2) {
        const bi: CanonicalLigandId[] = ['en', 'dmg-', 'gly-'];
        const l = bi[Math.floor(rng() * bi.length)];
        ligands = [l, l];
      } else if (r < 0.56) {
        const monoA: CanonicalLigandId[] = ['NH3', 'CN-', 'PPh3'];
        const monoB: CanonicalLigandId[] = ['Cl-', 'Br-', 'NCS-'];
        const a = monoA[Math.floor(rng() * monoA.length)];
        const b = monoB[Math.floor(rng() * monoB.length)];
        ligands = [a, a, b, b];
      } else {
        const mono: CanonicalLigandId[] = ['Cl-', 'Br-', 'I-', 'CN-', 'NH3', 'NCS-', 'NO2-'];
        const l = mono[Math.floor(rng() * mono.length)];
        ligands = [l, l, l, l];
      }
    } else if (cn === 5) {
      const pool: CanonicalLigandId[] = ['Cl-', 'CN-', 'NH3', 'CO'];
      const l = pool[Math.floor(rng() * pool.length)];
      ligands = Array(5).fill(l);
    } else {
      // CN = 6
      const r = rng();
      if (r < 0.15) {
        ligands = ['EDTA4-'];
      } else if (r < 0.35) {
        const bi: CanonicalLigandId[] = ['en', 'ox2-', 'bipy', 'phen', 'acac-'];
        const l = bi[Math.floor(rng() * bi.length)];
        ligands = [l, l, l];
      } else if (r < 0.6) {
        const pairs: Array<[CanonicalLigandId, number, CanonicalLigandId, number]> = [
          ['NH3', 4, 'Cl-', 2],
          ['NH3', 5, 'Cl-', 1],
          ['NH3', 5, 'ONO-', 1],
          ['NH3', 5, 'NO2-', 1],
          ['F-', 3, 'H2O', 3],
          ['H2O', 4, 'Cl-', 2],
          ['CN-', 5, 'H2O', 1],
          ['en', 2, 'Cl-', 2],
        ];
        const p = pairs[Math.floor(rng() * pairs.length)];
        ligands = [...Array(p[1]).fill(p[0]), ...Array(p[3]).fill(p[2])];
      } else {
        const mono: CanonicalLigandId[] = ['H2O', 'NH3', 'CN-', 'F-', 'Cl-', 'NO2-', 'NCS-', 'SCN-'];
        const l = mono[Math.floor(rng() * mono.length)];
        ligands = Array(6).fill(l);
      }
    }

    const ligCharge = ligands.reduce((sum, l) => sum + LIGAND_TABLE[l].charge, 0);
    const complexCharge = tpl.os + ligCharge;
    if (Math.abs(complexCharge) > 4) continue;

    const formula = formatGeneratedFormula(tpl.metal, ligands, complexCharge);
    const built = buildDrillComplex(formula, 'Generated Practice', false);
    if (built && built.prediction.dElectrons >= 0 && built.prediction.dElectrons <= 10) {
      return built;
    }
  }

  return buildDrillComplex('[Co(en)3]3+', 'Generated Practice', false)!;
}

