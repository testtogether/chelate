import {
  GEOMETRY_LABELS,
  HYBRIDISATION_LATEX,
  LIGAND_TABLE,
  METALS,
  SFL_CN4_3D8,
  SFL_CN5_D58,
  SFL_CN6_OS2,
  SPIN_LABELS,
} from './data';
import { parseFormula } from './parser';
import type {
  CanonicalLigandId,
  DonorSite,
  FlowchartNodeId,
  GeometryType,
  HybridisationType,
  OrbitalOccupancy,
  ParsedComplex,
  Prediction,
  SpinStateType,
  TraceStep,
} from './types';

export function expandDonorSites(ligands: CanonicalLigandId[], noAsPlus: boolean): DonorSite[] {
  const sites: DonorSite[] = [];
  for (const lig of ligands) {
    const ligEff: CanonicalLigandId = lig === 'NO' && noAsPlus ? 'NO+' : lig;
    const info = LIGAND_TABLE[ligEff];
    if (ligEff === 'EDTA4-') {
      for (let i = 0; i < 4; i += 1) sites.push({ ligand: 'EDTA4-', donorClass: 'O' });
      for (let i = 0; i < 2; i += 1) sites.push({ ligand: 'EDTA4-', donorClass: 'N' });
    } else if (ligEff === 'gly-') {
      sites.push({ ligand: 'gly-', donorClass: 'N' });
      sites.push({ ligand: 'gly-', donorClass: 'O' });
    } else {
      for (let i = 0; i < info.denticity; i += 1) {
        sites.push({ ligand: ligEff, donorClass: info.donorClass });
      }
    }
  }
  return sites;
}

export function computeCnOsDn(
  metal: string,
  ligands: CanonicalLigandId[],
  complexCharge: number,
  noAsPlus: boolean
): { cn: number; os: number; dElectrons: number } {
  const metalInfo = METALS[metal];
  if (!metalInfo) {
    throw new Error(`Unknown d-block metal: '${metal}'`);
  }
  let ligCharge = 0;
  let cn = 0;
  for (const lig of ligands) {
    const ligEff: CanonicalLigandId = lig === 'NO' && noAsPlus ? 'NO+' : lig;
    const info = LIGAND_TABLE[ligEff];
    ligCharge += info.charge;
    cn += info.denticity;
  }
  const os = complexCharge - ligCharge;
  const dElectrons = metalInfo.group - os;
  return { cn, os, dElectrons };
}

function majoritySflVote(
  sites: DonorSite[],
  predicate: (site: DonorSite) => boolean,
  tieToSfl = true
): { wins: boolean; sflCount: number; wflCount: number } {
  let sflCount = 0;
  for (const s of sites) {
    if (predicate(s)) sflCount += 1;
  }
  const wflCount = sites.length - sflCount;
  if (sflCount > wflCount) return { wins: true, sflCount, wflCount };
  if (wflCount > sflCount) return { wins: false, sflCount, wflCount };
  return { wins: tieToSfl, sflCount, wflCount };
}

function buildOrbitalOccupancies(
  geometry: GeometryType,
  dN: number,
  spin: SpinStateType
): {
  cftConfig: string;
  cftConfigLatex: string;
  orbitalOccupancies: OrbitalOccupancy[];
  unpaired: number;
} {
  const d = Math.max(0, Math.min(10, dN));

  if (geometry === 'octahedral') {
    let t2g = 0;
    let eg = 0;
    let u = 0;
    let occ: [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2] = [0, 0, 0, 0, 0];

    if (d <= 3) {
      t2g = d;
      eg = 0;
      u = d;
      for (let i = 0; i < d; i += 1) occ[i] = 1;
    } else if (d >= 8) {
      t2g = 6;
      eg = d - 6;
      u = 10 - d;
      occ = [2, 2, 2, eg >= 1 ? (eg >= 3 ? 2 : 1) : 0, eg >= 2 ? (eg >= 4 ? 2 : 1) : 0];
    } else if (spin === 'low_spin') {
      if (d <= 6) {
        t2g = d;
        eg = 0;
        u = 6 - d;
        // Fill first 3 orbitals with 1 each, then pair
        const arr: number[] = [1, 1, 1, 0, 0];
        let rem = d - 3;
        for (let i = 0; i < 3 && rem > 0; i += 1) {
          arr[i] += 1;
          rem -= 1;
        }
        occ = arr as typeof occ;
      } else {
        // d7 low spin
        t2g = 6;
        eg = 1;
        u = 1;
        occ = [2, 2, 2, 1, 0];
      }
    } else {
      // High spin d4..d7
      if (d === 4) {
        t2g = 3;
        eg = 1;
        u = 4;
        occ = [1, 1, 1, 1, 0];
      } else if (d === 5) {
        t2g = 3;
        eg = 2;
        u = 5;
        occ = [1, 1, 1, 1, 1];
      } else if (d === 6) {
        t2g = 4;
        eg = 2;
        u = 4;
        occ = [2, 1, 1, 1, 1];
      } else {
        t2g = 5;
        eg = 2;
        u = 3;
        occ = [2, 2, 1, 1, 1];
      }
    }

    return {
      cftConfig: `t2g^${t2g} eg^${eg}`,
      cftConfigLatex: `t_{2g}^{${t2g}}\\,e_{g}^{${eg}}`,
      unpaired: u,
      orbitalOccupancies: [
        { id: 'd_xy', latex: 'd_{xy}', electrons: occ[0], tier: 0, groupLabelLatex: 't_{2g}' },
        { id: 'd_yz', latex: 'd_{yz}', electrons: occ[1], tier: 0, groupLabelLatex: 't_{2g}' },
        { id: 'd_xz', latex: 'd_{xz}', electrons: occ[2], tier: 0, groupLabelLatex: 't_{2g}' },
        { id: 'd_z2', latex: 'd_{z^2}', electrons: occ[3], tier: 1, groupLabelLatex: 'e_{g}' },
        { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: occ[4], tier: 1, groupLabelLatex: 'e_{g}' },
      ],
    };
  }

  if (geometry === 'tetrahedral') {
    let e = 0;
    let t2 = 0;
    let u = 0;
    if (d <= 2) {
      e = d;
      t2 = 0;
      u = d;
    } else if (d <= 5) {
      e = 2;
      t2 = d - 2;
      u = d;
    } else if (d <= 7) {
      e = d - 3;
      t2 = 3;
      u = 10 - d;
    } else {
      e = 4;
      t2 = d - 4;
      u = 10 - d;
    }

    const eOcc: [0 | 1 | 2, 0 | 1 | 2] = [
      e >= 1 ? (e >= 3 ? 2 : 1) : 0,
      e >= 2 ? (e >= 4 ? 2 : 1) : 0,
    ];
    const t2Occ: [0 | 1 | 2, 0 | 1 | 2, 0 | 1 | 2] = [
      t2 >= 1 ? (t2 >= 4 ? 2 : 1) : 0,
      t2 >= 2 ? (t2 >= 5 ? 2 : 1) : 0,
      t2 >= 3 ? (t2 >= 6 ? 2 : 1) : 0,
    ];

    return {
      cftConfig: `e^${e} t2^${t2}`,
      cftConfigLatex: `e^{${e}}\\,t_{2}^{${t2}}`,
      unpaired: u,
      orbitalOccupancies: [
        { id: 'd_z2', latex: 'd_{z^2}', electrons: eOcc[0], tier: 0, groupLabelLatex: 'e' },
        { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: eOcc[1], tier: 0, groupLabelLatex: 'e' },
        { id: 'd_xy', latex: 'd_{xy}', electrons: t2Occ[0], tier: 1, groupLabelLatex: 't_2' },
        { id: 'd_yz', latex: 'd_{yz}', electrons: t2Occ[1], tier: 1, groupLabelLatex: 't_2' },
        { id: 'd_xz', latex: 'd_{xz}', electrons: t2Occ[2], tier: 1, groupLabelLatex: 't_2' },
      ],
    };
  }

  if (geometry === 'square_planar') {
    // Energy order: (dxz = dyz) < dz2 < dxy < dx2-y2
    const arr: [number, number, number, number, number] = [0, 0, 0, 0, 0];
    let rem = d;
    // Fill dxz, dyz (Hund up to 2, then pair up to 4)
    for (let i = 0; i < 2 && rem > 0; i += 1) {
      arr[i] += 1;
      rem -= 1;
    }
    for (let i = 0; i < 2 && rem > 0; i += 1) {
      arr[i] += 1;
      rem -= 1;
    }
    // dz2
    const dz2Add = Math.min(2, rem);
    arr[2] = dz2Add;
    rem -= dz2Add;
    // dxy
    const dxyAdd = Math.min(2, rem);
    arr[3] = dxyAdd;
    rem -= dxyAdd;
    // dx2-y2
    const dx2Add = Math.min(2, rem);
    arr[4] = dx2Add;

    const dxzdyzCount = arr[0] + arr[1];
    const u =
      d === 8 ? 0 : d === 7 ? 1 : d === 9 ? 1 : d === 6 ? 0 : d <= 2 ? d : d <= 4 ? 4 - d : 1;

    const cftConfig =
      d >= 6 && d <= 9
        ? `(dxz,dyz)^${dxzdyzCount} dz2^${arr[2]} dxy^${arr[3]} dx2-y2^${arr[4]}`
        : `sq_planar(d^${d})`;
    const cftConfigLatex =
      d >= 6 && d <= 9
        ? `(d_{xz},d_{yz})^{${dxzdyzCount}}\\,d_{z^2}^{${arr[2]}}\\,d_{xy}^{${arr[3]}}\\,d_{x^2-y^2}^{${arr[4]}}`
        : `(d_{xz},d_{yz})^{${dxzdyzCount}}\\,d_{z^2}^{${arr[2]}}\\,d_{xy}^{${arr[3]}}\\,d_{x^2-y^2}^{${arr[4]}}`;

    return {
      cftConfig,
      cftConfigLatex,
      unpaired: u,
      orbitalOccupancies: [
        { id: 'd_xz', latex: 'd_{xz}', electrons: arr[0] as 0 | 1 | 2, tier: 0 },
        { id: 'd_yz', latex: 'd_{yz}', electrons: arr[1] as 0 | 1 | 2, tier: 0 },
        { id: 'd_z2', latex: 'd_{z^2}', electrons: arr[2] as 0 | 1 | 2, tier: 1 },
        { id: 'd_xy', latex: 'd_{xy}', electrons: arr[3] as 0 | 1 | 2, tier: 2 },
        { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: arr[4] as 0 | 1 | 2, tier: 3 },
      ],
    };
  }

  if (geometry === 'linear' || geometry === 'trigonal_planar') {
    const u = d <= 5 ? d : 10 - d;
    const arr = [0, 0, 0, 0, 0];
    let rem = d;
    for (let i = 0; i < 5 && rem > 0; i += 1) {
      arr[i] += 1;
      rem -= 1;
    }
    for (let i = 0; i < 5 && rem > 0; i += 1) {
      arr[i] += 1;
      rem -= 1;
    }
    const orbitalOccupancies: OrbitalOccupancy[] =
      geometry === 'linear'
        ? [
            { id: 'd_xy', latex: 'd_{xy}', electrons: arr[0] as 0 | 1 | 2, tier: 0 },
            { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: arr[1] as 0 | 1 | 2, tier: 0 },
            { id: 'd_xz', latex: 'd_{xz}', electrons: arr[2] as 0 | 1 | 2, tier: 1 },
            { id: 'd_yz', latex: 'd_{yz}', electrons: arr[3] as 0 | 1 | 2, tier: 1 },
            { id: 'd_z2', latex: 'd_{z^2}', electrons: arr[4] as 0 | 1 | 2, tier: 2 },
          ]
        : [
            { id: 'd_z2', latex: 'd_{z^2}', electrons: arr[0] as 0 | 1 | 2, tier: 0 },
            { id: 'd_xz', latex: 'd_{xz}', electrons: arr[1] as 0 | 1 | 2, tier: 1 },
            { id: 'd_yz', latex: 'd_{yz}', electrons: arr[2] as 0 | 1 | 2, tier: 1 },
            { id: 'd_xy', latex: 'd_{xy}', electrons: arr[3] as 0 | 1 | 2, tier: 2 },
            { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: arr[4] as 0 | 1 | 2, tier: 2 },
          ];
    return {
      cftConfig: `d^${d}`,
      cftConfigLatex: `d^{${d}}`,
      unpaired: u,
      orbitalOccupancies,
    };
  }

  // CN = 5 (tbp, sq_pyr, both_tbp_sq_pyr)
  const u = spin === 'low_spin' ? (d <= 8 ? d % 2 : 10 - d) : d <= 5 ? d : 10 - d;
  const arr = [0, 0, 0, 0, 0];
  let rem = d;
  if (spin === 'low_spin') {
    if (geometry === 'sq_pyr') {
      // (dxz=dyz) < dxy < dz2 < dx2-y2
      for (let i = 0; i < 2 && rem > 0; i += 1) {
        arr[i] += 1;
        rem -= 1;
      }
      for (let i = 0; i < 2 && rem > 0; i += 1) {
        arr[i] += 1;
        rem -= 1;
      }
      for (let i = 2; i < 5 && rem > 0; i += 1) {
        const add = Math.min(2, rem);
        arr[i] += add;
        rem -= add;
      }
    } else {
      // TBP: (dxz=dyz) < (dxy=dx2-y2) < dz2
      for (let i = 0; i < 2 && rem > 0; i += 1) {
        arr[i] += 1;
        rem -= 1;
      }
      for (let i = 0; i < 2 && rem > 0; i += 1) {
        arr[i] += 1;
        rem -= 1;
      }
      for (let i = 2; i < 4 && rem > 0; i += 1) {
        arr[i] += 1;
        rem -= 1;
      }
      for (let i = 2; i < 4 && rem > 0; i += 1) {
        arr[i] += 1;
        rem -= 1;
      }
      if (rem > 0) arr[4] = Math.min(2, rem);
    }
  } else {
    for (let i = 0; i < 5 && rem > 0; i += 1) {
      arr[i] += 1;
      rem -= 1;
    }
    for (let i = 0; i < 5 && rem > 0; i += 1) {
      arr[i] += 1;
      rem -= 1;
    }
  }

  const orbitalOccupancies: OrbitalOccupancy[] =
    geometry === 'sq_pyr'
      ? [
          { id: 'd_xz', latex: 'd_{xz}', electrons: arr[0] as 0 | 1 | 2, tier: 0 },
          { id: 'd_yz', latex: 'd_{yz}', electrons: arr[1] as 0 | 1 | 2, tier: 0 },
          { id: 'd_xy', latex: 'd_{xy}', electrons: arr[2] as 0 | 1 | 2, tier: 1 },
          { id: 'd_z2', latex: 'd_{z^2}', electrons: arr[3] as 0 | 1 | 2, tier: 2 },
          { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: arr[4] as 0 | 1 | 2, tier: 3 },
        ]
      : [
          { id: 'd_xz', latex: 'd_{xz}', electrons: arr[0] as 0 | 1 | 2, tier: 0 },
          { id: 'd_yz', latex: 'd_{yz}', electrons: arr[1] as 0 | 1 | 2, tier: 0 },
          { id: 'd_xy', latex: 'd_{xy}', electrons: arr[2] as 0 | 1 | 2, tier: 1 },
          { id: 'd_x2y2', latex: 'd_{x^2-y^2}', electrons: arr[3] as 0 | 1 | 2, tier: 1 },
          { id: 'd_z2', latex: 'd_{z^2}', electrons: arr[4] as 0 | 1 | 2, tier: 2 },
        ];

  const cftConfig = spin === 'low_spin' ? `cn5_ls(d^${d})` : `cn5_hs(d^${d})`;
  const cftConfigLatex =
    geometry === 'sq_pyr'
      ? `(d_{xz},d_{yz})^{${arr[0] + arr[1]}}\\,d_{xy}^{${arr[2]}}\\,d_{z^2}^{${arr[3]}}\\,d_{x^2-y^2}^{${arr[4]}}`
      : `(d_{xz},d_{yz})^{${arr[0] + arr[1]}}\\,(d_{xy},d_{x^2-y^2})^{${arr[2] + arr[3]}}\\,d_{z^2}^{${arr[4]}}`;

  return {
    cftConfig,
    cftConfigLatex,
    unpaired: u,
    orbitalOccupancies,
  };
}

function summarizeDonorSites(sites: DonorSite[]): string[] {
  const counts = new Map<string, number>();
  for (const s of sites) {
    const info = LIGAND_TABLE[s.ligand];
    const cls =
      s.donorClass === 'N_weak'
        ? 'N-donor (weak)'
        : s.donorClass === 'halide'
          ? 'halide'
          : s.donorClass === 'macrocycle'
            ? 'macrocycle N₄'
            : s.donorClass === 'pi'
              ? 'η² π-donor'
              : s.donorClass === 'M-M'
                ? 'M–M bond'
                : `${s.donorClass}-donor`;
    const key = `${info.displayLabel} (${cls})`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([k, v]) => `${v} × ${k}`);
}

function resolveCn5Geometry(
  metal: string,
  complexCharge: number,
  ligands: CanonicalLigandId[],
  formulaHint?: string
): GeometryType {
  const count = (id: CanonicalLigandId) => ligands.filter((l) => l === id).length;
  if (metal === 'Ni' && complexCharge === -3 && ligands.length === 5 && count('CN-') === 5) {
    return 'both_tbp_sq_pyr';
  }
  if (
    (metal === 'V' && complexCharge === 0 && ligands.length === 3 && count('O2-') === 1 && count('acac-') === 2) ||
    (metal === 'Cu' && complexCharge === 2 && ligands.length === 5 && count('NH3') === 5) ||
    (metal === 'Co' && complexCharge === -3 && ligands.length === 5 && count('CN-') === 5)
  ) {
    return 'sq_pyr';
  }
  const norm = (formulaHint ?? '').replace(/\s+/g, '');
  if (norm === '[Ni(CN)5]3-' || norm === 'Ni(CN)5^3-') return 'both_tbp_sq_pyr';
  if (norm === 'VO(acac)2' || norm === '[VO(acac)2]' || norm === '[Cu(NH3)5]2+' || norm === '[Co(CN)5]3-') {
    return 'sq_pyr';
  }
  return 'tbp';
}

export interface PredictInput {
  metal: string;
  ligands: CanonicalLigandId[];
  complexCharge: number;
  noAsPlus?: boolean;
  formulaHint?: string;
}

export function predictComplex(input: PredictInput): Prediction {
  const noAsPlus = Boolean(input.noAsPlus);
  const metalInfo = METALS[input.metal];
  if (!metalInfo) {
    throw new Error(`Unknown d-block metal: '${input.metal}'`);
  }

  const { cn, os, dElectrons } = computeCnOsDn(
    input.metal,
    input.ligands,
    input.complexCharge,
    noAsPlus
  );
  const sites = expandDonorSites(input.ligands, noAsPlus);
  const donorSummary = summarizeDonorSites(sites);
  const warnings: string[] = [];

  if (dElectrons < 0 || dElectrons > 10) {
    warnings.push(
      `Computed d-electron count d^${dElectrons} is outside the standard d⁰–d¹⁰ range; check net charge or ligand count.`
    );
  }

  const steps: TraceStep[] = [];
  const trace: string[] = [];
  const osStr = os >= 0 ? `+${os}` : `${os}`;
  const preMsg = `CN = ${cn}, ${input.metal}(${osStr}), ${metalInfo.series}d^${dElectrons} (Group ${metalInfo.group} − (${osStr}))`;
  steps.push({
    nodeId: 'pre_step',
    title: 'Pre-Step: Coordination Number & d-count',
    ruleTag: 'Step 1',
    detail: preMsg,
    detailLatex: `\\text{CN}=${cn},\\;\\text{${input.metal}}^{${osStr}}\\,(${metalInfo.series}d^{${dElectrons}})`,
  });
  trace.push(`Step 1: CN=${cn}, ${input.metal}(${osStr}), ${metalInfo.series}d^${dElectrons}`);

  const finalize = (
    geometry: GeometryType,
    hybridisation: HybridisationType,
    spin: SpinStateType,
    hybridisationNote?: string
  ): Prediction => {
    const cft = buildOrbitalOccupancies(geometry, dElectrons, spin);
    const muBM = Number(Math.sqrt(cft.unpaired * (cft.unpaired + 2)).toFixed(2));
    return {
      cn,
      os,
      dElectrons,
      series: metalInfo.series,
      geometry,
      geometryLabel: GEOMETRY_LABELS[geometry],
      hybridisation,
      hybridisationLatex: HYBRIDISATION_LATEX[hybridisation],
      hybridisationNote,
      spin,
      spinLabel: SPIN_LABELS[spin],
      cftConfig: cft.cftConfig,
      cftConfigLatex: cft.cftConfigLatex,
      orbitalOccupancies: cft.orbitalOccupancies,
      unpaired: cft.unpaired,
      muBM,
      isDiamagnetic: cft.unpaired === 0,
      donorSummary,
      steps,
      trace,
      activeNodeIds: steps.map((s) => s.nodeId),
      warnings,
    };
  };

  // ---- CN = 2 ----
  if (cn === 2) {
    steps.push({
      nodeId: 'cn_2',
      title: 'CN = 2 Branch',
      ruleTag: 'CN = 2',
      detail: 'Coordination number is 2 → Linear geometry.',
    });
    steps.push({
      nodeId: 'out_cn2',
      title: 'Result: Linear, sp',
      ruleTag: 'Output',
      detail: 'Linear geometry with sp hybridisation.',
      detailLatex: '\\text{Linear},\\;sp',
    });
    trace.push('CN=2 -> linear, sp');
    return finalize('linear', 'sp', 'na');
  }

  // ---- CN = 3 ----
  if (cn === 3) {
    steps.push({
      nodeId: 'cn_3',
      title: 'CN = 3 Branch',
      ruleTag: 'CN = 3',
      detail: 'Coordination number is 3 → Trigonal Planar geometry.',
    });
    steps.push({
      nodeId: 'out_cn3',
      title: 'Result: Trigonal Planar, sp²',
      ruleTag: 'Output',
      detail: 'Trigonal Planar geometry with sp² hybridisation.',
      detailLatex: '\\text{Trigonal Planar},\\;sp^2',
    });
    trace.push('CN=3 -> trigonal_planar, sp2');
    return finalize('trigonal_planar', 'sp2', 'na');
  }

  // ---- CN = 5 ----
  if (cn === 5) {
    const geom = resolveCn5Geometry(
      input.metal,
      input.complexCharge,
      input.ligands,
      input.formulaHint
    );
    steps.push({
      nodeId: 'cn_5',
      title: 'CN = 5 Branch',
      ruleTag: 'CN = 5',
      detail: `Geometry lookup → ${GEOMETRY_LABELS[geom]}. Evaluate d^${dElectrons} electron count.`,
    });

    if (dElectrons <= 4) {
      steps.push({
        nodeId: 'cn5_d04',
        title: 'd⁰–d⁴ Inner-Orbital Rule',
        ruleTag: 'd⁰–d⁴',
        detail: `d^${dElectrons} ≤ 4 guarantees an empty inner d orbital → dsp³ (Low Spin).`,
      });
      steps.push({
        nodeId: 'out_cn5_dsp3',
        title: `Result: ${GEOMETRY_LABELS[geom]}, dsp³`,
        ruleTag: 'Output',
        detail: 'Low Spin inner-orbital dsp³.',
        detailLatex: `\\text{${GEOMETRY_LABELS[geom]}},\\;dsp^3`,
      });
      trace.push(`CN=5, d^${dElectrons} (0-4) -> ${geom}, dsp3`);
      return finalize(geom, 'dsp3', 'low_spin');
    }

    if (dElectrons >= 9) {
      steps.push({
        nodeId: 'cn5_d910',
        title: 'd⁹–d¹⁰ Outer-Orbital Rule',
        ruleTag: 'd⁹–d¹⁰',
        detail: `d^${dElectrons} ≥ 9 leaves no inner d orbital empty → sp³d (High Spin).`,
      });
      steps.push({
        nodeId: 'out_cn5_sp3d',
        title: `Result: ${GEOMETRY_LABELS[geom]}, sp³d`,
        ruleTag: 'Output',
        detail: 'High Spin outer-orbital sp³d.',
        detailLatex: `\\text{${GEOMETRY_LABELS[geom]}},\\;sp^3d`,
      });
      trace.push(`CN=5, d^${dElectrons} (9-10) -> ${geom}, sp3d`);
      return finalize(geom, 'sp3d', 'high_spin');
    }

    const vote = majoritySflVote(sites, (s) => SFL_CN5_D58.has(s.ligand), true);
    steps.push({
      nodeId: 'cn5_d58',
      title: 'd⁵–d⁸ Ligand Field Check',
      ruleTag: 'd⁵–d⁸',
      detail: `Donor vote (${vote.sflCount} SFL vs ${vote.wflCount} WFL) → ${vote.wins ? 'Strong Field dominates' : 'Weak Field dominates'}.`,
    });

    if (vote.wins) {
      steps.push({
        nodeId: 'out_cn5_dsp3',
        title: `Result: ${GEOMETRY_LABELS[geom]}, dsp³`,
        ruleTag: 'Output',
        detail: 'Low Spin inner-orbital dsp³.',
        detailLatex: `\\text{${GEOMETRY_LABELS[geom]}},\\;dsp^3`,
      });
      trace.push(`CN=5, d^${dElectrons} (SFL) -> ${geom}, dsp3`);
      return finalize(geom, 'dsp3', 'low_spin');
    }

    steps.push({
      nodeId: 'out_cn5_sp3d',
      title: `Result: ${GEOMETRY_LABELS[geom]}, sp³d`,
      ruleTag: 'Output',
      detail: 'High Spin outer-orbital sp³d.',
      detailLatex: `\\text{${GEOMETRY_LABELS[geom]}},\\;sp^3d`,
    });
    trace.push(`CN=5, d^${dElectrons} (WFL) -> ${geom}, sp3d`);
    return finalize(geom, 'sp3d', 'high_spin');
  }

  // ---- CN = 4 ----
  if (cn === 4) {
    steps.push({
      nodeId: 'cn_4',
      title: 'CN = 4 Branch',
      ruleTag: 'CN = 4',
      detail: 'Test Group A (Square Planar, dsp²) conditions (i)–(v); otherwise route to Group B (Tetrahedral).',
    });

    let groupANode: FlowchartNodeId | null = null;
    let groupAReason = '';

    // (i) 4d^8 / 5d^8 metal
    if ((metalInfo.series === 4 || metalInfo.series === 5) && dElectrons === 8) {
      groupANode = 'cn4_a1';
      groupAReason = `${metalInfo.series}d⁸ metal (${input.metal}) has large crystal-field splitting Δ → pairs regardless of ligands.`;
      trace.push('CN=4 Group A (i): 4d^8/5d^8 metal');
    }
    // (iv) Macrocycles
    else if (sites.some((s) => s.donorClass === 'macrocycle')) {
      groupANode = 'cn4_a4';
      groupAReason = 'Planar tetradentate macrocycle (porphyrin / phthalocyanine / salen) enforces planar geometry.';
      trace.push('CN=4 Group A (iv): porphyrin/phthalocyanine/salen');
    }
    // (ii) 3d^8 with SFL
    else if (metalInfo.series === 3 && dElectrons === 8) {
      const vote = majoritySflVote(sites, (s) => SFL_CN4_3D8.has(s.ligand), true);
      if (vote.wins) {
        groupANode = 'cn4_a2';
        groupAReason = `3d⁸ center with strong-field donor majority (${vote.sflCount}/${sites.length} from {NH₃, en, NO₂⁻, CN⁻, CO, dmg⁻, gly⁻}).`;
        trace.push('CN=4 Group A (ii): 3d^8 with SFL');
      }
    }
    // (iii) 3d^9 non-halide
    else if (metalInfo.series === 3 && dElectrons === 9) {
      const vote = majoritySflVote(sites, (s) => s.donorClass !== 'halide', false);
      if (vote.wins) {
        groupANode = 'cn4_a3';
        groupAReason = `3d⁹ center with non-halide donor majority (${vote.sflCount}/${sites.length} non-halide).`;
        trace.push('CN=4 Group A (iii): 3d^9 non-halide');
      }
    }
    // (v) 3d^7 with CN- or dmg-
    else if (metalInfo.series === 3 && dElectrons === 7) {
      const vote = majoritySflVote(
        sites,
        (s) => s.ligand === 'CN-' || s.ligand === 'dmg-',
        false
      );
      if (vote.wins) {
        groupANode = 'cn4_a5';
        groupAReason = `3d⁷ center with CN⁻ or dmg⁻ majority (${vote.sflCount}/${sites.length}).`;
        trace.push('CN=4 Group A (v): 3d^7 with CN- or dmg-');
      }
    }

    if (groupANode) {
      steps.push({
        nodeId: groupANode,
        title: `Matched ${groupANode === 'cn4_a1' ? 'Group A (i)' : groupANode === 'cn4_a2' ? 'Group A (ii)' : groupANode === 'cn4_a3' ? 'Group A (iii)' : groupANode === 'cn4_a4' ? 'Group A (iv)' : 'Group A (v)'}`,
        ruleTag: 'Group A',
        detail: groupAReason,
      });
      steps.push({
        nodeId: 'out_cn4_sqpl',
        title: 'Result: Square Planar, dsp², Low Spin',
        ruleTag: 'Output',
        detail: 'Inner-orbital dsp² hybridisation (using d_{x²−y²}, s, p_x, p_y).',
        detailLatex: '\\text{Square Planar},\\;dsp^2,\\;\\text{Low Spin}',
      });
      return finalize('square_planar', 'dsp2', 'low_spin');
    }

    // Group B
    steps.push({
      nodeId: 'cn4_b',
      title: 'Routed to CN = 4 Group B',
      ruleTag: 'Group B',
      detail: 'Does not satisfy Group A (i)–(v) → Tetrahedral (always High Spin in tetrahedral CFT).',
    });

    if (dElectrons === 0 && input.ligands.every((l) => l === 'O2-')) {
      steps.push({
        nodeId: 'cn4_b_oxo',
        title: 'd⁰ Oxo-Species Footnote',
        ruleTag: 'd⁰ Oxo',
        detail: 'd⁰ oxo complex uses empty inner d orbitals with s → d³s (also noted as sd³).',
      });
      steps.push({
        nodeId: 'out_cn4_d3s',
        title: 'Result: Tetrahedral, d³s',
        ruleTag: 'Output',
        detail: 'Tetrahedral d³s (sd³) hybridisation, 0 unpaired e⁻.',
        detailLatex: '\\text{Tetrahedral},\\;d^3s\\;(sd^3)',
      });
      trace.push('CN=4 Group B (d^0 oxo footnote) -> tetrahedral, d3s');
      return finalize('tetrahedral', 'd3s', 'high_spin', 'Also written sd³');
    }

    steps.push({
      nodeId: 'out_cn4_sp3',
      title: 'Result: Tetrahedral, sp³, High Spin',
      ruleTag: 'Output',
      detail: 'Tetrahedral sp³ hybridisation (Δ_t ≈ 4/9 Δ_o < P).',
      detailLatex: '\\text{Tetrahedral},\\;sp^3,\\;\\text{High Spin}',
    });
    trace.push('CN=4 Group B -> tetrahedral, sp3');
    return finalize('tetrahedral', 'sp3', 'high_spin');
  }

  // ---- CN = 6 ----
  if (cn === 6) {
    steps.push({
      nodeId: 'cn_6',
      title: 'CN = 6 Branch (Octahedral)',
      ruleTag: 'CN = 6',
      detail: `Six-coordinate complex → Octahedral geometry. Check d^${dElectrons} regime.`,
    });

    if (dElectrons <= 3) {
      steps.push({
        nodeId: 'cn6_d03',
        title: 'd⁰–d³ Unambiguous Regime',
        ruleTag: 'd⁰–d³',
        detail: `d^${dElectrons} always leaves ≥ 2 inner d orbitals vacant regardless of ligand.`,
      });
      steps.push({
        nodeId: 'out_cn6_d2sp3_na',
        title: 'Result: Octahedral, d²sp³, Spin N/A',
        ruleTag: 'Output',
        detail: 'Always d²sp³; spin state is N/A since no pairing decision exists.',
        detailLatex: '\\text{Octahedral},\\;d^2sp^3,\\;\\text{Spin: N/A}',
      });
      trace.push('CN=6 d^0-3 -> octahedral, d2sp3');
      return finalize('octahedral', 'd2sp3', 'na');
    }

    if (dElectrons >= 8) {
      steps.push({
        nodeId: 'cn6_d810',
        title: 'd⁸–d¹⁰ Unambiguous Regime',
        ruleTag: 'd⁸–d¹⁰',
        detail: `d^${dElectrons} keeps e_g orbitals partially/fully occupied, preventing inner d²sp³.`,
      });
      steps.push({
        nodeId: 'out_cn6_sp3d2_na',
        title: 'Result: Octahedral, sp³d², Spin N/A',
        ruleTag: 'Output',
        detail: 'Always sp³d²; spin state is N/A since configuration is unique.',
        detailLatex: '\\text{Octahedral},\\;sp^3d^2,\\;\\text{Spin: N/A}',
      });
      trace.push('CN=6 d^8-10 -> octahedral, sp3d2');
      return finalize('octahedral', 'sp3d2', 'na');
    }

    // d^4–d^7
    steps.push({
      nodeId: 'cn6_d47',
      title: 'd⁴–d⁷ Spin Decision (Group A vs B)',
      ruleTag: 'd⁴–d⁷',
      detail: `d^${dElectrons} requires checking Group A (i)–(v) to decide Low Spin (d²sp³) vs High Spin (sp³d²).`,
    });

    let groupANode: FlowchartNodeId | null = null;
    let groupAReason = '';
    let hitTieException = false;

    if (metalInfo.series === 4 || metalInfo.series === 5) {
      groupANode = 'cn6_a1';
      groupAReason = `${metalInfo.series}d series metal (${input.metal}) always has Δ_o > P → Low Spin even with halides.`;
      trace.push('CN=6 Group A (i): 4d/5d metal');
    } else if (metalInfo.series === 3 && (os <= 0 || os >= 4)) {
      groupANode = 'cn6_a2';
      groupAReason = `3d metal with OS = ${osStr} (${os <= 0 ? '≤ 0' : '≥ +4'}) triggers pairing → Low Spin.`;
      trace.push('CN=6 Group A (ii): 3d with OS <= 0 or >= +4');
    } else if (input.metal === 'Co' && os === 3 && dElectrons === 6) {
      const sortedLigs = [...input.ligands].sort();
      const target = ['F-', 'F-', 'F-', 'H2O', 'H2O', 'H2O'];
      if (sortedLigs.length === 6 && sortedLigs.every((v, idx) => v === target[idx])) {
        hitTieException = true;
        steps.push({
          nodeId: 'cn6_tie_exc',
          title: 'NOTE (iv): [CoF₃(H₂O)₃] Tie Exception',
          ruleTag: 'Exception',
          detail:
            '3 F⁻ (halide) vs 3 H₂O (O-donor) is a 3:3 tie; unlike usual ties, [CoF₃(H₂O)₃] remains High Spin (sp³d²).',
        });
        trace.push('NOTE (iv) exception: [CoF3(H2O)3] -> High Spin (sp3d2)');
      } else {
        const vote = majoritySflVote(sites, (s) => s.donorClass !== 'halide', true);
        if (vote.wins) {
          groupANode = 'cn6_a5';
          groupAReason = `Co³⁺ (3d⁶) pairs with all non-halide donors (${vote.sflCount}/6 non-halide, incl. O-donors like H₂O & ox²⁻).`;
          trace.push('CN=6 Group A (v): Co3+ (3d6) non-halide');
        }
      }
    } else if (os === 3) {
      const vote = majoritySflVote(
        sites,
        (s) => s.donorClass === 'C' || s.donorClass === 'N',
        true
      );
      if (vote.wins) {
        groupANode = 'cn6_a3';
        groupAReason = `3d metal in OS = +3 pairs with C/N donors (${vote.sflCount}/6), excluding weak-field NCS⁻.`;
        trace.push('CN=6 Group A (iii): 3d OS=+3 C/N donors (excl. NCS-)');
      }
    } else if (os === 2) {
      const vote = majoritySflVote(sites, (s) => SFL_CN6_OS2.has(s.ligand), true);
      if (vote.wins) {
        groupANode = 'cn6_a4';
        groupAReason = `3d metal in OS = +2 pairs only with {CO, CN⁻, NO₂⁻, bipy, phen, NO⁺} (${vote.sflCount}/6).`;
        trace.push('CN=6 Group A (iv): 3d OS=+2 strong C/N');
      }
    }

    if (groupANode) {
      const tagMap: Partial<Record<FlowchartNodeId, string>> = {
        cn6_a1: 'Group A (i)',
        cn6_a2: 'Group A (ii)',
        cn6_a3: 'Group A (iii)',
        cn6_a4: 'Group A (iv)',
        cn6_a5: 'Group A (v)',
      };
      steps.push({
        nodeId: groupANode,
        title: `Matched ${tagMap[groupANode]}`,
        ruleTag: 'Group A',
        detail: groupAReason,
      });
      steps.push({
        nodeId: 'out_cn6_ls',
        title: 'Result: Octahedral, d²sp³, Low Spin',
        ruleTag: 'Output',
        detail: 'Inner-orbital Low Spin octahedral complex.',
        detailLatex: '\\text{Octahedral},\\;d^2sp^3,\\;\\text{Low Spin}',
      });
      return finalize('octahedral', 'd2sp3', 'low_spin');
    }

    if (!hitTieException) {
      steps.push({
        nodeId: 'cn6_b',
        title: 'Routed to CN = 6 Group B',
        ruleTag: 'Group B',
        detail: `Does not satisfy Group A (i)–(v) for 3d d^${dElectrons} (${input.metal}(${osStr})) → High Spin.`,
      });
    }
    steps.push({
      nodeId: 'out_cn6_hs',
      title: 'Result: Octahedral, sp³d², High Spin',
      ruleTag: 'Output',
      detail: 'Outer-orbital High Spin octahedral complex.',
      detailLatex: '\\text{Octahedral},\\;sp^3d^2,\\;\\text{High Spin}',
    });
    trace.push('CN=6 Group B -> octahedral, sp3d2 (High Spin)');
    return finalize('octahedral', 'sp3d2', 'high_spin');
  }

  throw new Error(
    `Unsupported Coordination Number CN = ${cn}. This JEE flowchart handles CN = 2, 3, 4, 5, and 6.`
  );
}

export type SolveFormulaResult =
  | { ok: true; parsed: ParsedComplex; prediction: Prediction; noAsPlus: boolean }
  | { ok: false; error: string; hint?: string };

export function solveFormula(rawInput: string, noAsPlusOverride?: boolean): SolveFormulaResult {
  const parsedRes = parseFormula(rawInput);
  if (!parsedRes.ok) {
    return parsedRes;
  }
  const { parsed } = parsedRes;
  const noAsPlus = noAsPlusOverride !== undefined ? noAsPlusOverride : parsed.defaultNoAsPlus;
  try {
    const prediction = predictComplex({
      metal: parsed.metal,
      ligands: parsed.ligands,
      complexCharge: parsed.complexCharge,
      noAsPlus,
      formulaHint: parsed.rawInput,
    });
    return { ok: true, parsed, prediction, noAsPlus };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to evaluate complex.';
    return {
      ok: false,
      error: message,
      hint: 'Check ligand counts and denticity so total CN is 2, 3, 4, 5, or 6.',
    };
  }
}

