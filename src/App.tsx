import { useCallback, useEffect, useState } from 'react';
import { Menu, Moon, Sun } from 'lucide-react';
import { Sidebar, type WorkspacePage } from './components/Sidebar';
import { solveFormula } from './engine/predictor';
import type { FlowchartNodeId } from './engine/types';
import { GuidePage } from './pages/GuidePage';
import { PracticePage } from './pages/PracticePage';
import { SolverPage } from './pages/SolverPage';

const THEME_STORAGE_KEY = 'chelate_theme_v1';

function pageFromPathname(pathname: string): WorkspacePage {
  if (pathname === '/game' || pathname.startsWith('/game/')) return 'game';
  if (pathname === '/guide' || pathname.startsWith('/guide/')) return 'guide';
  return 'solver';
}

function pathnameFromPage(page: WorkspacePage): string {
  if (page === 'game') return '/game';
  if (page === 'guide') return '/guide';
  return '/';
}

export function App() {
  const [activePage, setActivePage] = useState<WorkspacePage>(() =>
    pageFromPathname(window.location.pathname)
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  // Shared Solver state so navigating from Practice/Guide to Solver opens seamlessly
  const [formula, setFormula] = useState('[Fe(CN)6]4-');
  const [guideNodeId, setGuideNodeId] = useState<FlowchartNodeId | null>(null);
  const [recentComplexes, setRecentComplexes] = useState<Array<{ formula: string; latex: string }>>(() => {
    const defaults = ['[Fe(CN)6]4-', '[CoF3(H2O)3]', '[Ni(PPh3)2Cl2]', 'MnO4-'];
    const items: Array<{ formula: string; latex: string }> = [];
    for (const f of defaults) {
      const r = solveFormula(f);
      if (r.ok) items.push({ formula: f, latex: r.parsed.sphereLatex });
    }
    return items;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const onPopState = () => {
      setActivePage(pageFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((page: WorkspacePage) => {
    setActivePage(page);
    const nextPath = pathnameFromPage(page);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const recordRecent = useCallback((f: string, latex: string) => {
    const trimmed = f.trim();
    if (!trimmed) return;
    setRecentComplexes((prev) => {
      const filtered = prev.filter((item) => item.formula !== trimmed);
      return [{ formula: trimmed, latex }, ...filtered].slice(0, 5);
    });
  }, []);

  const openFormulaInSolver = useCallback(
    (target: string) => {
      setFormula(target);
      const res = solveFormula(target);
      if (res.ok) {
        recordRecent(target, res.parsed.sphereLatex);
      }
      navigate('solver');
    },
    [navigate, recordRecent]
  );

  const openRuleInGuide = useCallback(
    (nodeId: FlowchartNodeId) => {
      setGuideNodeId(nodeId);
      navigate('guide');
    },
    [navigate]
  );

  const pageTitle =
    activePage === 'solver'
      ? 'Solver'
      : activePage === 'game'
        ? 'Practice Game'
        : 'Flowchart & Theory';

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        recentComplexes={recentComplexes}
        onSelectRecent={openFormulaInSolver}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 px-4 py-2.5 backdrop-blur-xs lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold text-[var(--text-primary)]">Chelate</span>
            <span className="text-xs text-[var(--text-muted)]">/</span>
            <span className="text-xs font-medium text-[var(--text-secondary)]">{pageTitle}</span>
          </div>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            aria-label="Toggle color theme"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </header>

        <main className="flex-1">
          {activePage === 'solver' && (
            <SolverPage
              formula={formula}
              onChangeFormula={setFormula}
              onRecordRecent={recordRecent}
              onOpenRuleInGuide={openRuleInGuide}
            />
          )}
          {activePage === 'game' && <PracticePage onOpenInSolver={openFormulaInSolver} />}
          {activePage === 'guide' && (
            <GuidePage initialNodeId={guideNodeId} onTryExample={openFormulaInSolver} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;

