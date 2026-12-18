#!/usr/bin/env python3
"""
JEE Coordination Complex Predictor & Stress-Tester (v3 — Finalised Flowchart).

Implements the finalised two-page JEE flowchart (with all 4 patches integrated):
  - Geometry (CN = 2, 3, 4, 5, 6)
  - Hybridisation (including d^0 tetrahedral oxo-species -> d3s)
  - Spin State (CN = 6 Group A/B with Co3+ scoped, NCS- excluded, [CoF3(H2O)3] tie exception)
  - CFT Electronic Configuration & Spin-Only Magnetic Moment (mu = sqrt(u*(u+2)) BM)

Usage examples:
  1. Benchmark against JEE JSON/CSV dataset:
     python3 stress_test_coordination-v3.py --data jee_coordination_benchmark.json

  2. Stream one or more tmQM .xyz/.xyz.gz crystal datasets (aggregated automatically):
     python3 stress_test_coordination-v3.py --tmqm-xyz tmQM_X1.xyz.gz tmQM_X2.xyz.gz tmQM_X3.xyz.gz

  3. Quick single-complex lookup with full step-by-step flowchart trace:
     python3 stress_test_coordination-v3.py --metal Co --ligands "F-;F-;F-;H2O;H2O;H2O" --charge 0
     python3 stress_test_coordination-v3.py --metal Fe --ligands "H2O;H2O;H2O;H2O;H2O;NO" --charge 2 --no-plus
"""

from __future__ import annotations

import argparse
import csv
import gzip
import json
import math
import re
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


# ---------------------------------------------------------------------------
# Periodic table metadata for d-block metals: symbol -> (group_number, series)
# ---------------------------------------------------------------------------
METALS: Dict[str, Tuple[int, int]] = {
    # 3d
    "Sc": (3, 3), "Ti": (4, 3), "V": (5, 3), "Cr": (6, 3), "Mn": (7, 3),
    "Fe": (8, 3), "Co": (9, 3), "Ni": (10, 3), "Cu": (11, 3), "Zn": (12, 3),
    # 4d
    "Y": (3, 4), "Zr": (4, 4), "Nb": (5, 4), "Mo": (6, 4), "Tc": (7, 4),
    "Ru": (8, 4), "Rh": (9, 4), "Pd": (10, 4), "Ag": (11, 4), "Cd": (12, 4),
    # 5d
    "La": (3, 5), "Hf": (4, 5), "Ta": (5, 5), "W": (6, 5), "Re": (7, 5),
    "Os": (8, 5), "Ir": (9, 5), "Pt": (10, 5), "Au": (11, 5), "Hg": (12, 5),
}

# Ligand table: canonical name -> (charge, denticity, donor_class)
LIGANDS: Dict[str, Tuple[int, int, str]] = {
    # C-donors
    "CO": (0, 1, "C"),
    "CN-": (-1, 1, "C"),
    # N-donors (strong)
    "NH3": (0, 1, "N"),
    "en": (0, 2, "N"),
    "NO2-": (-1, 1, "N"),
    "bipy": (0, 2, "N"),
    "phen": (0, 2, "N"),
    "py": (0, 1, "N"),
    "dmg-": (-1, 2, "N"),
    "NO": (0, 1, "N"),
    "NO+": (1, 1, "N"),
    # N-donor (weak-field exception in CN = 6 Group A (iii))
    "NCS-": (-1, 1, "N_weak"),
    # O-donors
    "H2O": (0, 1, "O"),
    "OH-": (-1, 1, "O"),
    "O2-": (-2, 1, "O"),
    "ox2-": (-2, 2, "O"),
    "acac-": (-1, 2, "O"),
    "CO3^2-": (-2, 2, "O"),
    "ONO-": (-1, 1, "O"),
    # Mixed O/N chelates
    "gly-": (-1, 2, "mixed_ON"),
    "EDTA4-": (-4, 6, "mixed_ON"),
    # Macrocycles / planar tetradentates (CN = 4 Group A (iv))
    "porphyrin": (-2, 4, "macrocycle"),
    "phthalocyanine": (-2, 4, "macrocycle"),
    "salen": (-2, 4, "macrocycle"),
    # Halides
    "F-": (-1, 1, "halide"),
    "Cl-": (-1, 1, "halide"),
    "Br-": (-1, 1, "halide"),
    "I-": (-1, 1, "halide"),
    # S / P / pi / M-M
    "SCN-": (-1, 1, "S"),
    "PPh3": (0, 1, "P"),
    "PF3": (0, 1, "P"),
    "C2H4": (0, 1, "pi"),
    "M-M": (0, 1, "M-M"),
}

# Covalent radii (Angstroms) for tmQM 3D coordinate parsing
COV_RADII: Dict[str, float] = {
    "H": 0.31, "B": 0.84, "C": 0.76, "N": 0.71, "O": 0.66, "F": 0.57,
    "Si": 1.11, "P": 1.07, "S": 1.05, "Cl": 1.02, "As": 1.19, "Se": 1.20,
    "Br": 1.20, "I": 1.39,
    "Sc": 1.70, "Ti": 1.60, "V": 1.53, "Cr": 1.39, "Mn": 1.39, "Fe": 1.32,
    "Co": 1.26, "Ni": 1.24, "Cu": 1.32, "Zn": 1.22,
    "Y": 1.90, "Zr": 1.75, "Nb": 1.64, "Mo": 1.54, "Tc": 1.47, "Ru": 1.46,
    "Rh": 1.42, "Pd": 1.39, "Ag": 1.45, "Cd": 1.44,
    "La": 2.07, "Hf": 1.75, "Ta": 1.70, "W": 1.62, "Re": 1.51, "Os": 1.44,
    "Ir": 1.41, "Pt": 1.36, "Au": 1.36, "Hg": 1.32,
}


@dataclass
class ComplexSpec:
    formula: str
    metal: str
    ligands: List[str]
    complex_charge: int
    no_as_plus: bool = False
    gt_geometry: Optional[str] = None
    gt_hybridisation: Optional[str] = None
    gt_spin: Optional[str] = None
    gt_unpaired: Optional[int] = None
    source: str = ""
    notes: str = ""


@dataclass
class Prediction:
    cn: int
    os: int
    d_electrons: int
    geometry: str
    hybridisation: str
    spin: str
    cft_config: str
    unpaired: int
    mu_bm: float
    trace: List[str] = field(default_factory=list)


# ---------------------------------------------------------------------------
# Helpers: donor expansion, CN/OS/d^n, ligand voting, CFT electron filling
# ---------------------------------------------------------------------------
def expand_donor_sites(ligands: List[str], no_as_plus: bool) -> List[Tuple[str, str]]:
    sites: List[Tuple[str, str]] = []
    for lig in ligands:
        lig_eff = "NO+" if (lig == "NO" and no_as_plus) else lig
        if lig_eff not in LIGANDS:
            raise ValueError(f"Unknown ligand: '{lig_eff}'. Known ligands: {sorted(LIGANDS)}")
        _, dent, dclass = LIGANDS[lig_eff]
        if lig_eff == "EDTA4-":
            sites.extend([("EDTA4-", "O")] * 4 + [("EDTA4-", "N")] * 2)
        elif lig_eff == "gly-":
            sites.extend([("gly-", "N"), ("gly-", "O")])
        else:
            sites.extend([(lig_eff, dclass)] * dent)
    return sites


def compute_cn_os_dn(spec: ComplexSpec) -> Tuple[int, int, int]:
    if spec.metal not in METALS:
        raise ValueError(f"Unknown d-block metal: '{spec.metal}'")
    group_no, _ = METALS[spec.metal]
    lig_charge = 0
    cn = 0
    for lig in spec.ligands:
        lig_eff = "NO+" if (lig == "NO" and spec.no_as_plus) else lig
        chg, dent, _ = LIGANDS[lig_eff]
        lig_charge += chg
        cn += dent
    ox_state = spec.complex_charge - lig_charge
    d_n = group_no - ox_state
    return cn, ox_state, d_n


def fill_cft(geometry: str, d_n: int, spin: str) -> Tuple[str, int]:
    d_n = max(0, min(10, d_n))
    if geometry == "octahedral":
        if d_n <= 3:
            return f"t2g^{d_n} eg^0", d_n
        if d_n >= 8:
            return f"t2g^6 eg^{d_n - 6}", 10 - d_n
        if spin == "low_spin":
            if d_n <= 6:
                u = 6 - d_n if d_n > 3 else d_n
                return f"t2g^{d_n} eg^0", u
            return "t2g^6 eg^1", 1
        if d_n == 4:
            return "t2g^3 eg^1", 4
        if d_n == 5:
            return "t2g^3 eg^2", 5
        if d_n == 6:
            return "t2g^4 eg^2", 4
        return "t2g^5 eg^2", 3

    if geometry == "tetrahedral":
        if d_n <= 2:
            return f"e^{d_n} t2^0", d_n
        if d_n <= 5:
            return f"e^2 t2^{d_n - 2}", d_n
        if d_n <= 7:
            return f"e^{d_n - 3} t2^3", 10 - d_n
        return f"e^4 t2^{d_n - 4}", 10 - d_n

    if geometry == "square_planar":
        if d_n == 8:
            return "(dxz,dyz)^4 dz2^2 dxy^2 dx2-y2^0", 0
        if d_n == 7:
            return "(dxz,dyz)^4 dz2^2 dxy^1 dx2-y2^0", 1
        if d_n == 9:
            return "(dxz,dyz)^4 dz2^2 dxy^2 dx2-y2^1", 1
        if d_n == 6:
            return "(dxz,dyz)^4 dz2^2 dxy^0 dx2-y2^0", 0
        u = d_n if d_n <= 2 else (4 - d_n if d_n <= 4 else 1)
        return f"sq_planar(d^{d_n})", u

    if geometry in ("linear", "trigonal_planar"):
        u = d_n if d_n <= 5 else 10 - d_n
        return f"d^{d_n}", u

    if geometry in ("tbp", "sq_pyr", "both_tbp_sq_pyr"):
        if spin == "low_spin":
            u = d_n % 2 if d_n <= 8 else 10 - d_n
            return f"cn5_ls(d^{d_n})", u
        u = d_n if d_n <= 5 else 10 - d_n
        return f"cn5_hs(d^{d_n})", u

    return f"d^{d_n}", 0


def majority_sfl_vote(
    sites: List[Tuple[str, str]],
    predicate,
    tie_to_sfl: bool = True,
) -> bool:
    sfl_count = sum(1 for s in sites if predicate(s))
    wfl_count = len(sites) - sfl_count
    if sfl_count > wfl_count:
        return True
    if wfl_count > sfl_count:
        return False
    return tie_to_sfl


def _make_pred(
    cn: int, ox: int, d_n: int, geom: str, hyb: str, spin: str, trace: List[str]
) -> Prediction:
    cfg, u = fill_cft(geom, d_n, spin)
    mu = round(math.sqrt(u * (u + 2)), 2)
    return Prediction(cn, ox, d_n, geom, hyb, spin, cfg, u, mu, trace)


# ---------------------------------------------------------------------------
# Finalised Flowchart Engine (100% aligned with your updated two sheets)
# ---------------------------------------------------------------------------
def predict_complex(spec: ComplexSpec) -> Prediction:
    trace: List[str] = []
    _, series = METALS[spec.metal]
    cn, ox, d_n = compute_cn_os_dn(spec)
    sites = expand_donor_sites(spec.ligands, spec.no_as_plus)
    trace.append(f"Step 1: CN={cn}, {spec.metal}({ox:+d}), {series}d^{d_n}")

    # ---- CN = 2 ----
    if cn == 2:
        trace.append("CN=2 -> linear, sp")
        return _make_pred(cn, ox, d_n, "linear", "sp", "na", trace)

    # ---- CN = 3 ----
    if cn == 3:
        trace.append("CN=3 -> trigonal_planar, sp2")
        return _make_pred(cn, ox, d_n, "trigonal_planar", "sp2", "na", trace)

    # ---- CN = 5 ----
    if cn == 5:
        norm_f = spec.formula.replace(" ", "")
        if norm_f in ("[Ni(CN)5]3-", "Ni(CN)5^3-"):
            geom = "both_tbp_sq_pyr"
        elif norm_f in ("VO(acac)2", "[VO(acac)2]", "[Cu(NH3)5]2+", "[Co(CN)5]3-"):
            geom = "sq_pyr"
        else:
            geom = "tbp"

        if d_n <= 4:
            hyb, spin = "dsp3", "low_spin"
            trace.append(f"CN=5, d^{d_n} (0-4) -> {geom}, dsp3")
        elif d_n >= 9:
            hyb, spin = "sp3d", "high_spin"
            trace.append(f"CN=5, d^{d_n} (9-10) -> {geom}, sp3d")
        else:
            is_sfl = majority_sfl_vote(
                sites, lambda s: s[0] in {"CO", "CN-", "NO+", "NO2-", "PPh3", "PF3"}
            )
            hyb, spin = ("dsp3", "low_spin") if is_sfl else ("sp3d", "high_spin")
            trace.append(f"CN=5, d^{d_n} ({'SFL' if is_sfl else 'WFL'}) -> {geom}, {hyb}")
        return _make_pred(cn, ox, d_n, geom, hyb, spin, trace)

    # ---- CN = 4 ----
    if cn == 4:
        in_group_a = False
        # (i) 4d^8 / 5d^8 metal
        if series in (4, 5) and d_n == 8:
            in_group_a = True
            trace.append("CN=4 Group A (i): 4d^8/5d^8 metal")
        # (iv) Macrocycles / planar tetradentates
        elif any(dclass == "macrocycle" for _, dclass in sites):
            in_group_a = True
            trace.append("CN=4 Group A (iv): porphyrin/phthalocyanine/salen")
        # (ii) 3d^8 with SFL
        elif series == 3 and d_n == 8:
            sfl_3d8 = {"NH3", "en", "NO2-", "CN-", "CO", "dmg-", "gly-"}
            if majority_sfl_vote(sites, lambda s: s[0] in sfl_3d8, tie_to_sfl=True):
                in_group_a = True
                trace.append("CN=4 Group A (ii): 3d^8 with SFL")
        # (iii) 3d^9 with all ligands except halides
        elif series == 3 and d_n == 9:
            if majority_sfl_vote(sites, lambda s: s[1] != "halide", tie_to_sfl=False):
                in_group_a = True
                trace.append("CN=4 Group A (iii): 3d^9 non-halide")
        # (v) 3d^7 with CN- or dmg-
        elif series == 3 and d_n == 7:
            if majority_sfl_vote(sites, lambda s: s[0] in {"CN-", "dmg-"}, tie_to_sfl=False):
                in_group_a = True
                trace.append("CN=4 Group A (v): 3d^7 with CN- or dmg-")

        if in_group_a:
            return _make_pred(cn, ox, d_n, "square_planar", "dsp2", "low_spin", trace)

        # Group B -> Tetrahedral (d^0 oxo-species -> d3s; all else -> sp3)
        if d_n == 0 and all(l == "O2-" for l in spec.ligands):
            trace.append("CN=4 Group B (d^0 oxo footnote) -> tetrahedral, d3s")
            return _make_pred(cn, ox, d_n, "tetrahedral", "d3s", "high_spin", trace)

        trace.append("CN=4 Group B -> tetrahedral, sp3")
        return _make_pred(cn, ox, d_n, "tetrahedral", "sp3", "high_spin", trace)

    # ---- CN = 6 ----
    if cn == 6:
        if d_n <= 3:
            trace.append("CN=6 d^0-3 -> octahedral, d2sp3")
            return _make_pred(cn, ox, d_n, "octahedral", "d2sp3", "na", trace)
        if d_n >= 8:
            trace.append("CN=6 d^8-10 -> octahedral, sp3d2")
            return _make_pred(cn, ox, d_n, "octahedral", "sp3d2", "na", trace)

        # d^4-7 -> CN = 6 Group A (Low Spin, d2sp3) vs Group B (High Spin, sp3d2)
        in_group_a = False
        if series in (4, 5):
            in_group_a = True
            trace.append("CN=6 Group A (i): 4d/5d metal")
        elif series == 3 and (ox <= 0 or ox >= 4):
            in_group_a = True
            trace.append("CN=6 Group A (ii): 3d with OS <= 0 or >= +4")
        elif spec.metal == "Co" and ox == 3 and d_n == 6:
            # Rule (v): Co3+ (3d6): all except halide donors; NOTE (iv) tie exception for [CoF3(H2O)3]
            if sorted(spec.ligands) == sorted(["F-", "F-", "F-", "H2O", "H2O", "H2O"]):
                in_group_a = False
                trace.append("NOTE (iv) exception: [CoF3(H2O)3] -> High Spin (sp3d2)")
            elif majority_sfl_vote(sites, lambda s: s[1] != "halide", tie_to_sfl=True):
                in_group_a = True
                trace.append("CN=6 Group A (v): Co3+ (3d6) non-halide")
        elif ox == 3:
            # Rule (iii): 3d, OS = +3: all C and N donors (except NCS-)
            if majority_sfl_vote(sites, lambda s: s[1] in ("C", "N"), tie_to_sfl=True):
                in_group_a = True
                trace.append("CN=6 Group A (iii): 3d OS=+3 C/N donors (excl. NCS-)")
        elif ox == 2:
            # Rule (iv): 3d, OS = +2: CO, CN-, NO2-, bipy, phen (+ NO+ in nitroprusside)
            if majority_sfl_vote(
                sites,
                lambda s: s[0] in {"CO", "CN-", "NO2-", "bipy", "phen", "NO+"},
                tie_to_sfl=True,
            ):
                in_group_a = True
                trace.append("CN=6 Group A (iv): 3d OS=+2 strong C/N")

        if in_group_a:
            return _make_pred(cn, ox, d_n, "octahedral", "d2sp3", "low_spin", trace)

        trace.append("CN=6 Group B -> octahedral, sp3d2 (High Spin)")
        return _make_pred(cn, ox, d_n, "octahedral", "sp3d2", "high_spin", trace)

    raise ValueError(f"Unsupported CN={cn} for {spec.formula}")


# ---------------------------------------------------------------------------
# 3D crystallographic shape indices (for tmQM / CSD / COD XYZ files)
# ---------------------------------------------------------------------------
def _dist(a: Tuple[float, float, float], b: Tuple[float, float, float]) -> float:
    return math.sqrt((a[0] - b[0])**2 + (a[1] - b[1])**2 + (a[2] - b[2])**2)


def _angle_deg(v1: Tuple[float, float, float], v2: Tuple[float, float, float]) -> float:
    dot = v1[0]*v2[0] + v1[1]*v2[1] + v1[2]*v2[2]
    n1 = math.sqrt(v1[0]**2 + v1[1]**2 + v1[2]**2)
    n2 = math.sqrt(v2[0]**2 + v2[1]**2 + v2[2]**2)
    if n1 == 0 or n2 == 0:
        return 0.0
    return math.degrees(math.acos(max(-1.0, min(1.0, dot / (n1 * n2)))))


def classify_3d_geometry(
    metal_pos: Tuple[float, float, float],
    donor_positions: List[Tuple[float, float, float]],
) -> Tuple[str, Optional[float]]:
    cn = len(donor_positions)
    if cn == 2:
        return "linear", None
    if cn == 3:
        return "trigonal_planar", None
    if cn == 6:
        return "octahedral", None

    vecs = [
        (p[0] - metal_pos[0], p[1] - metal_pos[1], p[2] - metal_pos[2])
        for p in donor_positions
    ]
    angles = []
    for i in range(cn):
        for j in range(i + 1, cn):
            angles.append(_angle_deg(vecs[i], vecs[j]))
    angles.sort(reverse=True)

    if cn == 4:
        alpha, beta = angles[0], angles[1]
        tau4 = (360.0 - (alpha + beta)) / 141.0
        if tau4 < 0.35:
            return "square_planar", tau4
        if tau4 > 0.65:
            return "tetrahedral", tau4
        return "intermediate_cn4", tau4

    if cn == 5:
        beta, alpha = angles[0], angles[1]
        tau5 = (beta - alpha) / 60.0
        if tau5 < 0.40:
            return "sq_pyr", tau5
        if tau5 > 0.60:
            return "tbp", tau5
        return "intermediate_cn5", tau5

    return f"other_cn{cn}", None


def collapse_pi_donors(
    donors: List[Tuple[str, Tuple[float, float, float]]]
) -> Tuple[List[Tuple[str, Tuple[float, float, float]]], bool]:
    n = len(donors)
    visited = [False] * n
    collapsed: List[Tuple[str, Tuple[float, float, float]]] = []
    had_pi = False

    for i in range(n):
        if visited[i]:
            continue
        comp = [i]
        visited[i] = True
        queue = [i]
        while queue:
            u = queue.pop()
            su, pu = donors[u]
            ru = COV_RADII.get(su, 0.76)
            for v in range(n):
                if visited[v]:
                    continue
                sv, pv = donors[v]
                rv = COV_RADII.get(sv, 0.76)
                if _dist(pu, pv) <= ru + rv + 0.20:
                    visited[v] = True
                    comp.append(v)
                    queue.append(v)
        if len(comp) == 1:
            collapsed.append(donors[comp[0]])
        else:
            had_pi = True
            cx = sum(donors[k][1][0] for k in comp) / len(comp)
            cy = sum(donors[k][1][1] for k in comp) / len(comp)
            cz = sum(donors[k][1][2] for k in comp) / len(comp)
            label = f"eta{len(comp)}-" + "".join(sorted(set(donors[k][0] for k in comp)))
            collapsed.append((label, (cx, cy, cz)))
    return collapsed, had_pi


def parse_tmqm_comment(comment: str) -> Dict[str, str]:
    meta: Dict[str, str] = {}
    for m in re.finditer(r"(\w+)\s*=\s*([^|\s]+)", comment):
        meta[m.group(1)] = m.group(2)
    return meta


def run_tmqm_xyz_stress_test(
    xyz_paths: List[Path],
    limit: Optional[int] = None,
    include_pi: bool = False,
) -> None:
    """
    Stream one or more tmQM .xyz/.xyz.gz files and aggregate experimental tau_4 / tau_5
    statistics across all provided files.
    """
    counts: Counter = Counter()
    cn4_by_metal: Dict[str, Counter] = defaultdict(Counter)
    cn4_by_metal_donors: Dict[Tuple[str, str], Counter] = defaultdict(Counter)
    sample_examples: Dict[Tuple[str, str], List[str]] = defaultdict(list)

    for xyz_path in xyz_paths:
        opener = gzip.open if xyz_path.suffix == ".gz" else open
        with opener(xyz_path, "rt", encoding="utf-8", errors="replace") as fh:
            while limit is None or counts["total"] < limit:
                header = ""
                while True:
                    line = fh.readline()
                    if not line:
                        header = ""
                        break
                    if line.strip():
                        header = line.strip()
                        break
                if not header:
                    break

                try:
                    n_atoms = int(header)
                except ValueError:
                    counts["parse_skipped"] += 1
                    continue

                comment = fh.readline().strip()
                meta = parse_tmqm_comment(comment)
                csd_code = meta.get("CSD_code", f"mol_{counts['total']}")

                atoms: List[Tuple[str, float, float, float]] = []
                for _ in range(n_atoms):
                    aline = fh.readline()
                    if not aline:
                        break
                    parts = aline.split()
                    if len(parts) >= 4:
                        atoms.append((parts[0], float(parts[1]), float(parts[2]), float(parts[3])))
                if len(atoms) != n_atoms:
                    break

                counts["total"] += 1
                metals = [a for a in atoms if a[0] in METALS]
                if len(metals) != 1:
                    counts["multinuclear_or_no_metal"] += 1
                    continue

                m_sym, mx, my, mz = metals[0]
                m_pos = (mx, my, mz)
                rm = COV_RADII.get(m_sym, 1.45)

                raw_donors: List[Tuple[str, Tuple[float, float, float]]] = []
                for sym, x, y, z in atoms:
                    if sym == m_sym and x == mx and y == my and z == mz:
                        continue
                    if sym == "H":
                        if _dist(m_pos, (x, y, z)) <= rm + 0.31 + 0.25:
                            raw_donors.append((sym, (x, y, z)))
                        continue
                    if _dist(m_pos, (x, y, z)) <= rm + COV_RADII.get(sym, 0.80) + 0.35:
                        raw_donors.append((sym, (x, y, z)))

                donors, had_pi = collapse_pi_donors(raw_donors)
                if had_pi and not include_pi:
                    counts["skipped_haptic_pi"] += 1
                    continue

                geom, metric = classify_3d_geometry(m_pos, [p for _, p in donors])
                counts[f"geom_{geom}"] += 1

                if len(donors) == 4:
                    cn4_by_metal[m_sym][geom] += 1
                    donor_sig = ",".join(sorted(s for s, _ in donors))
                    cn4_by_metal_donors[(m_sym, donor_sig)][geom] += 1
                    if len(sample_examples[(m_sym, geom)]) < 4:
                        sample_examples[(m_sym, geom)].append(
                            f"{csd_code}({donor_sig}, tau4={metric:.2f})"
                        )

    names = ", ".join(p.name for p in xyz_paths)
    print(f"\n=== tmQM 3D Geometry Stress Test ({names} | parsed={counts['total']:,}) ===")
    if not include_pi:
        print(f"  (Filtered out {counts['skipped_haptic_pi']:,} haptic pi-organometallics; pass --include-pi to include)")
    for label in [
        "geom_linear", "geom_trigonal_planar", "geom_square_planar", "geom_tetrahedral",
        "geom_intermediate_cn4", "geom_tbp", "geom_sq_pyr", "geom_intermediate_cn5", "geom_octahedral",
    ]:
        if counts[label]:
            print(f"  {label.replace('geom_', ''):18s}: {counts[label]:,}")

    if cn4_by_metal:
        print("\n=== CN = 4 Breakdown by Metal (Aggregated tau_4) ===")
        print(f"  {'Metal':<6} {'Ser.':<5} {'Sq.Pl.':>7} {'Tetra.':>7} {'Mid':>5} {'SP %':>7}  Sample CSD Codes")
        print("  " + "-" * 88)
        ordered = sorted(cn4_by_metal.items(), key=lambda kv: sum(kv[1].values()), reverse=True)
        for m_sym, c in ordered:
            _, ser = METALS[m_sym]
            sp, tet, mid = c["square_planar"], c["tetrahedral"], c["intermediate_cn4"]
            sp_pct = 100.0 * sp / (sp + tet) if (sp + tet) else 0.0
            ex_list = (
                sample_examples[(m_sym, "tetrahedral")]
                if (ser in (4, 5) and tet > 0 and sp > 0)
                else (sample_examples[(m_sym, "square_planar")] if sp >= tet else sample_examples[(m_sym, "tetrahedral")])
            )
            tag = " [tet]" if (ser in (4, 5) and tet > 0 and sp > 0) else ""
            print(f"  {m_sym:<6} {ser}d    {sp:>7d} {tet:>7d} {mid:>5d} {sp_pct:>6.1f}%  {'; '.join(ex_list[:2])}{tag}")

        for focus_metal in ("Ni", "Cu", "Pd", "Pt", "Zn"):
            rows = [(sig, cnt) for (m, sig), cnt in cn4_by_metal_donors.items() if m == focus_metal]
            if not rows:
                continue
            rows.sort(key=lambda x: sum(x[1].values()), reverse=True)
            print(f"\n  Top CN=4 donor environments for {focus_metal}:")
            for sig, cnt in rows[:6]:
                print(
                    f"    {focus_metal}({sig:<14s}) -> sq_planar={cnt['square_planar']:4d}, "
                    f"tetrahedral={cnt['tetrahedral']:4d}, intermed={cnt['intermediate_cn4']:3d}"
                )


# ---------------------------------------------------------------------------
# Curated JSON / CSV benchmark runner
# ---------------------------------------------------------------------------
def load_dataset(path: Path) -> List[ComplexSpec]:
    if path.suffix.lower() == ".json":
        raw = json.loads(path.read_text(encoding="utf-8"))
        return [ComplexSpec(**row) for row in raw]
    if path.suffix.lower() == ".csv":
        specs = []
        with path.open("r", encoding="utf-8") as fh:
            for row in csv.DictReader(fh):
                specs.append(
                    ComplexSpec(
                        formula=row["formula"],
                        metal=row["metal"],
                        ligands=[x.strip() for x in row["ligands"].split(";") if x.strip()],
                        complex_charge=int(row["complex_charge"]),
                        no_as_plus=row.get("no_as_plus", "").lower() in ("1", "true", "yes"),
                        gt_geometry=row.get("gt_geometry") or None,
                        gt_hybridisation=row.get("gt_hybridisation") or None,
                        gt_spin=row.get("gt_spin") or None,
                        gt_unpaired=int(row["gt_unpaired"]) if row.get("gt_unpaired") else None,
                        source=row.get("source", ""),
                        notes=row.get("notes", ""),
                    )
                )
        return specs
    raise ValueError("Unsupported file format (use .json or .csv)")


def evaluate(specs: List[ComplexSpec], verbose: bool = False) -> Dict[str, Any]:
    totals = {"geom": [0, 0], "hyb": [0, 0], "spin": [0, 0], "unpaired": [0, 0], "all": [0, 0]}
    failures = []

    for s in specs:
        pred = predict_complex(s)
        row_ok = True
        diffs = []

        if s.gt_geometry is not None:
            totals["geom"][1] += 1
            if pred.geometry == s.gt_geometry:
                totals["geom"][0] += 1
            else:
                row_ok = False
                diffs.append(f"geom: {pred.geometry} != {s.gt_geometry}")

        if s.gt_hybridisation is not None:
            totals["hyb"][1] += 1
            if pred.hybridisation == s.gt_hybridisation:
                totals["hyb"][0] += 1
            else:
                row_ok = False
                diffs.append(f"hyb: {pred.hybridisation} != {s.gt_hybridisation}")

        if s.gt_spin is not None:
            totals["spin"][1] += 1
            if pred.spin == s.gt_spin:
                totals["spin"][0] += 1
            else:
                row_ok = False
                diffs.append(f"spin: {pred.spin} != {s.gt_spin}")

        if s.gt_unpaired is not None:
            totals["unpaired"][1] += 1
            if pred.unpaired == s.gt_unpaired:
                totals["unpaired"][0] += 1
            else:
                row_ok = False
                diffs.append(f"u: {pred.unpaired} != {s.gt_unpaired}")

        totals["all"][1] += 1
        if row_ok:
            totals["all"][0] += 1
        else:
            failures.append((s.formula, diffs, pred.trace[-1] if pred.trace else "", s.source))

        if verbose:
            status = "PASS" if row_ok else "FAIL"
            print(
                f"  [{status}] {s.formula:<22s} | CN={pred.cn} {s.metal}({pred.os:+d}) d^{pred.d_electrons:<2d} | "
                f"{pred.geometry:<15s} | {pred.hybridisation:<6s} | {pred.cft_config:<26s} | u={pred.unpaired} ({pred.mu_bm:.2f} BM)"
            )

    return {"totals": totals, "failures": failures}


def print_report(res: Dict[str, Any]) -> None:
    print("\n================ FINALISED FLOWCHART BENCHMARK ================")
    for key, (ok, tot) in res["totals"].items():
        pct = 100.0 * ok / tot if tot else 0.0
        print(f"  {key:10s}: {ok:2d}/{tot:2d} ({pct:5.1f}%)")
    if res["failures"]:
        print("  Failures:")
        for formula, diffs, why, src in res["failures"]:
            print(f"    - {formula:24s} | {', '.join(diffs)} | rule='{why}' [{src}]")
    else:
        print("  0 failures! 100.0% pass rate.")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Finalised JEE Coordination Complex Flowchart Predictor & Stress-Tester (v3)."
    )
    parser.add_argument("--data", type=Path, help="Path to JSON/CSV benchmark dataset")
    parser.add_argument("--verbose", action="store_true", help="Print per-complex predictions for --data")
    parser.add_argument(
        "--tmqm-xyz", type=Path, nargs="+",
        help="One or more tmQM .xyz/.xyz.gz files (aggregated automatically)"
    )
    parser.add_argument("--limit", type=int, default=None, help="Optional cap on total tmQM molecules parsed")
    parser.add_argument("--include-pi", action="store_true", help="Include haptic pi-organometallics in tmQM mode")
    # Single-complex CLI query flags
    parser.add_argument("--metal", type=str, help="Metal symbol for single-complex lookup (e.g., Co, Fe, Ni)")
    parser.add_argument("--ligands", type=str, help="Semicolon-separated ligands (e.g., 'CN-;CN-;CN-;CN-')")
    parser.add_argument("--charge", type=int, default=0, help="Net charge of the coordination sphere")
    parser.add_argument("--no-plus", action="store_true", help="Treat NO ligand as NO+ (NOTE ii)")
    args = parser.parse_args()

    ran = False

    if args.metal and args.ligands:
        ran = True
        lig_list = [x.strip() for x in args.ligands.split(";") if x.strip()]
        spec = ComplexSpec(
            formula=f"[{args.metal}({','.join(lig_list)})]{args.charge:+d}",
            metal=args.metal,
            ligands=lig_list,
            complex_charge=args.charge,
            no_as_plus=args.no_plus,
        )
        pred = predict_complex(spec)
        print(f"\n=== Single-Complex Prediction: {spec.formula} ===")
        print(f"  CN / OS / d^n  : CN = {pred.cn}, {spec.metal}({pred.os:+d}), d^{pred.d_electrons}")
        print(f"  Geometry       : {pred.geometry}")
        print(f"  Hybridisation  : {pred.hybridisation}")
        print(f"  Spin State     : {pred.spin}")
        print(f"  CFT Config     : {pred.cft_config}")
        print(f"  Unpaired e-    : {pred.unpaired}  (mu = {pred.mu_bm:.2f} BM)")
        print("  Flowchart Trace:")
        for step in pred.trace:
            print(f"    -> {step}")

    if args.data:
        ran = True
        specs = load_dataset(args.data)
        print_report(evaluate(specs, verbose=args.verbose))

    if args.tmqm_xyz:
        ran = True
        run_tmqm_xyz_stress_test(args.tmqm_xyz, limit=args.limit, include_pi=args.include_pi)

    if not ran:
        parser.print_help()


if __name__ == "__main__":
    main()
