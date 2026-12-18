export type MetalSeries = 3 | 4 | 5;

export interface MetalInfo {
  symbol: string;
  name: string;
  group: number;
  series: MetalSeries;
}

export type DonorClass =
  | 'C'
  | 'N'
  | 'N_weak'
  | 'O'
  | 'mixed_ON'
  | 'macrocycle'
  | 'halide'
  | 'S'
  | 'P'
  | 'pi'
  | 'M-M';

export type CanonicalLigandId =
  | 'CO'
  | 'CN-'
  | 'NH3'
  | 'en'
  | 'NO2-'
  | 'bipy'
  | 'phen'
  | 'py'
  | 'dmg-'
  | 'NO'
  | 'NO+'
  | 'NCS-'
  | 'H2O'
  | 'OH-'
  | 'O2-'
  | 'ox2-'
  | 'acac-'
  | 'CO3^2-'
  | 'ONO-'
  | 'gly-'
  | 'EDTA4-'
  | 'porphyrin'
  | 'phthalocyanine'
  | 'salen'
  | 'F-'
  | 'Cl-'
  | 'Br-'
  | 'I-'
  | 'SCN-'
  | 'PPh3'
  | 'PF3'
  | 'C2H4'
  | 'M-M';

export interface LigandInfo {
  id: CanonicalLigandId;
  charge: number;
  denticity: number;
  donorClass: DonorClass;
  latex: string;
  displayLabel: string;
  aliases: string[];
}

export type GeometryType =
  | 'linear'
  | 'trigonal_planar'
  | 'tetrahedral'
  | 'square_planar'
  | 'tbp'
  | 'sq_pyr'
  | 'both_tbp_sq_pyr'
  | 'octahedral';

export type HybridisationType =
  | 'sp'
  | 'sp2'
  | 'sp3'
  | 'dsp2'
  | 'd3s'
  | 'dsp3'
  | 'sp3d'
  | 'd2sp3'
  | 'sp3d2';

export type SpinStateType = 'low_spin' | 'high_spin' | 'na';

export type FlowchartNodeId =
  | 'pre_step'
  | 'cn_2'
  | 'out_cn2'
  | 'cn_3'
  | 'out_cn3'
  | 'cn_4'
  | 'cn4_a1'
  | 'cn4_a2'
  | 'cn4_a3'
  | 'cn4_a4'
  | 'cn4_a5'
  | 'out_cn4_sqpl'
  | 'cn4_b'
  | 'cn4_b_oxo'
  | 'out_cn4_d3s'
  | 'out_cn4_sp3'
  | 'cn_5'
  | 'cn5_d04'
  | 'cn5_d58'
  | 'cn5_d910'
  | 'out_cn5_dsp3'
  | 'out_cn5_sp3d'
  | 'cn_6'
  | 'cn6_d03'
  | 'out_cn6_d2sp3_na'
  | 'cn6_d810'
  | 'out_cn6_sp3d2_na'
  | 'cn6_d47'
  | 'cn6_a1'
  | 'cn6_a2'
  | 'cn6_a3'
  | 'cn6_a4'
  | 'cn6_a5'
  | 'cn6_tie_exc'
  | 'out_cn6_ls'
  | 'cn6_b'
  | 'out_cn6_hs';

export interface TraceStep {
  nodeId: FlowchartNodeId;
  title: string;
  ruleTag: string;
  detail: string;
  detailLatex?: string;
}

export interface OrbitalOccupancy {
  id: 'd_xy' | 'd_yz' | 'd_xz' | 'd_z2' | 'd_x2y2';
  latex: string;
  electrons: 0 | 1 | 2;
  tier: number;
  groupLabelLatex?: string;
}

export interface ParsedComplex {
  rawInput: string;
  normalizedInput: string;
  metal: string;
  ligands: CanonicalLigandId[];
  complexCharge: number;
  hasNitrosyl: boolean;
  defaultNoAsPlus: boolean;
  explicitNoPlusInFormula: boolean;
  counterionNote?: string;
  specialStructureNote?: string;
  sphereLatex: string;
  fullLatex: string;
}

export interface ParseResult {
  ok: true;
  parsed: ParsedComplex;
}

export interface ParseError {
  ok: false;
  error: string;
  hint?: string;
}

export type ParseOutput = ParseResult | ParseError;

export interface DonorSite {
  ligand: CanonicalLigandId;
  donorClass: DonorClass;
}

export interface Prediction {
  cn: number;
  os: number;
  dElectrons: number;
  series: MetalSeries;
  geometry: GeometryType;
  geometryLabel: string;
  hybridisation: HybridisationType;
  hybridisationLatex: string;
  hybridisationNote?: string;
  spin: SpinStateType;
  spinLabel: string;
  cftConfig: string;
  cftConfigLatex: string;
  orbitalOccupancies: OrbitalOccupancy[];
  unpaired: number;
  muBM: number;
  isDiamagnetic: boolean;
  donorSummary: string[];
  steps: TraceStep[];
  trace: string[];
  activeNodeIds: FlowchartNodeId[];
  warnings: string[];
}

export interface BenchmarkEntry {
  formula: string;
  metal: string;
  ligands: string[];
  complex_charge: number;
  no_as_plus?: boolean;
  gt_geometry: GeometryType;
  gt_hybridisation: HybridisationType;
  gt_spin: SpinStateType;
  gt_unpaired: number;
  source: string;
}

