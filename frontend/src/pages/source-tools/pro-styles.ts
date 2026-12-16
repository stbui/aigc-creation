/** 形象风格库与职业形象照表单选项，来自源站只读交互观察；本页只做本地配置校验。 */

export const PRO_STYLE_THUMB_BASE = 'https://img-oss.kkfapiao.com/pdftools/design/assets/pro-portrait/thumbs';

export type ProStyleGender = 'm' | 'f' | 'u';

export interface ProStyle {
  value: string;
  cat: string;
  gender: ProStyleGender;
  label: string;
  tag: string;
  thumb: string;
}

export const PRO_STYLE_CATEGORIES = [
  { key: 'all', label: '全部' },
  { key: 'formal', label: '正装商务' },
  { key: 'fashion', label: '时尚职场' },
  { key: 'avatar', label: '头像证件' },
  { key: 'industry', label: '行业形象' },
  { key: 'outdoor', label: '户外商务' },
  { key: 'campus', label: '求职校园' },
  { key: 'official', label: '政务形象' },
  { key: 'creative', label: '创意工种' },
] as const;

export const PRO_STYLE_GENDERS = [
  { key: 'all', label: '全部' },
  { key: 'm', label: '男士' },
  { key: 'f', label: '女士' },
] as const;

export const PRO_FRAMES = [
  { value: 'head', label: '头肩特写' },
  { value: 'half', label: '半身' },
  { value: 'full', label: '全身' },
] as const;

export const PRO_BACKGROUNDS = [
  { value: 'studio', label: '棚拍灰底' },
  { value: 'office', label: '虚化办公室' },
  { value: 'shelf', label: '书架书房' },
  { value: 'solid', label: '纯色背景' },
] as const;

export const PRO_RATIOS = [
  '1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '1:2', '2:1', '21:9',
] as const;

export type ProRatio = (typeof PRO_RATIOS)[number];
export type ProModelKey = 'm2' | 'm2.5';
export type ProResolution = '1K' | '2K' | '4K';

export const PRO_MODELS: ReadonlyArray<{ id: ProModelKey; label: string; badge?: string }> = [
  { id: 'm2', label: '模型2.0' },
  { id: 'm2.5', label: '模型2.5', badge: 'NEW' },
];

export const PRO_RESOLUTIONS: Record<ProModelKey, ReadonlyArray<{ id: ProResolution; points: number }>> = {
  m2: [{ id: '1K', points: 3 }, { id: '2K', points: 4 }, { id: '4K', points: 5 }],
  'm2.5': [{ id: '1K', points: 4 }, { id: '2K', points: 5 }, { id: '4K', points: 6 }],
};

export const PRO_QUANTITY_OPTIONS = Array.from({ length: 10 }, (_, index) => index + 1);

export const PRO_SAMPLES = [1, 2, 3, 4, 5, 6].map((index) => ({
  id: `sample-${index}`,
  name: `示例 ${index}`,
  url: `https://img-oss.kkfapiao.com/pdftools/design/assets/id-photo/sample/id-photo-${index}.${index === 6 ? 'png' : 'webp'}`,
}));

export const PRO_UPLOAD_TIPS = [
  '支持 JPG / PNG / WebP，单张不超过 10MB，最多 1 张',
  '建议上传五官清晰、光线均匀的正面生活照',
];

export const PRO_EXTRA_PLACEHOLDER = '如：西装颜色、要不要戴眼镜、表情更亲和等';

export const PRO_HELP_TEXT = '上传一张清晰的生活照，打开形象风格库勾选多套职场形象，每套各出一张。再选构图与背景，AI 保持面部不变，只换正装与场景。';

export const PRO_STYLE_HINT = '点击上方打开形象风格库，多选职场形象。也可上传风格参考图，每套各出一张。';

export const PRO_BG_REF_HINT = '风格参考图自带场景，不叠加背景选项。';

export const PRO_MODEL_TIP = '模型2.5 为较新版本，同一分辨率下每张多 1 积分。';

export const PRO_RESOLUTION_TIP = '分辨率越高，画面越清晰，生成时间也会稍长。每张所需积分随分辨率增加。';

export const PRO_MAX_REFS = 8;
export const PRO_MAX_OUTPUT = 30;
export const PRO_EXTRA_MAX_LENGTH = 500;

export const PRO_POSTER_STYLES = ['elite', 'ceo', 'intern'] as const;

function style(
  value: string,
  cat: string,
  gender: ProStyleGender,
  label: string,
  tag: string,
  thumb: string,
): ProStyle {
  return { value, cat, gender, label, tag, thumb: `${PRO_STYLE_THUMB_BASE}${thumb}` };
}

export const PRO_STYLES: ProStyle[] = [
  style('elite', 'formal', 'm', '商务精英', '藏青西装，信任感拉满', '/pro-elite.webp'),
  style('inkblack', 'formal', 'm', '墨黑西装', '无领带敞领，沉稳气场', '/pro-inkblack.webp'),
  style('mistblue', 'formal', 'm', '雾蓝西装', '雾霾蓝西装，干净利落', '/pro-mistblue.webp'),
  style('stonegrey', 'formal', 'm', '岩灰西装', '深灰西装，手扶袖口', '/pro-stonegrey.webp'),
  style('lawyer', 'formal', 'm', '律政精英', '细条纹西装，沉稳可信', '/pro-lawyer.webp'),
  style('finance', 'formal', 'm', '金融投行', '深灰三件套，都市玻璃幕墙', '/pro-finance.webp'),
  style('ivoryblazer', 'formal', 'f', '米白西装', '端庄亲和，通勤气质', '/pro-ivoryblazer.webp'),
  style('carbonblazer', 'formal', 'f', '炭黑西装', 'V 领西装，干练利落', '/pro-carbonblazer.webp'),
  style('ceo', 'formal', 'f', '总裁气场', '双排扣西装，落地窗天际线', '/pro-ceo.webp'),
  style('consultant', 'formal', 'f', '咨询顾问', '浅灰西装，会议室专业感', '/pro-consultant.webp'),
  style('darkhorse', 'fashion', 'f', '职场黑马', '冷艳利落，专业不失格', '/pro-darkhorse.webp'),
  style('blackgold', 'fashion', 'f', '黑金气场', '黑西装搭珠宝，贵气不张扬', '/pro-blackgold.webp'),
  style('almondblazer', 'fashion', 'f', '棕杏西装', '驼色西装，柔和高级', '/pro-almondblazer.webp'),
  style('vermilion', 'fashion', 'f', '朱红开运', '朱红西装，新年职场喜气', '/pro-vermilion.webp'),
  style('academy', 'fashion', 'f', '知性学院', '细框眼镜，针织与衬衫', '/pro-academy.webp'),
  style('silkbow', 'fashion', 'f', '丝绒领结', '领结衬衫，亲和干练', '/pro-silkbow.webp'),
  style('bright', 'fashion', 'f', '亮色职场', '橙色/彩色西装，干练有亲和力', '/pro-bright.webp'),
  style('beige', 'fashion', 'f', '燕麦通勤', '米色针织，日系职场松弛感', '/pro-beige.webp'),
  style('wine', 'fashion', 'f', '酒红气场', '酒红丝绒西装，晚宴级职场', '/pro-wine.webp'),
  style('intern', 'fashion', 'f', '清新新人', '牛津纺衬衫，第一份工作的温度', '/pro-intern.webp'),
  style('smartcasual', 'fashion', 'm', '智慧休闲', '西装外套 + 高领，从容专业', '/pro-smartcasual.webp'),
  style('navyopen', 'fashion', 'm', '藏青敞领', '藏青西装不打领带', '/pro-navyopen.webp'),
  style('rollshirt', 'fashion', 'm', '卷袖衬衫', '白衬衫卷袖，亲和务实', '/pro-rollshirt.webp'),
  style('knitcasual', 'fashion', 'm', '休闲亲和', '针织开衫，温和可信', '/pro-knitcasual.webp'),
  style('linkedin', 'avatar', 'u', '领英头像', '干净棚拍，适合简历与名片', '/pro-linkedin.webp'),
  style('white', 'avatar', 'm', '白衬衫极简', '高调白光，干净证件头像', '/pro-white.webp'),
  style('studio', 'avatar', 'f', '棚拍证件形象', '经典棚灯，适合官网与工牌', '/pro-studio.webp'),
  style('doctor', 'industry', 'f', '医护专业', '白大褂，医院柔光', '/pro-doctor.webp'),
  style('cabincrew', 'industry', 'f', '空乘形象', '制服领巾，机场大厅虚化', '/pro-cabincrew.webp'),
  style('newscaster', 'industry', 'f', '出镜主持', '领夹麦，演播灯', '/pro-newscaster.webp'),
  style('speaker', 'industry', 'f', '演讲嘉宾', '领夹麦，舞台聚光', '/pro-speaker.webp'),
  style('teacher', 'industry', 'm', '知性教师', '针织与眼镜，课堂虚化', '/pro-teacher.webp'),
  style('architect', 'industry', 'm', '建筑设计师', '黑高领，模型工作室', '/pro-architect.webp'),
  style('tech', 'industry', 'm', '科技极客', '西装搭连帽衫，创业办公', '/pro-tech.webp'),
  style('chefcoat', 'industry', 'm', '主厨白衣', '双排扣厨衣，后厨柔光', '/pro-chefcoat.webp'),
  style('coachfit', 'industry', 'm', '健身教练', '运动外套，训练馆虚化', '/pro-coachfit.webp'),
  style('navythree', 'formal', 'm', '藏青三件套', '马甲领带，投行气场', '/pro-navythree.webp'),
  style('pearlsuit', 'formal', 'f', '珍珠白西装', '珍珠扣西装，端庄从容', '/pro-ivoryblazer.webp'),
  style('linenoffice', 'fashion', 'f', '亚麻通勤', '亚麻套装，夏日职场松弛', '/pro-beige.webp'),
  style('denimsmart', 'fashion', 'm', '丹宁智慧休闲', '牛仔衬衫 + 西装裤', '/pro-smartcasual.webp'),
  style('navyhead', 'avatar', 'm', '藏青证件头', '藏青衬衫，干净证件头像', '/pro-white.webp'),
  style('softhead', 'avatar', 'f', '柔光证件头', '浅色上衣，柔光证件头像', '/pro-studio.webp'),
  style('realtor', 'industry', 'f', '房产顾问', '胸牌西装，样板间虚化', '/pro-consultant.webp'),
  style('scientist', 'industry', 'f', '科研白衣', '实验服，实验室柔光', '/pro-doctor.webp'),
  style('nurse', 'industry', 'f', '护理形象', '护士服，病房柔光', '/pro-doctor.webp'),
  style('photographer', 'industry', 'm', '摄影师', '机能背心，影棚灯具', '/pro-architect.webp'),
  style('dentist', 'industry', 'f', '口腔医生', '牙科白大褂，诊室虚化', '/pro-doctor.webp'),
  style('rooftop', 'outdoor', 'm', '天台展望', '风衣天台，城市天际线', '/pro-ceo.webp'),
  style('streetpro', 'outdoor', 'f', '街拍通勤', '风衣街角，都市通勤', '/pro-beige.webp'),
  style('cafepro', 'outdoor', 'f', '咖啡馆洽谈', '针织开衫，窗边洽谈', '/pro-intern.webp'),
  style('gardenpro', 'outdoor', 'f', '园林商务', '浅色西装，绿植庭院', '/pro-ivoryblazer.webp'),
  style('glasswalk', 'outdoor', 'm', '幕墙走廊', '玻璃连廊，都市商务', '/pro-finance.webp'),
  style('graduate', 'campus', 'f', '学士服', '学位帽袍，校园礼堂', '/pro-intern.webp'),
  style('mortar', 'campus', 'm', '学位袍', '学士服，校园银杏', '/pro-teacher.webp'),
  style('interview', 'campus', 'f', '面试套装', '浅灰套装，招聘会专业感', '/pro-consultant.webp'),
  style('thesis', 'campus', 'm', '答辩形象', '衬衫领带，讲台虚化', '/pro-academy.webp'),
  style('civil', 'official', 'm', '藏青公务', '藏青中山装式正装，庄重可信', '/pro-lawyer.webp'),
  style('podium', 'official', 'f', '发言台', '领夹麦，会议发言台', '/pro-speaker.webp'),
  style('press', 'official', 'm', '新闻发布', '深蓝西装，发布会背景板虚化', '/pro-newscaster.webp'),
  style('diplomat', 'official', 'f', '外交形象', '素雅套装，会客厅旗饰虚化', '/pro-ceo.webp'),
  style('artdirector', 'creative', 'f', '艺术总监', '设计感西装，画廊展墙', '/pro-blackgold.webp'),
  style('musicpro', 'creative', 'm', '音乐人', '黑高领，录音棚虚化', '/pro-smartcasual.webp'),
  style('writer', 'creative', 'f', '作家书房', '针织与书堆，窗光文字工作者', '/pro-academy.webp'),
  style('filmmaker', 'creative', 'm', '影像导演', '机能外套，监视器虚化', '/pro-architect.webp'),
];
