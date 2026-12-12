import { useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';

import { type ToolEntry } from './constants';
import { useAuth } from './hooks';
import { ProtectedLink } from './components';

interface LandingHeroProps {
  toolEntries: ToolEntry[];
}

const NAV_LINKS = [
  { label: '起笔', note: '一念入境', to: '/free-creation', index: '一', title: '自由创作' },
  { label: '作品卷', note: '来时所留', to: '/my-works', index: '二', title: '我的作品' },
  { label: '灵感录', note: '古卷引路', to: '/help-center', index: '三', title: '帮助中心' },
];

const IDEA_LINES = [
  '月下长桥，风吹起一池青色荷灯',
  '云海之上，一座藏着春天的楼阁',
  '晚霞落进山谷，旅人正从远处归来',
];

/** 法门符印：印面单字（朱文印格局），寓意别名放 title 供悬停查阅。 */
const TOOL_RUNES: Record<string, { rune: string; alias: string }> = {
  local_redraw: { rune: '点', alias: '点墨 · 局部重绘' },
  matting: { rune: '留', alias: '留白 · 一键抠图' },
  remove_watermark: { rune: '净', alias: '净痕 · 去除水印' },
  enhance: { rune: '润', alias: '润色 · 产品精修' },
  image_translate: { rune: '译', alias: '异语 · 图片翻译' },
  expand: { rune: '拓', alias: '拓境 · 智能扩图' },
  recolor: { rune: '换', alias: '换彩 · 商品换色' },
  rotate: { rune: '转', alias: '转月 · 旋转角度' },
};

/** 门两侧对联，寓意成景。 */
const COUPLETS = {
  left: '一念起处云海开',
  right: '万象生时画境来',
};

/**
 * 原创「万象工坊 · 云上画境」游戏世界入口。
 *
 * 不是营销页，而是一幅可游历的山水大厅：匾额点题、月门立轴、对联夹峙、
 * 天书与手札分列左右、底部百艺为技能栏。核心动作始终只有一个——入境起笔。
 */
export function LandingHero({ toolEntries }: LandingHeroProps) {
  const { token } = useAuth();
  const [ideaIndex, setIdeaIndex] = useState(0);
  const visibleTools = toolEntries.filter((entry) => TOOL_RUNES[entry.capability]);

  return (
    <main className="dream-gate-shell">
      <div className="dream-gate-atmosphere" aria-hidden="true">
        <span className="dream-gate-cloud dream-gate-cloud--one" />
        <span className="dream-gate-cloud dream-gate-cloud--two" />
        <span className="dream-gate-cloud dream-gate-cloud--three" />
        <span className="dream-gate-star dream-gate-star--one" />
        <span className="dream-gate-star dream-gate-star--two" />
        <span className="dream-gate-star dream-gate-star--three" />
        <span className="dream-gate-lantern dream-gate-lantern--one" />
        <span className="dream-gate-lantern dream-gate-lantern--two" />
        <span className="dream-gate-lantern dream-gate-lantern--three" />
        <span className="dream-gate-petal dream-gate-petal--one" />
        <span className="dream-gate-petal dream-gate-petal--two" />
        <span className="dream-gate-petal dream-gate-petal--three" />
        <svg className="dream-gate-crane dream-gate-crane--one" viewBox="0 0 48 20">
          <path
            d="M2 14 Q10 2 20 10 Q24 13 28 10 Q38 2 46 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <svg className="dream-gate-crane dream-gate-crane--two" viewBox="0 0 48 20">
          <path
            d="M2 14 Q10 2 20 10 Q24 13 28 10 Q38 2 46 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="dream-gate-seal" aria-label={token ? '已入境' : '访客游历中'}>
        <span>{token ? '入境' : '访'}</span>
      </div>

      <section className="dream-gate-world" aria-label="云上画境">
        <aside className="dream-gate-left-rail" aria-label="天书导航">
          <div className="dream-gate-rail-scroll">
            <span className="dream-gate-rail-rod dream-gate-rail-rod--top" aria-hidden="true" />
            <div className="dream-gate-rail-paper">
              <div className="dream-gate-rail-heading">
                <span className="dream-gate-rail-seal">天</span>
                <strong>天书</strong>
              </div>
              <p className="dream-gate-rail-intro">一念入境，万象自有回响。</p>
              <nav className="dream-gate-nav">
                {NAV_LINKS.map((item) => (
                  <ProtectedLink
                    key={item.to}
                    to={item.to}
                    className="dream-gate-nav-item"
                    title={item.title}
                  >
                    <span className="dream-gate-nav-index">{item.index}</span>
                    <span className="dream-gate-nav-copy">
                      <strong>{item.label}</strong>
                      <small>{item.note}</small>
                    </span>
                    <span className="dream-gate-nav-mark" aria-hidden="true" />
                  </ProtectedLink>
                ))}
              </nav>
              <div className="dream-gate-rail-bottom">
                <span>当前画境</span>
                <strong>云门已开</strong>
              </div>
            </div>
            <span className="dream-gate-rail-rod dream-gate-rail-rod--bottom" aria-hidden="true" />
          </div>
        </aside>

        <section className="dream-gate-portal" aria-labelledby="landing-title">
          <div className="dream-gate-plaque" aria-hidden="true">
            <span className="dream-gate-plaque-chain dream-gate-plaque-chain--l" />
            <span className="dream-gate-plaque-chain dream-gate-plaque-chain--r" />
            <strong>万象工坊</strong>
          </div>

          <div className="dream-gate-portal-moon" aria-hidden="true" />
          <div
            className="dream-gate-portal-orbit dream-gate-portal-orbit--outer"
            aria-hidden="true"
          />
          <div
            className="dream-gate-portal-orbit dream-gate-portal-orbit--inner"
            aria-hidden="true"
          />
          <div className="dream-gate-portal-cloud" aria-hidden="true" />

          <div className="dream-gate-portal-core">
            <span className="dream-gate-couplet dream-gate-couplet--left" aria-hidden="true">
              {COUPLETS.left}
            </span>
            <div className="dream-gate-scroll">
              <span className="dream-gate-eyebrow">云门第七帖 · 月照无边</span>
              <h1 id="landing-title">
                念起
                <br />
                <em>云生</em>
              </h1>
              <p>心有所向，云海便替你铺开一方天地。</p>
              <ProtectedLink to="/free-creation" className="dream-gate-primary-action">
                {token ? '踏入画境' : '拾起画笔'}
                <ArrowUpRight size={17} aria-hidden="true" />
              </ProtectedLink>
              <div className="dream-gate-prompt-card">
                <div>
                  <span>落字成云</span>
                  <p>{IDEA_LINES[ideaIndex]}</p>
                </div>
                <button
                  type="button"
                  aria-label="换一条灵感"
                  onClick={() => setIdeaIndex((index) => (index + 1) % IDEA_LINES.length)}
                >
                  换卷
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
            <span className="dream-gate-couplet dream-gate-couplet--right" aria-hidden="true">
              {COUPLETS.right}
            </span>
          </div>

          <div className="dream-gate-portal-caption" aria-hidden="true">
            <span>一念</span>
            <i />
            <span>成景</span>
            <i />
            <span>可见</span>
          </div>
        </section>

        <aside className="dream-gate-right-scroll" aria-label="游历手札">
          <div className="dream-gate-rail-scroll dream-gate-rail-scroll--right">
            <span className="dream-gate-rail-rod dream-gate-rail-rod--top" aria-hidden="true" />
            <div className="dream-gate-rail-paper dream-gate-rail-paper--right">
              <div className="dream-gate-rail-heading">
                <span className="dream-gate-rail-seal">手</span>
                <strong>手札</strong>
              </div>
              <div className="dream-gate-note">
                <span>今日所见</span>
                <strong>万象无界</strong>
                <p>云外山河，星河梦境，皆可借风而来。</p>
              </div>
              <div className="dream-gate-note dream-gate-note--quiet">
                <span>风起风落</span>
                <p>若风未至，玉符不损；归途自有回响。</p>
              </div>
              <div className="dream-gate-note dream-gate-note--quiet">
                <span>灯语</span>
                <p>荷灯一点，照见来路，也照见去程。</p>
              </div>
              <ProtectedLink to="/help-center" className="dream-gate-note-link" title="帮助中心">
                <span className="dream-gate-note-mark" aria-hidden="true" />
                翻阅引路卷
                <ArrowUpRight size={14} aria-hidden="true" />
              </ProtectedLink>
            </div>
            <span className="dream-gate-rail-rod dream-gate-rail-rod--bottom" aria-hidden="true" />
          </div>
        </aside>
      </section>

      <footer className="dream-gate-bottom-bar">
        <span className="dream-gate-bar-cap dream-gate-bar-cap--l" aria-hidden="true" />
        <div className="dream-gate-bar-frame">
          <div className="dream-gate-bar-heading">
            <span className="dream-gate-bar-seal">艺</span>
            <strong>百艺卷</strong>
            <i aria-hidden="true" />
          </div>
          <div className="dream-gate-tool-list" aria-label="百艺长廊">
            {visibleTools.slice(0, 8).map((entry) => {
              const rune = TOOL_RUNES[entry.capability];
              return (
                <ProtectedLink
                  key={entry.to}
                  to={entry.to}
                  className="dream-gate-tool-slot"
                  title={rune.alias}
                >
                  <span className="dream-gate-tool-rune" aria-hidden="true">
                    {rune.rune}
                  </span>
                  <span className="dream-gate-tool-name">{entry.label}</span>
                  <i
                    className="dream-gate-tool-corner dream-gate-tool-corner--tl"
                    aria-hidden="true"
                  />
                  <i
                    className="dream-gate-tool-corner dream-gate-tool-corner--tr"
                    aria-hidden="true"
                  />
                  <i
                    className="dream-gate-tool-corner dream-gate-tool-corner--bl"
                    aria-hidden="true"
                  />
                  <i
                    className="dream-gate-tool-corner dream-gate-tool-corner--br"
                    aria-hidden="true"
                  />
                </ProtectedLink>
              );
            })}
          </div>
          <div className="dream-gate-bar-tail">
            <ProtectedLink to="/workbench" className="dream-gate-tool-all" title="工作台">
              展阅百艺
              <ArrowUpRight size={14} aria-hidden="true" />
            </ProtectedLink>
            <a
              className="dream-gate-filing"
              href="https://beian.miit.gov.cn/"
              target="_blank"
              rel="noreferrer"
            >
              湘ICP备2026060186号
            </a>
          </div>
        </div>
        <span className="dream-gate-bar-cap dream-gate-bar-cap--r" aria-hidden="true" />
      </footer>
    </main>
  );
}
