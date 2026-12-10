import { ArrowUpRight } from 'lucide-react';
import { A, type ToolEntry } from './constants';
import { LandingHeading, LandingKicker, LandingSection } from './Section';
import { ProtectedLink } from './components';

export function LandingTools({ entries }: { entries: ToolEntry[] }) {
  return (
    <LandingSection tight>
      <div className="landing-section-heading">
        <div><LandingKicker>创作工具</LandingKicker><LandingHeading>小调整，也能做出新版本</LandingHeading></div>
        <ProtectedLink className="landing-text-link" to="/workbench">查看全部能力 <ArrowUpRight size={15} aria-hidden /></ProtectedLink>
      </div>
      <div className="landing-tools-panel"><div className="landing-tools-grid">
        {entries.map((entry) => (
          <ProtectedLink key={entry.label} className="landing-tool-item" to={entry.to}>
            <span><img src={`${A}/icons/${entry.icon}.svg`} alt="" aria-hidden loading="lazy" />{entry.label}</span>
            <ArrowUpRight size={16} aria-hidden />
          </ProtectedLink>
        ))}
      </div></div>
    </LandingSection>
  );
}
