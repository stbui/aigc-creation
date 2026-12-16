import { useMemo, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { ImageUploadThumb } from '~/ui';

const PORTRAIT_THEME_ASSET_BASE = 'https://img-oss.kkfapiao.com/pdftools/design/assets/pro-portrait/thumbs';

export const PORTRAIT_THEME_CATEGORIES = [
  '全部', '古风汉服', '婚礼仪式', '仙气梦幻', '民族风情', '都市生活', '轻奢时尚', '森系清新', '影视剧照', '节日节气', '日韩和风',
] as const;

type PortraitThemeCategory = Exclude<(typeof PORTRAIT_THEME_CATEGORIES)[number], '全部'>;
type PortraitThemeGender = '男士' | '女士';

export type PortraitTheme = {
  id: string;
  name: string;
  description: string;
  category: PortraitThemeCategory;
  gender: PortraitThemeGender;
  tone: 'ink' | 'rose' | 'gold' | 'jade' | 'sky' | 'violet';
  image: string;
};

const CATEGORY_TONES: Record<PortraitThemeCategory, PortraitTheme['tone']> = {
  古风汉服: 'rose',
  婚礼仪式: 'rose',
  仙气梦幻: 'violet',
  民族风情: 'gold',
  都市生活: 'sky',
  轻奢时尚: 'ink',
  森系清新: 'jade',
  影视剧照: 'ink',
  节日节气: 'gold',
  日韩和风: 'sky',
};

function theme(
  id: string,
  category: PortraitThemeCategory,
  gender: PortraitThemeGender,
  name: string,
  description: string,
  image: string,
): PortraitTheme {
  return {
    id,
    name,
    description,
    category,
    gender,
    tone: CATEGORY_TONES[category],
    image: `${PORTRAIT_THEME_ASSET_BASE}/${image}`,
  };
}

const THEMES: PortraitTheme[] = [
  theme('hanfu', '古风汉服', '女士', '汉服古风', '金线华服，宫檐庭院', 'art-hanfu.webp'),
  theme('lotus', '古风汉服', '女士', '荷塘月色', '月下莲池，清冷仙气', 'art-lotus.webp'),
  theme('palace', '古风汉服', '女士', '宫墙红妆', '朱红宫墙，妆造华贵', 'art-palace.webp'),
  theme('ink', '古风汉服', '男士', '水墨写意', '墨色袍服，留白意境', 'art-ink.webp'),
  theme('qingshan', '古风汉服', '男士', '青衫书生', '青衿长袍，竹影窗光', 'art-qingshan.webp'),
  theme('tangya', '古风汉服', '男士', '唐装雅士', '团花唐装，庭院石灯', 'art-tangya.webp'),
  theme('tang', '古风汉服', '女士', '盛唐华裳', '齐胸襦裙，牡丹金饰', 'art-tang.webp'),
  theme('qipao', '古风汉服', '女士', '海派旗袍', '缎面旗袍，老上海洋房', 'art-qipao.webp'),
  theme('snow', '古风汉服', '女士', '雪景红衣', '红衣落雪，空镜头诗意', 'art-snow.webp'),
  theme('blossom', '古风汉服', '女士', '春日花朝', '桃花海棠，浅粉春衫', 'art-blossom.webp'),
  theme('rain', '古风汉服', '女士', '雨巷旗袍', '油纸伞，青石巷雨', 'art-rain.webp'),
  theme('tea', '古风汉服', '女士', '茶室禅意', '素衣茶席，木格窗光', 'art-tea.webp'),
  theme('wedding', '婚礼仪式', '女士', '中式婚礼', '红妆礼服，仪式感写真', 'art-wedding.webp'),
  theme('whitegown', '婚礼仪式', '女士', '白纱教堂', '轻纱头纱，仪式光斑', 'art-whitegown.webp'),
  theme('newchinese', '婚礼仪式', '女士', '新中式婚礼', '秀禾改良，朱金配色', 'art-newchinese.webp'),
  theme('groomsuit', '婚礼仪式', '男士', '新郎礼服', '中式喜服或黑色礼服', 'art-groomsuit.webp'),
  theme('fairy', '仙气梦幻', '女士', '仙气梦幻', '薄纱蝶翼，柔光梦幻', 'art-fairy.webp'),
  theme('mermaid', '仙气梦幻', '女士', '人鱼梦境', '珠光鳞片，海边暮色', 'art-mermaid.webp'),
  theme('star', '仙气梦幻', '女士', '星河仙女', '银河纱裙，夜空星芒', 'art-star.webp'),
  theme('forest', '仙气梦幻', '女士', '森林精灵', '藤蔓花冠，林间丁达尔', 'art-forest.webp'),
  theme('ethnic', '民族风情', '女士', '民族风情', '织锦银饰，草原或古城', 'art-ethnic.webp'),
  theme('miao', '民族风情', '女士', '苗银盛装', '银冠织锦，山地寨子', 'art-miao.webp'),
  theme('tibet', '民族风情', '女士', '藏地红袍', '绛红藏装，高原金光', 'art-tibet.webp'),
  theme('street', '都市生活', '女士', '街角慢时光', '白裙咖啡店，城市生活感', 'art-street.webp'),
  theme('autumn', '都市生活', '女士', '深秋私语', '围巾落叶，暖色氛围', 'art-autumn.webp'),
  theme('night', '都市生活', '女士', '都市夜色', '霓虹雨夜，城市电影感', 'art-night.webp'),
  theme('film', '都市生活', '女士', '胶片私房', '窗边自然光，颗粒质感', 'art-film.webp'),
  theme('retro', '都市生活', '女士', '港风复古', '80 年代香港，胶片暖调', 'art-retro.webp'),
  theme('citygent', '都市生活', '男士', '都市型男', '风衣与皮鞋，黄昏街角', 'art-citygent.webp'),
  theme('luxe', '轻奢时尚', '女士', '轻奢写真', '设计师美学，有灵魂的高级感', 'art-luxe.webp'),
  theme('magazine', '轻奢时尚', '女士', '杂志封面', '时装大片，封面级光影', 'art-magazine.webp'),
  theme('noir', '轻奢时尚', '女士', '黑金夜宴', '黑色晚礼服，金属高光', 'art-noir.webp'),
  theme('tuxedo', '轻奢时尚', '男士', '黑礼服', '黑色晚礼服，宴会金光', 'art-tuxedo.webp'),
  theme('wei', '古风汉服', '男士', '魏晋风骨', '宽袍大袖，竹林清谈', 'art-ink.webp'),
  theme('song', '古风汉服', '女士', '宋制褙子', '褙子长裙，园林月门', 'art-hanfu.webp'),
  theme('dunhuang', '古风汉服', '女士', '敦煌飞天', '石窟壁画色，飘带华鬘', 'art-tang.webp'),
  theme('gardenwed', '婚礼仪式', '女士', '花园婚礼', '鲜花拱门，午后仪式光', 'art-whitegown.webp'),
  theme('redveil', '婚礼仪式', '女士', '红盖头', '红盖头秀禾，中式仪式感', 'art-wedding.webp'),
  theme('ice', '仙气梦幻', '女士', '冰雪女王', '冰蓝纱裙，雪晶光斑', 'art-fairy.webp'),
  theme('cloud', '仙气梦幻', '女士', '云端纱衣', '云海薄纱，高空白光', 'art-star.webp'),
  theme('dai', '民族风情', '女士', '傣族筒裙', '织锦筒裙，竹楼水乡', 'art-ethnic.webp'),
  theme('mongol', '民族风情', '男士', '蒙古袍', '长袍腰带，草原骏马虚化', 'art-tibet.webp'),
  theme('yi', '民族风情', '女士', '彝族盛装', '黑红织锦，山地火把虚化', 'art-miao.webp'),
  theme('bookstore', '都市生活', '男士', '独立书店', '风衣与书墙，窗边胶片感', 'art-film.webp'),
  theme('rooftopcity', '都市生活', '女士', '天台日落', '裙装天台，城市晚霞', 'art-night.webp'),
  theme('pearls', '轻奢时尚', '女士', '珍珠高定', '珍珠与缎面，珠宝大片光', 'art-luxe.webp'),
  theme('daisy', '森系清新', '女士', '雏菊草地', '白裙雏菊，午后阳光', 'art-blossom.webp'),
  theme('picnic', '森系清新', '女士', '野餐午后', '格子野餐垫，林荫软光', 'art-street.webp'),
  theme('greenhouse', '森系清新', '女士', '玻璃花房', '绿植花房，斑驳日光', 'art-blossom.webp'),
  theme('lake', '森系清新', '女士', '湖畔白裙', '白裙湖面，风起涟漪', 'art-lotus.webp'),
  theme('woodland', '森系清新', '男士', '林间针织', '粗针织，秋林小径', 'art-forest.webp'),
  theme('wuxia', '影视剧照', '男士', '江湖侠客', '青衫长剑，竹海侠气', 'art-ink.webp'),
  theme('palacedrama', '影视剧照', '女士', '宫斗剧照', '华贵宫装，殿内烛光', 'art-palace.webp'),
  theme('republican', '影视剧照', '女士', '民国月历', '旗袍烫发，月份牌光影', 'art-qipao.webp'),
  theme('spy', '影视剧照', '男士', '谍战风衣', '呢大衣礼帽，雨夜车站', 'art-noir.webp'),
  theme('heroine', '影视剧照', '女士', '女侠青锋', '劲装披风，崖边风起', 'art-forest.webp'),
  theme('cny', '节日节气', '女士', '新年红装', '新中式红装，灯笼年味', 'art-wedding.webp'),
  theme('lantern', '节日节气', '女士', '元宵花灯', '花灯长街，暖黄光晕', 'art-palace.webp'),
  theme('midautumn', '节日节气', '女士', '中秋桂花', '桂花月夜，纱裙团扇', 'art-blossom.webp'),
  theme('dragonboat', '节日节气', '男士', '端午艾草', '青衣艾草，江岸龙舟虚化', 'art-ink.webp'),
  theme('kimono', '日韩和风', '女士', '和服庭院', '振袖和服，枯山水庭院', 'art-qipao.webp'),
  theme('hanbok', '日韩和风', '女士', '韩服宫阙', '韩服宫墙，春日海棠', 'art-wedding.webp'),
  theme('tokyo', '日韩和风', '女士', '东京街拍', '日系层搭，下北泽街角', 'art-street.webp'),
  theme('seoul', '日韩和风', '女士', '首尔咖啡', '韩系简约，圣水洞咖啡店', 'art-luxe.webp'),
  theme('yukata', '日韩和风', '男士', '浴衣夏夜', '男士浴衣，祭典灯笼', 'art-night.webp'),
];

export const PORTRAIT_THEMES = THEMES;

const GENDER_FILTERS = ['全部', '男士', '女士'] as const;

function ThemeCard({ theme: item, selected, onToggle }: { theme: PortraitTheme; selected: boolean; onToggle: () => void }) {
  return <button type="button" className={`portrait-theme-card portrait-theme-card--${item.tone} ${selected ? 'is-selected' : ''}`} onClick={onToggle} aria-pressed={selected}>
    <span className="portrait-theme-card-art">
      <img src={item.image} alt="" loading="lazy" />
    </span>
    <span className="portrait-theme-card-copy">
      <span className="portrait-theme-card-name">{item.name}</span>
      <span className="portrait-theme-card-desc">{item.description}</span>
    </span>
    {selected && <span className="portrait-theme-card-check" aria-hidden="true"><Check /></span>}
  </button>;
}

function usePortraitThemeFilter() {
  const [category, setCategory] = useState<(typeof PORTRAIT_THEME_CATEGORIES)[number]>('全部');
  const [gender, setGender] = useState<(typeof GENDER_FILTERS)[number]>('全部');
  const filteredThemes = useMemo(() => PORTRAIT_THEMES.filter((item) => (
    (category === '全部' || item.category === category)
    && (gender === '全部' || item.gender === gender)
  )), [category, gender]);
  return { category, setCategory, gender, setGender, filteredThemes };
}

function ThemeFilters({ category, setCategory, gender, setGender }: {
  category: (typeof PORTRAIT_THEME_CATEGORIES)[number];
  setCategory: (value: (typeof PORTRAIT_THEME_CATEGORIES)[number]) => void;
  gender: (typeof GENDER_FILTERS)[number];
  setGender: (value: (typeof GENDER_FILTERS)[number]) => void;
}) {
  return <div className="portrait-theme-filters">
    <div className="portrait-theme-filter-row" role="group" aria-label="主题分类">
      {PORTRAIT_THEME_CATEGORIES.map((item) => <button type="button" className={category === item ? 'is-active' : ''} key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
    </div>
    <div className="portrait-theme-filter-row portrait-theme-filter-row--gender" role="group" aria-label="适用人群">
      {GENDER_FILTERS.map((item) => <button type="button" className={gender === item ? 'is-active' : ''} key={item} aria-pressed={gender === item} onClick={() => setGender(item)}>{item}</button>)}
    </div>
  </div>;
}

export function PortraitThemeLibrary({ selected, onChange }: { selected: string[]; onChange: (value: string[]) => void }) {
  const filter = usePortraitThemeFilter();
  const toggleTheme = (id: string) => onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  return <section className="portrait-theme-library" aria-label="写真主题库" data-testid="portrait-theme-library">
    <ThemeFilters {...filter} />
    <ul className="portrait-theme-grid" aria-label="写真主题选项">
      {filter.filteredThemes.map((item) => <li key={item.id}>
        <ThemeCard theme={item} selected={selected.includes(item.id)} onToggle={() => toggleTheme(item.id)} />
      </li>)}
    </ul>
  </section>;
}

type PortraitThemePickerProps = { selected: string[]; error?: string; onChange: (value: string[]) => void };

export function PortraitThemePicker({ selected, error, onChange }: PortraitThemePickerProps) {
  const selectedThemes = PORTRAIT_THEMES.filter((item) => selected.includes(item.id));
  const removeTheme = (id: string) => onChange(selected.filter((item) => item !== id));
  return <div className="portrait-theme-picker" data-testid="portrait-theme-picker" data-invalid={Boolean(error) || undefined}>
    <div className="source-tool-label">写真主题 <span className="portrait-required">*</span></div>
    <div className="portrait-theme-upload" role="group" aria-label="写真主题">
      {selectedThemes.length === 0 ? <div className="portrait-theme-upload-empty">
        <Palette aria-hidden="true" />
        <span>选择多个写真主题</span>
        <small>可一次选择多套主题，每套各出一张</small>
      </div> : <ul className="portrait-theme-upload-grid" aria-label="已选写真主题">
        {selectedThemes.map((item, index) => <li className="portrait-theme-upload-item" key={item.id}>
          <ImageUploadThumb
            className="portrait-theme-upload-thumb"
            item={{ id: item.id, name: item.name, url: item.image }}
            removeLabel={`移除 ${item.name}`}
            onRemove={removeTheme}
          />
          <span>图片 {index + 1}</span>
        </li>)}
      </ul>}
    </div>
    <p className="source-tool-help">从右侧主题库多选写真风格，或下方本地上传 / 素材库 / 手机传入风格参考图；每套各出一张。AI 按生活照还原面部，只换服装、场景与光影。</p>
  </div>;
}
