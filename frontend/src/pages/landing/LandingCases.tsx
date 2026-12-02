import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { A, type CaseGroup } from './constants';
import { caseTarget, uniqueCaseFiles } from './utils';
import { LandingHeading, LandingKicker, LandingSection } from './LandingSection';

export function LandingCases({ groups }: { groups: CaseGroup[] }) {
  return <LandingSection><div className="landing-cases">
    <div className="landing-section-heading"><div><LandingKicker>作品胶片</LandingKicker><LandingHeading>先看结果，再决定怎么做</LandingHeading></div></div>
    {groups.map((group) => { const target = caseTarget(group.key); return (
      <article className="landing-case-row" key={group.key}>
        <header className="landing-case-row-header"><h3 className="landing-case-row-title">{group.label}</h3><Link className="landing-text-link" to={target}>做同款 <ArrowUpRight size={15} aria-hidden /></Link></header>
        <div className="landing-case-grid">{uniqueCaseFiles(group.files).slice(0, 5).map((file) => <Link key={file} className="landing-case-card" aria-label={`${group.label}示例，做同款`} to={target}><img src={`${A}/case/${file}`} alt="" width="600" height="800" loading="lazy" /></Link>)}</div>
      </article>
    ); })}
  </div></LandingSection>;
}
