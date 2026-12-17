import { ArrowRight, Image as ImageIcon, ScanLine, Sparkles } from 'lucide-react';
import { AI_EDIT_HERO_IMAGE } from './ai-edit-config';

const FLOW = ['上传图片', '填写改图指令', '开始生成'];

const FEATURES = [
  { icon: ImageIcon, title: '精准改图', text: '一句话描述需求，换背景、改颜色、换风格、去杂物都能完成。' },
  { icon: ScanLine, title: '单指令更准', text: '每次编辑使用单指令，局部修改时描述越精准，效果越好。' },
  { icon: Sparkles, title: '灵活出图', text: '支持多图、多种比例、模型与分辨率，按需要组合生成。' },
];

/** 右侧功能示例：复刻源站「商品原图 → AI 处理 → 专业成片」的三段式引导（图片位用本地占位，不引用源站图片）。 */
export function AiEditGuide() {
  return (
    <div className="profile-guide ai-edit-guide">
      <div className="profile-guide-poster">
        <div className="profile-guide-poster-inner">
          <img className="ai-edit-hero" src={AI_EDIT_HERO_IMAGE} alt="AI 万能改图：原图经过 AI 处理去除杂物得到专业成片" loading="lazy" />
        </div>
      </div>

      <div className="profile-guide-intro">
        <h2>AI 万能改图 · 一句话精准改图</h2>
        <p className="profile-guide-lead">上传图片，一句话描述修改需求，AI 一键精准改图</p>
        <div className="profile-guide-flow" aria-label="使用流程">
          {FLOW.map((item, index) => (
            <span className="profile-guide-flow-item" key={item}>
              <span className="profile-guide-flow-chip">{item}</span>
              {index < FLOW.length - 1 && <ArrowRight aria-hidden="true" />}
            </span>
          ))}
        </div>
      </div>

      <div className="profile-guide-features">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <article className="profile-guide-feature" key={feature.title}>
              <span className="profile-guide-feature-icon" aria-hidden="true"><Icon /></span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          );
        })}
      </div>

      <p className="profile-guide-note">
        <Sparkles aria-hidden="true" />
        <span><strong>当前页面范围</strong>生成按钮只检查左侧配置，当前不会创建任务或扣除积分。</span>
      </p>
    </div>
  );
}
