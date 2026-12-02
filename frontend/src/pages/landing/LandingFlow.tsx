import { FLOW_STEPS } from './constants';
import { LandingSection } from './LandingSection';

export function LandingFlow() {
  return <LandingSection tight><div className="landing-flow">
    {FLOW_STEPS.map((step, index) => { const Icon = step.icon; return (
      <article className="landing-flow-step" key={step.title}>
        <div className="landing-flow-number"><span>0{index + 1}</span><Icon aria-hidden /></div>
        <h3 className="landing-flow-title">{step.title}</h3><p className="landing-flow-desc">{step.desc}</p>
      </article>
    ); })}
  </div></LandingSection>;
}
