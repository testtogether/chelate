import { describe, expect, it } from 'vitest';
import benchmarkJson from '../../jee_coordination_benchmark.json';
import { BENCHMARK_DATA, generateDynamicComplex, getBenchmarkDrills } from './benchmark';
import { parseFormula } from './parser';
import { predictComplex, solveFormula } from './predictor';
import type { BenchmarkEntry, CanonicalLigandId } from './types';

describe('Chelate Chemistry Engine — Parser & Flowchart Predictor', () => {
  it('passes 53/53 complexes from jee_coordination_benchmark.json through BOTH parser and predictor', () => {
    const entries = benchmarkJson as BenchmarkEntry[];

    expect(entries).toHaveLength(53);
    expect(BENCHMARK_DATA).toHaveLength(53);

    for (const entry of entries) {
      const parsedOut = parseFormula(entry.formula);
      expect(parsedOut.ok, `Parser failed for ${entry.formula}`).toBe(true);
      if (!parsedOut.ok) continue;

      const { parsed } = parsedOut;
      expect(parsed.metal, `Metal mismatch for ${entry.formula}`).toBe(entry.metal);
      expect(parsed.complexCharge, `Charge mismatch for ${entry.formula}`).toBe(entry.complex_charge);
      expect([...parsed.ligands].sort(), `Ligands mismatch for ${entry.formula}`).toEqual(
        [...entry.ligands].sort()
      );
      expect(parsed.defaultNoAsPlus, `NO+ flag mismatch for ${entry.formula}`).toBe(
        Boolean(entry.no_as_plus)
      );

      const pred = predictComplex({
        metal: parsed.metal,
        ligands: parsed.ligands as CanonicalLigandId[],
        complexCharge: parsed.complexCharge,
        noAsPlus: parsed.defaultNoAsPlus,
        formulaHint: entry.formula,
      });

      expect(pred.geometry, `Geometry mismatch for ${entry.formula}`).toBe(entry.gt_geometry);
      expect(pred.hybridisation, `Hybridisation mismatch for ${entry.formula}`).toBe(
        entry.gt_hybridisation
      );
      expect(pred.spin, `Spin mismatch for ${entry.formula}`).toBe(entry.gt_spin);
      expect(pred.unpaired, `Unpaired e- mismatch for ${entry.formula}`).toBe(entry.gt_unpaired);
    }
  });

  it('parses counterions, unbracketed formulas, chelates, macrocycles, and shorthand inputs accurately', () => {
    const cases: Array<{
      input: string;
      metal: string;
      cn: number;
      os: number;
      geometry: string;
      hybridisation: string;
      unpaired: number;
    }> = [
      { input: '[FeCl4]-', metal: 'Fe', cn: 4, os: 3, geometry: 'tetrahedral', hybridisation: 'sp3', unpaired: 5 },
      { input: '[Fe(OH)2]+', metal: 'Fe', cn: 2, os: 3, geometry: 'linear', hybridisation: 'sp', unpaired: 5 },
      { input: '[Co(en)3]3+', metal: 'Co', cn: 6, os: 3, geometry: 'octahedral', hybridisation: 'd2sp3', unpaired: 0 },
      { input: 'K4[Fe(CN)6]', metal: 'Fe', cn: 6, os: 2, geometry: 'octahedral', hybridisation: 'd2sp3', unpaired: 0 },
      { input: 'Na2[NiF6]', metal: 'Ni', cn: 6, os: 4, geometry: 'octahedral', hybridisation: 'd2sp3', unpaired: 0 },
      { input: '[Fe(H2O)5(NO)]SO4', metal: 'Fe', cn: 6, os: 1, geometry: 'octahedral', hybridisation: 'sp3d2', unpaired: 3 },
      { input: 'Na2[Fe(CN)5(NO)]', metal: 'Fe', cn: 6, os: 2, geometry: 'octahedral', hybridisation: 'd2sp3', unpaired: 0 },
      { input: '[Co(NH3)6]Cl3', metal: 'Co', cn: 6, os: 3, geometry: 'octahedral', hybridisation: 'd2sp3', unpaired: 0 },
      { input: 'K[PtCl3(C2H4)]', metal: 'Pt', cn: 4, os: 2, geometry: 'square_planar', hybridisation: 'dsp2', unpaired: 0 },
      { input: 'Mn2(CO)10', metal: 'Mn', cn: 6, os: 0, geometry: 'octahedral', hybridisation: 'd2sp3', unpaired: 1 },
      { input: '[Co(porphyrin)]', metal: 'Co', cn: 4, os: 2, geometry: 'square_planar', hybridisation: 'dsp2', unpaired: 1 },
      { input: '[Ni(Pc)]', metal: 'Ni', cn: 4, os: 2, geometry: 'square_planar', hybridisation: 'dsp2', unpaired: 0 },
      { input: '[Co(EDTA)]-', metal: 'Co', cn: 6, os: 3, geometry: 'octahedral', hybridisation: 'd2sp3', unpaired: 0 },
      { input: 'Cr2O7^2-', metal: 'Cr', cn: 4, os: 6, geometry: 'tetrahedral', hybridisation: 'd3s', unpaired: 0 },
      { input: 'VO4^3-', metal: 'V', cn: 4, os: 5, geometry: 'tetrahedral', hybridisation: 'd3s', unpaired: 0 },
      { input: 'OsO4', metal: 'Os', cn: 4, os: 8, geometry: 'tetrahedral', hybridisation: 'd3s', unpaired: 0 },
      { input: '[Co(NH3)5Cl]Cl2', metal: 'Co', cn: 6, os: 3, geometry: 'octahedral', hybridisation: 'd2sp3', unpaired: 0 },
      { input: '[Co(NH3)4(CO3)]+', metal: 'Co', cn: 6, os: 3, geometry: 'octahedral', hybridisation: 'd2sp3', unpaired: 0 },
    ];

    for (const c of cases) {
      const res = solveFormula(c.input);
      expect(res.ok, `Failed on ${c.input}: ${!res.ok ? res.error : ''}`).toBe(true);
      if (!res.ok) continue;
      expect(res.parsed.metal).toBe(c.metal);
      expect(res.prediction.cn).toBe(c.cn);
      expect(res.prediction.os).toBe(c.os);
      expect(res.prediction.geometry).toBe(c.geometry);
      expect(res.prediction.hybridisation).toBe(c.hybridisation);
      expect(res.prediction.unpaired).toBe(c.unpaired);
    }
  });

  it('supports overriding NO vs NO+ on nitrosyl complexes', () => {
    const asPlus = solveFormula('[Fe(H2O)5(NO)]2+', true);
    const asNeutral = solveFormula('[Fe(H2O)5(NO)]2+', false);
    expect(asPlus.ok && asNeutral.ok).toBe(true);
    if (asPlus.ok && asNeutral.ok) {
      expect(asPlus.prediction.os).toBe(1);
      expect(asPlus.prediction.dElectrons).toBe(7);
      expect(asPlus.prediction.unpaired).toBe(3);

      expect(asNeutral.prediction.os).toBe(2);
      expect(asNeutral.prediction.dElectrons).toBe(6);
      expect(asNeutral.prediction.unpaired).toBe(4);
    }
  });

  it('returns clear human-readable errors for malformed inputs', () => {
    expect(parseFormula('').ok).toBe(false);
    expect(parseFormula('[Fe(CN)6').ok).toBe(false);
    expect(parseFormula('[Al(H2O)6]3+').ok).toBe(false);
    expect(parseFormula('[Fe(xyz)6]2+').ok).toBe(false);
    expect(solveFormula('[Fe(CN)8]4-').ok).toBe(false);
  });

  it('builds benchmark drills and generates valid dynamic practice complexes', () => {
    const drills = getBenchmarkDrills();
    expect(drills).toHaveLength(53);

    for (let i = 0; i < 30; i += 1) {
      const gen = generateDynamicComplex();
      expect(gen.prediction.cn).toBeGreaterThanOrEqual(2);
      expect(gen.prediction.cn).toBeLessThanOrEqual(6);
      expect(gen.prediction.dElectrons).toBeGreaterThanOrEqual(0);
      expect(gen.prediction.dElectrons).toBeLessThanOrEqual(10);
    }
  });
});
