import { ArrowUpRight } from 'lucide-react';
import { A, type CaseGroup } from './constants';
import { caseTarget, uniqueCaseFiles } from './utils';
import { LandingHeading, LandingKicker, LandingSection } from './Section';
import { ProtectedLink } from './components';

export function LandingCases({ groups }: { groups: CaseGroup[] }) {
  return <LandingSection><div className="landing-cases">
    <div className="landing-section-heading"><div><LandingKicker>创作示例</LandingKicker><LandingHeading>先看灵感，再做出自己的版本</LandingHeading></div></div>
    {groups.map((group) => { const target = caseTarget(group.key); return (
      <article className="landing-case-row" key={group.key}>
        <header className="landing-case-row-header"><h3 className="landing-case-row-title">{group.label}</h3><ProtectedLink className="landing-text-link" to={target}>尝试这个方向 <ArrowUpRight size={15} aria-hidden /></ProtectedLink></header>
        <div className="landing-case-grid">{uniqueCaseFiles(group.files).slice(0, 5).map((file) => <ProtectedLink key={file} className="landing-case-card" aria-label={`${group.label}示例，尝试这个方向`} to={target}><img src={`${A}/case/${file}`} alt="" width="600" height="800" loading="lazy" /></ProtectedLink>)}</div>
      </article>
    ); })}
  </div></LandingSection>;
}
