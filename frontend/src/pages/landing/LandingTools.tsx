import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { A, type ToolEntry } from './constants';
import { LandingHeading, LandingKicker, LandingSection } from './LandingSection';

export function LandingTools({ entries }: { entries: ToolEntry[] }) {
  return (
    <LandingSection tight>
      <div className="landing-section-heading">
        <div><LandingKicker>修图工具</LandingKicker><LandingHeading>小问题，不必重新拍</LandingHeading></div>
        <Link className="landing-text-link" to="/workbench">浏览全部工具 <ArrowUpRight size={15} aria-hidden /></Link>
      </div>
      <div className="landing-tools-panel"><div className="landing-tools-grid">
        {entries.map((entry) => (
          <Link key={entry.label} className="landing-tool-item" to={entry.to}>
            <span><img src={`${A}/icons/${entry.icon}.svg`} alt="" aria-hidden loading="lazy" />{entry.label}</span>
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        ))}
      </div></div>
    </LandingSection>
  );
}
