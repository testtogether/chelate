import { LIGAND_TABLE, METALS } from './data';
import type { CanonicalLigandId, ParseOutput, ParsedComplex } from './types';

interface CounterionDef {
  symbol: string;
  charge: number;
  latex: string;
}

const LEFT_CATIONS: CounterionDef[] = [
  { symbol: '(NH4)', charge: 1, latex: '(\\text{NH}_4)' },
  { symbol: 'NH4', charge: 1, latex: '\\text{NH}_4' },
  { symbol: 'Na', charge: 1, latex: '\\text{Na}' },
  { symbol: 'Li', charge: 1, latex: '\\text{Li}' },
  { symbol: 'Rb', charge: 1, latex: '\\text{Rb}' },
  { symbol: 'Cs', charge: 1, latex: '\\text{Cs}' },
  { symbol: 'Ca', charge: 2, latex: '\\text{Ca}' },
  { symbol: 'Mg', charge: 2, latex: '\\text{Mg}' },
  { symbol: 'Ba', charge: 2, latex: '\\text{Ba}' },
  { symbol: 'K', charge: 1, latex: '\\text{K}' },
  { symbol: 'H', charge: 1, latex: '\\text{H}' },
];

const RIGHT_ANIONS: CounterionDef[] = [
  { symbol: '(NO3)', charge: -1, latex: '(\\text{NO}_3)' },
  { symbol: 'NO3', charge: -1, latex: '\\text{NO}_3' },
  { symbol: '(SO4)', charge: -2, latex: '(\\text{SO}_4)' },
  { symbol: 'SO4', charge: -2, latex: '\\text{SO}_4' },
  { symbol: '(ClO4)', charge: -1, latex: '(\\text{ClO}_4)' },
  { symbol: 'ClO4', charge: -1, latex: '\\text{ClO}_4' },
  { symbol: '(C2O4)', charge: -2, latex: '(\\text{C}_2\\text{O}_4)' },
  { symbol: 'C2O4', charge: -2, latex: '\\text{C}_2\\text{O}_4' },
  { symbol: '(CO3)', charge: -2, latex: '(\\text{CO}_3)' },
  { symbol: 'CO3', charge: -2, latex: '\\text{CO}_3' },
  { symbol: '(PO4)', charge: -3, latex: '(\\text{PO}_4)' },
  { symbol: 'PO4', charge: -3, latex: '\\text{PO}_4' },
  { symbol: '(OH)', charge: -1, latex: '(\\text{OH})' },
  { symbol: 'OH', charge: -1, latex: '\\text{OH}' },
  { symbol: 'Cl', charge: -1, latex: '\\text{Cl}' },
  { symbol: 'Br', charge: -1, latex: '\\text{Br}' },
  { symbol: 'I', charge: -1, latex: '\\text{I}' },
  { symbol: 'F', charge: -1, latex: '\\text{F}' },
  { symbol: 'CN', charge: -1, latex: '\\text{CN}' },
];

const SUPER_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '-',
};

const SUB_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

// Build sorted alias lookup table (longest alias first for greedy matching)
interface AliasEntry {
  alias: string;
  id: CanonicalLigandId;
}

const ALL_ALIASES: AliasEntry[] = (() => {
  const entries: AliasEntry[] = [];
  for (const info of Object.values(LIGAND_TABLE)) {
    for (const alias of info.aliases) {
      entries.push({ alias, id: info.id });
    }
  }
  entries.sort((a, b) => b.alias.length - a.alias.length);
  return entries;
})();

const EXACT_ALIAS_MAP: Map<string, CanonicalLigandId> = (() => {
  const map = new Map<string, CanonicalLigandId>();
  for (const entry of ALL_ALIASES) {
    map.set(entry.alias, entry.id);
  }
  return map;
})();

const METAL_SYMBOLS_SORTED = Object.keys(METALS).sort((a, b) => b.length - a.length);

function normalizeFormulaInput(raw: string): string {
  let s = raw.trim();
  // Strip optional benchmark annotations like " (per Mn)"
  s = s.replace(/\s*\(per\s+[A-Za-z0-9]+\)\s*$/i, '');
  // Normalize minus-like dashes to hyphen-minus (except M-M stays hyphen)
  s = s.replace(/[\u2212\u2013\u2014]/g, '-');
  // Convert Unicode subscripts to ASCII digits
  s = s.replace(/[₀-₉]/g, (ch) => SUB_MAP[ch] ?? ch);
  // Convert contiguous Unicode superscript runs to ^...
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (run) => {
    const ascii = [...run].map((ch) => SUPER_MAP[ch] ?? ch).join('');
    return `^${ascii}`;
  });
  return s.trim();
}

function parseChargeString(chargeRaw: string): number | null {
  let c = chargeRaw.trim();
  if (!c) return 0;
  if (c.startsWith('^')) c = c.slice(1).trim();
  if (c.startsWith('(') && c.endsWith(')')) c = c.slice(1, -1).trim();
  if (!c || c === '0') return 0;
  if (c === '+') return 1;
  if (c === '-') return -1;

  // Format: 2-, 3+, etc.
  let m = /^(\d+)([+-])$/.exec(c);
  if (m) {
    const mag = Number(m[1]);
    return m[2] === '+' ? mag : -mag;
  }

  // Format: -2, +3, etc.
  m = /^([+-])(\d+)$/.exec(c);
  if (m) {
    const mag = Number(m[2]);
    return m[1] === '+' ? mag : -mag;
  }

  return null;
}

function matchMetalAtStart(str: string): string | null {
  for (const sym of METAL_SYMBOLS_SORTED) {
    if (str.startsWith(sym)) {
      return sym;
    }
  }
  return null;
}

function formatChargeLatex(charge: number): string {
  if (charge === 0) return '';
  if (charge === 1) return '+';
  if (charge === -1) return '-';
  return charge > 0 ? `${charge}+` : `${Math.abs(charge)}-`;
}

function buildSphereLatex(
  metal: string,
  ligands: CanonicalLigandId[],
  complexCharge: number,
  bracketed: boolean,
  noAsPlus: boolean
): string {
  // Preserve order of first appearance while grouping contiguous or identical ligands cleanly?
  // Grouping contiguous identical ligands keeps e.g. [CoF3(H2O)3] and [Pt(NH3)2Cl2] exact!
  const runs: Array<{ id: CanonicalLigandId; count: number }> = [];
  for (const lig of ligands) {
    const last = runs[runs.length - 1];
    if (last && last.id === lig) {
      last.count += 1;
    } else {
      runs.push({ id: lig, count: 1 });
    }
  }

  const parts = runs.map(({ id, count }) => {
    const effId: CanonicalLigandId = id === 'NO' && noAsPlus ? 'NO+' : id;
    const info = LIGAND_TABLE[effId];
    const tex = info.latex;
    const needsParens =
      count > 1
        ? !['F-', 'Cl-', 'Br-', 'I-', 'O2-'].includes(effId)
        : ['C2H4', 'NO', 'NO+', 'gly-', 'dmg-', 'acac-', 'en', 'bipy', 'phen', 'porphyrin', 'phthalocyanine', 'salen', 'EDTA4-', 'ox2-', 'CO3^2-', 'PPh3', 'PF3', 'M-M'].includes(effId);

    const base = needsParens ? `(${tex})` : tex;
    return count > 1 ? `${base}_{${count}}` : base;
  });

  const inner = `\\text{${metal}}${parts.join('')}`;
  const chgTex = formatChargeLatex(complexCharge);

  const isPlainOxo = !bracketed && ligands.every((l) => l === 'O2-');
  if (isPlainOxo) {
    return chgTex ? `${inner}^{${chgTex}}` : inner;
  }

  if (bracketed || complexCharge !== 0) {
    const core = `[${inner}]`;
    return chgTex ? `${core}^{${chgTex}}` : core;
  }
  return inner;
}

function parseLeftCounterions(left: string): {
  totalCharge: number;
  latex: string;
  text: string;
} | null {
  let pos = 0;
  let totalCharge = 0;
  let latex = '';
  const pieces: string[] = [];

  while (pos < left.length) {
    if (/\s/.test(left[pos])) {
      pos += 1;
      continue;
    }
    let matched: CounterionDef | null = null;
    for (const cat of LEFT_CATIONS) {
      if (left.startsWith(cat.symbol, pos)) {
        matched = cat;
        break;
      }
    }
    if (!matched) return null;
    pos += matched.symbol.length;
    const countMatch = /^\d+/.exec(left.slice(pos));
    const count = countMatch ? Number(countMatch[0]) : 1;
    if (countMatch) pos += countMatch[0].length;
    totalCharge += matched.charge * count;
    latex += count > 1 ? `${matched.latex}_{${count}}` : matched.latex;
    pieces.push(count > 1 ? `${matched.symbol}${count}` : matched.symbol);
  }

  return { totalCharge, latex, text: pieces.join('') };
}

function parseRightCounterions(right: string): {
  sphereCount: number;
  totalAnionCharge: number;
  latex: string;
  text: string;
} | null {
  let pos = 0;
  const sphereCountMatch = /^\d+/.exec(right);
  const sphereCount = sphereCountMatch ? Number(sphereCountMatch[0]) : 1;
  if (sphereCountMatch) pos += sphereCountMatch[0].length;

  let totalAnionCharge = 0;
  let latex = '';
  const pieces: string[] = [];

  if (pos >= right.length) return null;

  while (pos < right.length) {
    if (/\s/.test(right[pos])) {
      pos += 1;
      continue;
    }
    let matched: CounterionDef | null = null;
    for (const an of RIGHT_ANIONS) {
      if (right.startsWith(an.symbol, pos)) {
        matched = an;
        break;
      }
    }
    if (!matched) return null;
    pos += matched.symbol.length;
    const countMatch = /^\d+/.exec(right.slice(pos));
    const count = countMatch ? Number(countMatch[0]) : 1;
    if (countMatch) pos += countMatch[0].length;
    totalAnionCharge += matched.charge * count;
    latex += count > 1 ? `${matched.latex}_{${count}}` : matched.latex;
    pieces.push(count > 1 ? `${matched.symbol}${count}` : matched.symbol);
  }

  return { sphereCount, totalAnionCharge, latex, text: pieces.join('') };
}

function tokenizeLigandRegion(
  rest: string
): { ok: true; ligands: CanonicalLigandId[]; explicitNoPlus: boolean } | { ok: false; error: string; hint?: string } {
  const ligands: CanonicalLigandId[] = [];
  let explicitNoPlus = false;
  let pos = 0;

  while (pos < rest.length) {
    const ch = rest[pos];
    if (ch === ' ' || ch === '\t' || ch === '·' || ch === '.' || ch === ',') {
      pos += 1;
      continue;
    }

    if (ch === '(') {
      let depth = 1;
      let j = pos + 1;
      while (j < rest.length && depth > 0) {
        if (rest[j] === '(') depth += 1;
        else if (rest[j] === ')') depth -= 1;
        j += 1;
      }
      if (depth !== 0) {
        return {
          ok: false,
          error: "Unclosed '(' inside the coordination sphere.",
          hint: 'Check that every ligand parenthesis like (NH3) or (H2O) is closed.',
        };
      }
      const inner = rest.slice(pos + 1, j - 1).trim();
      if (!inner) {
        return {
          ok: false,
          error: "Empty parentheses '()' inside formula.",
        };
      }
      pos = j;
      const countMatch = /^\d+/.exec(rest.slice(pos));
      const count = countMatch ? Number(countMatch[0]) : 1;
      if (countMatch) pos += countMatch[0].length;

      const exactId = EXACT_ALIAS_MAP.get(inner);
      if (exactId) {
        for (let k = 0; k < count; k += 1) {
          if (exactId === 'NO+') {
            explicitNoPlus = true;
            ligands.push('NO');
          } else {
            ligands.push(exactId);
          }
        }
      } else {
        // Fallback: try tokenizing inner sequence (e.g. wrapped ligand sequence)
        const sub = tokenizeLigandRegion(inner);
        if (!sub.ok) {
          return {
            ok: false,
            error: `Unknown ligand '(${inner})'.`,
            hint: 'Supported ligands: CO, CN, NH3, en, NO2, bipy, phen, py, dmg, NO, NCS, H2O, OH, O, ox/C2O4, acac, CO3, ONO, gly, EDTA, porphyrin, Pc, salen, F, Cl, Br, I, SCN, PPh3, PF3, C2H4.',
          };
        }
        if (sub.explicitNoPlus) explicitNoPlus = true;
        for (let k = 0; k < count; k += 1) {
          ligands.push(...sub.ligands);
        }
      }
      continue;
    }

    if (ch === ')') {
      return {
        ok: false,
        error: "Unexpected closing ')' inside coordination sphere.",
      };
    }

    // Greedy longest-match against aliases
    let matched: AliasEntry | null = null;
    for (const entry of ALL_ALIASES) {
      if (rest.startsWith(entry.alias, pos)) {
        matched = entry;
        break;
      }
    }

    if (!matched) {
      return {
        ok: false,
        error: `Unrecognized ligand or symbol starting at '${rest.slice(pos)}'.`,
        hint: 'Try wrapping multi-atom ligands in parentheses, e.g. [Co(en)3]3+ or [Pt(NH3)2Cl2].',
      };
    }

    pos += matched.alias.length;
    const countMatch = /^\d+/.exec(rest.slice(pos));
    const count = countMatch ? Number(countMatch[0]) : 1;
    if (countMatch) pos += countMatch[0].length;

    for (let k = 0; k < count; k += 1) {
      if (matched.id === 'NO+') {
        explicitNoPlus = true;
        ligands.push('NO');
      } else {
        ligands.push(matched.id);
      }
    }
  }

  return { ok: true, ligands, explicitNoPlus };
}

function shouldDefaultNoAsPlus(
  metal: string,
  complexCharge: number,
  ligands: CanonicalLigandId[],
  explicitNoPlus: boolean
): boolean {
  if (explicitNoPlus) return true;
  const count = (target: CanonicalLigandId) => ligands.filter((l) => l === target).length;

  // Co(CO)3(NO)
  if (metal === 'Co' && complexCharge === 0 && ligands.length === 4 && count('CO') === 3 && count('NO') === 1) {
    return true;
  }
  // Fe(CO)2(NO)2
  if (metal === 'Fe' && complexCharge === 0 && ligands.length === 4 && count('CO') === 2 && count('NO') === 2) {
    return true;
  }
  // [Fe(H2O)5(NO)]2+ (Brown Ring)
  if (metal === 'Fe' && complexCharge === 2 && ligands.length === 6 && count('H2O') === 5 && count('NO') === 1) {
    return true;
  }
  // [Fe(CN)5(NO)]2- (Nitroprusside)
  if (metal === 'Fe' && complexCharge === -2 && ligands.length === 6 && count('CN-') === 5 && count('NO') === 1) {
    return true;
  }
  return false;
}

export function parseFormula(rawInput: string): ParseOutput {
  const normalized = normalizeFormulaInput(rawInput);
  if (!normalized) {
    return {
      ok: false,
      error: 'Enter a coordination complex formula to analyze.',
      hint: 'Examples: [Fe(CN)6]4-, MnO4-, Ni(CO)4, K4[Fe(CN)6], [CoF3(H2O)3]',
    };
  }

  // Check for unbalanced brackets
  const openBrackets = (normalized.match(/\[/g) ?? []).length;
  const closeBrackets = (normalized.match(/\]/g) ?? []).length;
  if (openBrackets !== closeBrackets || openBrackets > 1) {
    return {
      ok: false,
      error:
        openBrackets > 1
          ? 'Multiple coordination brackets [...] are not supported in one formula.'
          : "Unmatched square bracket '[' or ']'.",
      hint: 'Wrap a single coordination sphere in [...] such as [Co(NH3)6]3+.',
    };
  }

  let sphereStr = '';
  let complexCharge = 0;
  let wasBracketed = false;
  let counterionNote: string | undefined;
  let leftLatexPrefix = '';
  let rightLatexSuffix = '';

  if (openBrackets === 1) {
    wasBracketed = true;
    const match = /^(.*)\[([^\]]+)\](.*)$/.exec(normalized);
    if (!match) {
      return { ok: false, error: 'Malformed bracketed coordination formula.' };
    }
    const left = match[1].trim();
    sphereStr = match[2].trim();
    const right = match[3].trim();

    if (!sphereStr) {
      return { ok: false, error: 'Empty coordination sphere [].' };
    }

    let leftCharge = 0;
    let rightAnionCharge = 0;
    let sphereCount = 1;

    if (left) {
      const cat = parseLeftCounterions(left);
      if (!cat) {
        return {
          ok: false,
          error: `Unrecognized outer cation '${left}' before '['.`,
          hint: 'Supported cations: K, Na, Li, Rb, Cs, NH4, (NH4), Ca, Mg, Ba, H.',
        };
      }
      leftCharge = cat.totalCharge;
      leftLatexPrefix = cat.latex;
    }

    if (right) {
      const directCharge = parseChargeString(right);
      if (directCharge !== null) {
        if (left) {
          if (directCharge !== 0) {
            return {
              ok: false,
              error: `Formula specifies both outer counterion '${left}' and net charge '${right}'.`,
              hint: 'Use either counterions (K4[Fe(CN)6]) or net charge ([Fe(CN)6]4-).',
            };
          }
        } else {
          complexCharge = directCharge;
        }
      } else {
        const an = parseRightCounterions(right);
        if (!an) {
          return {
            ok: false,
            error: `Unrecognized charge or counterion '${right}' after ']'.`,
            hint: 'Use formats like 2-, 3+, Cl3, SO4, or (NO3)3.',
          };
        }
        sphereCount = an.sphereCount;
        rightAnionCharge = an.totalAnionCharge;
        rightLatexSuffix = an.latex;
      }
    }

    if (left || rightAnionCharge !== 0) {
      const totalOuter = leftCharge + rightAnionCharge;
      if (totalOuter % sphereCount !== 0) {
        return {
          ok: false,
          error: `Outer counterion charge (${totalOuter}) does not divide evenly across ${sphereCount} complex spheres.`,
        };
      }
      complexCharge = -totalOuter / sphereCount;
      const netTex = formatChargeLatex(complexCharge);
      const dispCharge = netTex || '0';
      const parts: string[] = [];
      if (left) parts.push(`${left} (+${leftCharge})`);
      if (rightAnionCharge !== 0) parts.push(`${right} (${rightAnionCharge})`);
      counterionNote = `Counterion ${parts.join(', ')} stripped → net sphere charge ${dispCharge}`;
    }
  } else {
    // Unbracketed formula
    let body = normalized;
    let leftText = '';
    let leftCharge = 0;

    // Check if unbracketed salt starts with cation (e.g., KMnO4, K2CrO4, K2Cr2O7)
    // Skip 'H' here to avoid colliding with Hf/Hg
    const catSaltMatch = /^(\(NH4\)|NH4|Na|Li|Rb|Cs|Ca|Mg|Ba|K)(\d*)(?=[A-Z])/.exec(body);
    if (catSaltMatch) {
      const afterPrefix = body.slice(catSaltMatch[0].length);
      if (matchMetalAtStart(afterPrefix)) {
        const cat = parseLeftCounterions(catSaltMatch[0]);
        if (cat) {
          leftText = cat.text;
          leftCharge = cat.totalCharge;
          leftLatexPrefix = cat.latex;
          body = afterPrefix;
        }
      }
    }

    // Parse trailing charge on unbracketed formula
    let parsedCharge = 0;
    const caretMatch = /^(.*?)\^([+-]?\d+[+-]?|[+-])$/.exec(body);
    if (caretMatch) {
      const c = parseChargeString(caretMatch[2]);
      if (c === null) {
        return { ok: false, error: `Invalid charge suffix '^${caretMatch[2]}'.` };
      }
      sphereStr = caretMatch[1].trim();
      parsedCharge = c;
    } else {
      const parenChgMatch = /^(.*?)\s*\(([+-]?\d+[+-]?|\d+[+-])\)$/.exec(body);
      if (parenChgMatch) {
        const c = parseChargeString(parenChgMatch[2]);
        if (c !== null) {
          sphereStr = parenChgMatch[1].trim();
          parsedCharge = c;
        } else {
          sphereStr = body;
        }
      } else {
        const signNumEnd = /^(.*?)([+-])(\d+)$/.exec(body);
        if (signNumEnd) {
          const mag = Number(signNumEnd[3]);
          parsedCharge = signNumEnd[2] === '+' ? mag : -mag;
          sphereStr = signNumEnd[1].trim();
        } else if (/[+-]$/.test(body)) {
          const sign = body[body.length - 1] === '+' ? 1 : -1;
          const stem = body.slice(0, -1).trim();
          // Disambiguate sloppy unbracketed charge without '^' like CrO42- or Fe(H2O)62+
          const twoDigitSplit = /^(.*(?:[A-Za-z]|\)))([2-6])([2-4])$/.exec(stem);
          if (twoDigitSplit) {
            sphereStr = `${twoDigitSplit[1]}${twoDigitSplit[2]}`;
            parsedCharge = sign * Number(twoDigitSplit[3]);
          } else {
            sphereStr = stem;
            parsedCharge = sign;
          }
        } else {
          sphereStr = body;
          parsedCharge = 0;
        }
      }
    }

    if (leftText) {
      if (parsedCharge !== 0) {
        return {
          ok: false,
          error: `Formula has both outer counterion '${leftText}' and trailing charge.`,
        };
      }
      complexCharge = -leftCharge;
      counterionNote = `Counterion ${leftText} (+${leftCharge}) stripped → net sphere charge ${formatChargeLatex(complexCharge)}`;
    } else {
      complexCharge = parsedCharge;
    }
  }

  // Handle known dinuclear / bridged oxo species cleanly
  const compactSphere = sphereStr.replace(/\s+/g, '');
  if ((compactSphere === 'Mn2(CO)10' || compactSphere === 'Tc2(CO)10' || compactSphere === 'Re2(CO)10') && complexCharge === 0) {
    const m = compactSphere.slice(0, 2);
    const ligands: CanonicalLigandId[] = ['CO', 'CO', 'CO', 'CO', 'CO', 'M-M'];
    return {
      ok: true,
      parsed: {
        rawInput,
        normalizedInput: normalized,
        metal: m,
        ligands,
        complexCharge: 0,
        hasNitrosyl: false,
        defaultNoAsPlus: false,
        explicitNoPlusInFormula: false,
        specialStructureNote: `Dinuclear ${m}₂(CO)₁₀: analyzed per ${m} center (5 CO + 1 M–M bond; overall dimer is diamagnetic).`,
        sphereLatex: `[\\text{${m}}(\\text{CO})_5(\\text{M–M})]`,
        fullLatex: `\\text{${m}}_2(\\text{CO})_{10}`,
      },
    };
  }

  if (compactSphere === 'Cr2O7' && complexCharge === -2) {
    const ligands: CanonicalLigandId[] = ['O2-', 'O2-', 'O2-', 'O2-'];
    return {
      ok: true,
      parsed: {
        rawInput,
        normalizedInput: normalized,
        metal: 'Cr',
        ligands,
        complexCharge: -2,
        hasNitrosyl: false,
        defaultNoAsPlus: false,
        explicitNoPlusInFormula: false,
        counterionNote,
        specialStructureNote:
          'Bridged dichromate Cr₂O₇²⁻: analyzed per tetrahedral Cr(VI) center (d⁰ oxo environment equivalent to CrO₄²⁻).',
        sphereLatex: '[\\text{CrO}_4]^{2-}',
        fullLatex: leftLatexPrefix ? `${leftLatexPrefix}\\text{Cr}_2\\text{O}_7` : '\\text{Cr}_2\\text{O}_7^{2-}',
      },
    };
  }

  // Standard single-center sphere parsing
  const metal = matchMetalAtStart(sphereStr);
  if (!metal) {
    const headMatch = /^[A-Z][a-z]?/.exec(sphereStr);
    const head = headMatch ? headMatch[0] : sphereStr.slice(0, 4);
    return {
      ok: false,
      error: `Unknown or unsupported central atom '${head}'.`,
      hint: 'Chelate supports 3d, 4d, and 5d transition metals (Sc–Zn, Y–Cd, La, Hf–Hg).',
    };
  }

  let rest = sphereStr.slice(metal.length);
  const metalCountMatch = /^\d+/.exec(rest);
  if (metalCountMatch) {
    const mCount = Number(metalCountMatch[0]);
    if (mCount > 1) {
      return {
        ok: false,
        error: `Multinuclear metal count '${metal}${mCount}' is only supported for Mn₂(CO)₁₀, Tc₂(CO)₁₀, Re₂(CO)₁₀, and Cr₂O₇²⁻.`,
        hint: 'Enter a mononuclear complex or one of the standard JEE dimers.',
      };
    }
    rest = rest.slice(metalCountMatch[0].length);
  }

  const tokenized = tokenizeLigandRegion(rest);
  if (!tokenized.ok) {
    return {
      ok: false,
      error: tokenized.error,
      hint: tokenized.hint,
    };
  }

  if (tokenized.ligands.length === 0) {
    return {
      ok: false,
      error: `No ligands detected after central metal ${metal}.`,
      hint: 'Add ligands such as [Fe(CN)6]4- or Ni(CO)4.',
    };
  }

  const hasNitrosyl = tokenized.ligands.includes('NO');
  const defaultNoAsPlus = shouldDefaultNoAsPlus(
    metal,
    complexCharge,
    tokenized.ligands,
    tokenized.explicitNoPlus
  );

  const sphereLatex = buildSphereLatex(
    metal,
    tokenized.ligands,
    complexCharge,
    wasBracketed,
    defaultNoAsPlus
  );

  let fullLatex = sphereLatex;
  let sphereCount = 1;
  if (leftLatexPrefix || rightLatexSuffix) {
    const innerSphere = buildSphereLatex(metal, tokenized.ligands, 0, wasBracketed, defaultNoAsPlus);
    // Re-extract sphereCount when right counterion exists
    const scMatch = /^\d+/.exec(
      normalized.includes(']') ? normalized.slice(normalized.indexOf(']') + 1).trim() : ''
    );
    if (rightLatexSuffix && scMatch) {
      sphereCount = Number(scMatch[0]);
    }
    const sphereWithCount = sphereCount > 1 ? `${innerSphere}_{${sphereCount}}` : innerSphere;
    fullLatex = `${leftLatexPrefix}${sphereWithCount}${rightLatexSuffix}`;
  }

  return {
    ok: true,
    parsed: {
      rawInput,
      normalizedInput: normalized,
      metal,
      ligands: tokenized.ligands,
      complexCharge,
      hasNitrosyl,
      defaultNoAsPlus,
      explicitNoPlusInFormula: tokenized.explicitNoPlus,
      counterionNote,
      sphereLatex,
      fullLatex,
    },
  };
}

export function formatParsedLatex(parsed: ParsedComplex, noAsPlus: boolean): string {
  if (noAsPlus === parsed.defaultNoAsPlus) {
    return parsed.sphereLatex;
  }
  const bracketed = parsed.rawInput.includes('[') || parsed.complexCharge !== 0;
  return buildSphereLatex(parsed.metal, parsed.ligands, parsed.complexCharge, bracketed, noAsPlus);
}
