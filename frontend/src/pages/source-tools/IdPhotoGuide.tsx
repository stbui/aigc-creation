import { ArrowRight, Crop, Palette, ScanFace, Sparkles } from 'lucide-react';
import { ID_PHOTO_PREVIEW_URL, ID_PHOTO_SAMPLES, ID_PHOTO_SIZES } from './id-photo-config';

const FLOW = ['上传人像照', '选择规格与底色', '生成证件照'];

const DEMO_PORTRAIT = ID_PHOTO_SAMPLES[0].url;

function specDimensions(mm: string) {
  const [width, height] = mm.replace('mm', '').split('×').map(Number);
  return { width, height };
}

const BASE_AREA = specDimensions(ID_PHOTO_SIZES[0].mm);

const FEATURES = [
  { icon: Crop, title: '六种常用规格', text: '一寸、二寸、护照、美签等，按所选规格输出对应像素。' },
  { icon: Palette, title: '四种底色可选', text: '白底、蓝底、红底、灰底，一键切换证件照底色。' },
  { icon: ScanFace, title: '保持人物五官', text: '只调整底色与画面规格，保持人物五官与身份不变。' },
];

export function IdPhotoGuide() {
  return (
    <div className="profile-guide id-photo-guide">
      <div className="profile-guide-intro">
        <h2>证件照制作 · 多规格多底色</h2>
        <p className="profile-guide-lead">上传人像，一键生成多规格、多底色的合规证件照</p>
        <div className="profile-guide-flow" aria-label="使用流程">
          {FLOW.map((item, index) => (
            <span className="profile-guide-flow-item" key={item}>
              <span className="profile-guide-flow-chip">{item}</span>
              {index < FLOW.length - 1 && <ArrowRight aria-hidden="true" />}
            </span>
          ))}
        </div>
      </div>

      <div className="profile-guide-poster id-photo-hero">
        <div className="profile-guide-poster-inner id-photo-hero-frame">
          <img className="id-photo-guide-img" src={ID_PHOTO_PREVIEW_URL} alt="证件照制作 · 多规格多底色" loading="lazy" />
          <div className="id-photo-hero-overlay">
            <span className="id-photo-hero-chip">白底 / 蓝底 / 红底 / 灰底</span>
            <span className="id-photo-hero-chip">6 种常用规格</span>
          </div>
        </div>
      </div>

      <section className="id-photo-showcase" aria-label="证件照规格效果">
        <div className="id-photo-showcase-head">
          <h3>规格效果预览</h3>
          <p>同一人像按不同规格裁切，尺寸与比例一目了然</p>
        </div>
        <div className="id-photo-showcase-grid">
          {ID_PHOTO_SIZES.map((size) => {
            const { width, height } = specDimensions(size.mm);
            const area = ((width * height) / (BASE_AREA.width * BASE_AREA.height)).toFixed(1).replace(/\.0$/, '');
            return (
              <figure className="id-photo-showcase-card" key={size.value}>
                <div className="id-photo-showcase-frame" style={{ aspectRatio: `${width} / ${height}` }}>
                  <img src={DEMO_PORTRAIT} alt={`${size.name}证件照示例`} loading="lazy" />
                </div>
                <figcaption>
                  <strong>{size.name}<em title={`面积约为一寸的 ${area} 倍`}>{area}×</em></strong>
                  <span>{size.mm}</span>
                  <small>{size.px} px</small>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </section>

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
