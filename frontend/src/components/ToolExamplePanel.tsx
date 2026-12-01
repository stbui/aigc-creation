import type { ReactNode } from 'react';

import {
  PD_DEMO,
  PD_DEMO_CARD,
  PD_DEMO_CARD_HEAD,
  PD_DEMO_CARDS,
  PD_DEMO_DOT,
  PD_DEMO_FACTS,
  PD_DEMO_INTRO,
  PD_DEMO_NOTE,
  PD_DEMO_SHOT,
  PD_DEMO_SOURCE,
  PD_DEMO_STEP,
  PD_DEMO_STEP_NO,
  PD_DEMO_STEPS,
  PD_DEMO_TAG,
} from './toolExamplePanelClasses';

export interface ToolExampleStep {
  title: string;
  desc: string;
}

export interface ToolExampleFact {
  label: string;
  value: string;
}

/**
 * 工具页右侧「功能示例」的展示骨架 —— 商品主图 / 商品详情 / 爆款复刻共用。
 *
 * 只抽结构（页头 → 三步流程 → 两张卡 → 脚注），文案与素材仍由各页常量提供：
 * 示例必须与用户数据严格分开，内容差异不能靠共享组件猜。
 */
export function ToolExamplePanel({
  title,
  description,
  steps,
  children,
  note,
}: {
  title: string;
  description: string;
  steps: ToolExampleStep[];
  children: ReactNode;
  note: string;
}) {
  return (
    <div className={PD_DEMO}>
      <header className={PD_DEMO_INTRO}>
        <h3>{title}</h3>
        <p>{description}</p>
        <ol className={PD_DEMO_STEPS}>
          {steps.map((step, index) => (
            <li key={step.title} className={`${PD_DEMO_STEP} u-py-10 u-px-12`}>
              <span className={`${PD_DEMO_STEP_NO} u-font-12`}>{String(index + 1).padStart(2, '0')}</span>
              <div>
                <strong>{step.title}</strong>
                <small className="u-font-12">{step.desc}</small>
              </div>
            </li>
          ))}
        </ol>
      </header>

      <div className={PD_DEMO_CARDS}>{children}</div>

      <p className={`${PD_DEMO_NOTE} u-font-12`}>{note}</p>
    </div>
  );
}

/** 示例卡：编号 + 标题 + 右上角口径标签 */
export function ToolExampleCard({
  step,
  title,
  tag,
  children,
}: {
  step: number;
  title: string;
  tag: string;
  children: ReactNode;
}) {
  return (
    <article className={PD_DEMO_CARD}>
      <header className={PD_DEMO_CARD_HEAD}>
        <h4>
          <i className={PD_DEMO_DOT} aria-hidden />
          {step}. {title}
        </h4>
        <span className={`${PD_DEMO_TAG} u-font-12`}>{tag}</span>
      </header>
      {children}
    </article>
  );
}

/** 素材输入卡：原图 + 参数行 */
export function ToolExampleSource({
  src,
  alt,
  caption,
  facts,
}: {
  src: string;
  alt: string;
  caption: string;
  facts: ToolExampleFact[];
}) {
  return (
    <div className={PD_DEMO_SOURCE}>
      <figure className={PD_DEMO_SHOT}>
        <img src={src} alt={alt} loading="lazy" />
        <figcaption className="u-py-2 u-px-8 u-font-12">{caption}</figcaption>
      </figure>
      <ToolExampleFactList facts={facts} />
    </div>
  );
}

export function ToolExampleFactList({ facts }: { facts: ToolExampleFact[] }) {
  return (
    <ul className={PD_DEMO_FACTS}>
      {facts.map((fact) => (
        <li key={fact.label}>
          <strong>{fact.label}：</strong>
          {fact.value}
        </li>
      ))}
    </ul>
  );
}
