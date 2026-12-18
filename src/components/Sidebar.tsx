import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  FlaskConical,
  Moon,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { KatexMath } from './KatexMath';

export type WorkspacePage = 'solver' | 'game' | 'guide';

interface SidebarProps {
  activePage: WorkspacePage;
  onNavigate: (page: WorkspacePage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  recentComplexes: Array<{ formula: string; latex: string }>;
  onSelectRecent: (formula: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: WorkspacePage;
  label: string;
  shortcut: string;
  icon: typeof FlaskConical;
}> = [
  { id: 'solver', label: 'Solver', shortcut: '1', icon: FlaskConical },
  { id: 'game', label: 'Practice Game', shortcut: '2', icon: Target },
  { id: 'guide', label: 'Flowchart & Theory', shortcut: '3', icon: BookOpen },
];

function SidebarContent({
  activePage,
  onNavigate,
  theme,
  onToggleTheme,
  recentComplexes,
  onSelectRecent,
  onCloseMobile,
}: Omit<SidebarProps, 'mobileOpen'>) {
  return (
    <div className="flex h-full flex-col justify-between px-3 py-4">
      <div>
        {/* Workspace Header */}
        <div className="mb-5 flex items-center justify-between px-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
                <polygon
                  points="12,2.5 20.5,7.25 20.5,16.75 12,21.5 3.5,16.75 3.5,7.25"
                  stroke="var(--text-primary)"
                  strokeWidth="1.75"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="12" r="2.25" fill="var(--accent-cobalt)" />
              </svg>
            </div>
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Chelate
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Workspace Pages */}
        <div className="mb-1 px-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
          Workspace
        </div>
        <nav className="space-y-0.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile();
                }}
                className={`relative flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                  isActive
                    ? 'font-medium text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-md bg-[var(--bg-active)]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-[var(--accent-cobalt)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Recent Solved Complexes */}
        {recentComplexes.length > 0 && (
          <div className="mt-7">
            <div className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Recent
            </div>
            <div className="space-y-0.5">
              {recentComplexes.map((item) => (
                <button
                  key={item.formula}
                  type="button"
                  onClick={() => {
                    onSelectRecent(item.formula);
                    onCloseMobile();
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <span className="truncate">
                    <KatexMath math={item.latex} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Theme Switcher & Metadata */}
      <div className="border-t border-[var(--border-hairline)] pt-3">
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <span className="flex items-center gap-2">
            {theme === 'light' ? (
              <Moon className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
            )}
            <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
          </span>
          <span className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
            {theme === 'light' ? 'Off' : 'On'}
          </span>
        </button>
        <div className="mt-2 px-2.5 font-mono text-[10px] text-[var(--text-muted)]">
          JEE Flowchart · CN 2–6
        </div>
      </div>
    </div>
  );
}

export function Sidebar(props: SidebarProps) {
  return (
    <>
      {/* Desktop persistent slim sidebar */}
      <aside className="hidden w-[236px] shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-sidebar)] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto notion-scrollbar">
          <SidebarContent {...props} />
        </div>
      </aside>

      {/* Mobile collapsible drawer */}
      <AnimatePresence>
        {props.mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={props.onCloseMobile}
              className="fixed inset-0 z-40 bg-black/30 lg:hidden"
            />
            <motion.aside
              initial={{ x: -248 }}
              animate={{ x: 0 }}
              exit={{ x: -248 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="fixed inset-y-0 left-0 z-50 w-[240px] border-r border-[var(--border-hairline)] bg-[var(--bg-sidebar)] lg:hidden"
            >
              <SidebarContent {...props} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

