"import { NavLink, Link, useLocation } from \"react-router-dom\";
import { Search as SearchIcon, LineChart, Briefcase, Settings as SettingsIcon } from \"lucide-react\";

const nav = [
  { to: \"/\", label: \"Search\", icon: SearchIcon, end: true, testid: \"nav-search\" },
  { to: \"/analysis/latest\", label: \"Analysis\", icon: LineChart, testid: \"nav-analysis\" },
  { to: \"/portfolio\", label: \"Portfolio\", icon: Briefcase, testid: \"nav-portfolio\" },
  { to: \"/settings\", label: \"Settings\", icon: SettingsIcon, testid: \"nav-settings\" },
];

export default function Layout({ children }) {
  const loc = useLocation();
  return (
    <div className=\"min-h-screen flex flex-col\" data-testid=\"app-shell\">
      <header className=\"sticky top-0 z-30 backdrop-blur bg-[hsl(var(--paper)/0.82)] hairline-b\">
        <div className=\"max-w-[1240px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between\">
          <Link to=\"/\" className=\"flex items-center gap-2.5 group\" data-testid=\"brand-link\">
            <LogoMark />
            <div className=\"leading-tight\">
              <div className=\"font-display text-[17px] tracking-tight\">Aureum</div>
              <div className=\"text-[10px] font-mono-ui tracking-[0.18em] uppercase text-[hsl(var(--ink-3))] -mt-0.5\">Research Desk</div>
            </div>
          </Link>

          <nav className=\"hidden md:flex items-center gap-7\" data-testid=\"primary-nav\">
            {nav.map((n) => {
              const isActive = n.end ? loc.pathname === \"/\" : loc.pathname.startsWith(n.to.split(\"/\")[1] ? \"/\" + n.to.split(\"/\")[1] : n.to);
              const Icon = n.icon;
              return (
                <NavLink
                  key={n.to}
                  to={n.to.replace(\"/latest\", \"\")}
                  end={n.end}
                  className={`nav-link flex items-center gap-1.5 ${isActive ? \"active\" : \"\"}`}
                  data-testid={n.testid}
                >
                  <Icon size={14} strokeWidth={1.6} />
                  <span>{n.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className=\"hidden md:flex items-center gap-2\">
            <span className=\"chip gold\" data-testid=\"model-chip\">
              <Dot /> Claude Sonnet 4.5
            </span>
          </div>
        </div>
      </header>

      <main className=\"flex-1 w-full\">
        <div className=\"max-w-[1240px] mx-auto px-6 lg:px-10 py-10 fade-in\">
          {children}
        </div>
      </main>

      <footer className=\"hairline-t mt-10\">
        <div className=\"max-w-[1240px] mx-auto px-6 lg:px-10 h-14 flex items-center justify-between text-[11px] font-mono-ui tracking-[0.12em] uppercase text-[hsl(var(--ink-3))]\">
          <span>© Aureum Research · For informational use only</span>
          <span className=\"flex items-center gap-2\"><Dot /> Live</span>
        </div>
      </footer>
    </div>
  );
}

function LogoMark() {
  return (
    <span className=\"relative inline-flex items-center justify-center h-8 w-8 rounded-md\" style={{ background: \"linear-gradient(135deg,hsl(var(--gold-2)),hsl(var(--gold-deep)))\" }}>
      <span className=\"font-display text-[15px] text-white\" style={{ textShadow: \"0 1px 0 rgba(0,0,0,0.15)\" }}>A</span>
      <span className=\"absolute -bottom-1 -right-1 h-2 w-2 rounded-full bg-white hairline-strong\" />
    </span>
  );
}

function Dot() {
  return <span className=\"inline-block h-1.5 w-1.5 rounded-full\" style={{ background: \"hsl(var(--gold))\" }} />;
}
"