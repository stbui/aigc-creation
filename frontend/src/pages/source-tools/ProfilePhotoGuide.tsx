import { ArrowRight, Crop, ScanFace, Shirt, Sparkles } from 'lucide-react';
import { PRO_POSTER_STYLES, PRO_STYLES } from './pro-styles';

const POSTER_MAP = new Map(PRO_STYLES.map((item) => [item.value, item]));
const POSTER_STYLES = PRO_POSTER_STYLES
  .map((value) => POSTER_MAP.get(value))
  .filter((item): item is NonNullable<typeof item> => Boolean(item));

const FLOW = ['上传生活照', '选择形象风格', '生成形象照'];

const FEATURES = [
  { icon: ScanFace, title: '面部保持不变', text: 'AI 只换正装与场景，保留面部特征。' },
  { icon: Shirt, title: '多套风格同选', text: '风格库可一次多选，每套各出一张。' },
  { icon: Crop, title: '构图比例可调', text: '按用途选构图、背景与比例，简历、领英、官网都适配。' },
];

export function ProfilePhotoGuide() {
  return (
    <div className="profile-guide">
      <div className="profile-guide-poster">
        <div className="profile-guide-poster-inner">
          <div className="profile-guide-strip">
            {POSTER_STYLES.map((item) => (
              <div className="profile-guide-cell" key={item.value}>
                <img src={item.thumb} alt={item.label} loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="profile-guide-intro">
        <h2>AI 职业形象照 · 多套形象一次生成</h2>
        <p className="profile-guide-lead">上传一张生活照，多选职场形象，一键出商务形象照</p>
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
