import type { SourceField, SourceFieldGroup, SourceToolFields, SourceUploadSlot } from './types';

// 字段与选项来自源站只读表单观察；不复制示例图片、模型商品或计费数据。
const options = (labels: string[]) => labels.map((label) => ({ value: label, label }));
const pick = (id: string, label: string, labels: string[], selected = labels[0]): SourceField => ({
  id, label, kind: 'select', options: options(labels), defaultValue: selected,
});
const many = (id: string, label: string, labels: string[], selected: string[] = []): SourceField => ({
  id, label, kind: 'multi', options: options(labels), defaultValue: selected, required: true,
});
const note = (id: string, label: string, description = '', required = false, maxLength = 500): SourceField => ({
  id, label, kind: 'text', defaultValue: '', description, required, maxLength,
});
const group = (label: string, fields: SourceField[]): SourceFieldGroup[] => [{ id: 'operation', label, fields }];
const upload = (max: number, label = '上传图片', required = true, id = 'source'): SourceUploadSlot => ({ id, label, required, max });

export const IMAGE_CONFIG_OVERRIDES: Record<string, SourceToolFields> = {
  'ai-edit': {
    uploads: [upload(10)],
    groups: group('修改指令', [
      pick('quickPlay', '快捷玩法', ['自定义', '换背景', '改颜色', '换风格', '去杂物', '变清晰', '合成（2+）', '替换（2+）', '换装（2+）', '换脸（2+）', '放场景（2+）', '仿风格（2+）']),
      note('brief', '修改指令', '说明保留的主体、需要修改的内容与期望效果。', true),
    ]),
  },
  'multi-image-fusion': {
    uploads: [{ ...upload(8, '商品或设计素材'), min: 2 }],
    groups: group('融合设置', [
      pick('mode', '融合模式', ['多主体合成', '定向替换', '风格融合', '材质融合']),
      pick('strength', '融合强度', ['主体保真优先', '自然平衡', '创意重构'], '自然平衡'),
      note('brief', '融合说明', '按图1、图2的顺序说明每张素材的用途。', true),
    ]),
  },
  'photo-style-transfer': {
    uploads: [upload(8)],
    groups: group('风格设置', [
      pick('style', '目标风格', ['商业杂志', '电影胶片', '高级插画', '水彩绘本', '3D 渲染', '自定义']),
      pick('preserve', '内容保持', ['严格保主体', '主体与风格平衡', '风格优先']),
      { ...note('brief', '自定义风格说明', '描述媒介、色彩、光影、笔触和年代。', true), visibleWhen: { field: 'style', value: '自定义' } },
    ]),
  },
  'lineart-studio': {
    uploads: [upload(8)],
    groups: group('线稿与配色', [
      pick('mode', '处理方式', ['图片提取线稿', '线稿智能上色', '线稿净化']),
      pick('style', '线稿风格', ['清晰闭合线', '铅笔草图', '漫画墨线', '产品技术线稿']),
      note('brief', '配色 / 线稿要求', '上色时说明色板与材质；提线时说明要保留的细节。'),
    ]),
  },
  'product-explode': {
    uploads: [upload(3, '目标图')],
    groups: group('分解展示', [note('brief', '分解展示要求', '描述零部件的排列顺序、层级和需要保留的完整产品。')]),
  },
  'product-pile': {
    uploads: [upload(8, '产品图')],
    groups: group('堆品设置', [
      pick('stack', '堆叠方式', ['金字塔堆叠', '平铺俯拍', '货架陈列', '礼盒组合', '场景堆头', '整齐方阵']),
      pick('background', '背景', ['纯白背景', '柔和渐变', '原木台面', '生活场景']),
      note('brief', '补充要求', '例如主推商品、促销氛围和道具搭配。'),
    ]),
  },
  'pre-check': {
    uploads: [upload(8)],
    groups: [{ id: 'checks', label: '检测方向', description: '关注 AI 破绽、清晰度、主体完整、构图留白、字体、Logo 与 IP。', fields: [] }],
  },
  'ai-cutout': {
    uploads: [upload(100)],
    groups: group('抠图设置', [
      pick('mode', '抠图模式', ['通用自动', '印花抠图']),
      pick('edge', '边缘增强', ['不增强', '轻微', '强']),
      pick('crop', '抠图后裁切', ['不裁切', '裁切到主体']),
    ]),
  },
  'logo-design': {
    uploads: [upload(1, '参考图', false)],
    groups: group('品牌信息', [
      note('brand', '公司 / 品牌名称', '建议 2–8 个字。', true),
      note('slogan', '宣传语'),
      pick('industry', '行业', ['餐饮食品', '教育教培', 'IT科技', '金融商业', '服务生活', '美容美业', '政企机构', '服装时尚', '娱乐文化', '母婴亲子', '健身运动', '制造工业', '酒店旅游', '医疗健康', '宠物玩具']),
      pick('style', 'Logo 风格', ['卡通风', '线条风', '色块风', '像素风', '手绘风', '自定义']),
      note('brief', '元素与配色描述', '', false, 1000),
    ]),
  },
  'smart-layout': {
    uploads: [upload(8)],
    groups: group('版式设置', [
      many('layouts', '目标版式', ['1:1 方图', '4:5 竖图', '3:4 竖图', '16:9 横图', '9:16 竖屏'], ['1:1 方图', '4:5 竖图', '9:16 竖屏']),
      pick('safeArea', '安全区策略', ['按平台安全区', '核心内容居中', '自定义留白']),
      note('brief', '必须保留的层级', '例如主标题、商品、品牌标识和价格的优先顺序。'),
    ]),
  },
  'white-bg-pro': {
    uploads: [{ ...upload(20, '商品图'), description: '每张商品独立出图，不会合并到同一张成品。' }],
    groups: [{ id: 'batch', label: '批量方式', description: '整批共用配置，每张商品各输出一张白底图。', fields: [] }],
  },
  'id-photo': {
    uploads: [upload(1, '人像照')],
    groups: group('证件照规格', [
      pick('spec', '照片规格', ['一寸（25×35mm）', '二寸（35×49mm）', '小一寸（22×32mm）', '小二寸（35×45mm）', '护照（33×48mm）', '美签（51×51mm）']),
      pick('background', '底色', ['白底', '蓝底', '红底', '灰底']),
      note('brief', '补充要求', '例如正装、免冠、露耳、领带颜色。'),
    ]),
  },
  'hand-foot-repair': {
    uploads: [upload(1, '待修复图')],
    groups: group('修复要求', [note('brief', '额外描述', '可在素材编辑中标记问题区域；不标记时自动定位异常。', false, 2000)]),
  },
  'garment-repair': {
    uploads: [upload(1, '待修复图'), upload(1, '参考商品图', false, 'reference')],
    groups: group('修复设置', [
      pick('mode', '修复类型', ['款式修复', '细节修复']),
      pick('referenceType', '参考类型', ['平铺图', '人台/模特图']),
      note('brief', '额外描述', '参考图用于还原款式、比例与配色，不改变原图构图。', false, 2000),
    ]),
  },
  'shoe-repair': {
    uploads: [upload(1, '待修复图'), upload(1, '参考商品图', false, 'reference')],
    groups: group('修复要求', [note('brief', '额外描述', '可标记瑕疵区域，或上传同款参考还原鞋型、材质与配色。', false, 2000)]),
  },
  'lossless-resize': {
    uploads: [upload(6)],
    groups: group('画布尺寸', [
      pick('mode', '尺寸模式', ['原图比例', '自由比例', '预设尺寸']),
      { ...pick('preset', '预设比例', ['2:3', '3:4', '9:16', '1:1', '3:2', '4:3', '16:9', '自定义']), visibleWhen: { field: 'mode', value: '预设尺寸' } },
      { id: 'width', label: '画布宽度（px）', kind: 'number', defaultValue: 1000, min: 1, max: 8192, visibleWhen: { field: 'mode', value: '自由比例' } },
      { id: 'height', label: '画布高度（px）', kind: 'number', defaultValue: 1000, min: 1, max: 8192, visibleWhen: { field: 'mode', value: '自由比例' } },
    ]),
  },
  'text-retouch': {
    uploads: [upload(1, '原图')],
    groups: group('文字替换', [
      note('newText', '新文字', '在素材编辑中框选文字区域，框外内容保持不动。', true, 32),
      note('replacements', '原文 → 新文', '每行填写一条替换规则。'),
      pick('scope', '改字范围', ['自动识别全部文字', '只改指定文案', '翻译并改字'], '只改指定文案'),
      pick('layout', '排版适配', ['严格保持版式', '智能微调字号', '允许重新排版'], '智能微调字号'),
    ]),
  },
  'eraser-pen': {
    uploads: [upload(1)],
    groups: [{ id: 'mask', label: '涂抹范围', description: '在素材编辑中标记需要消除的区域。撤销与重新标记只影响本地选区。', fields: [] }],
  },
  'image-translate-pro': {
    uploads: [{ ...upload(5), description: '请上传同一产品的不同角度或细节图，不要混传不同类型商品。' }],
    groups: group('翻译设置', [many('languages', '目标语言', ['英语', '西班牙语', '葡萄牙语', '法语', '德语', '俄语', '简体中文', '日语', '韩语', '越南语', '印地语', '阿拉伯语'], ['英语'])]),
  },
  'profile-photo': {
    uploads: [upload(1, '人像照')],
    groups: group('职业形象', [
      // 专属交互见 ProfilePhotoWorkspace；此处保留同口径字段供目录与校验复用。
      many('frames', '构图', ['头肩特写', '半身', '全身'], ['半身']),
      many('bgs', '背景', ['棚拍灰底', '虚化办公室', '书架书房', '纯色背景'], ['棚拍灰底']),
      note('brief', '补充要求', '例如西装颜色、眼镜与表情。'),
      pick('ratio', '生成比例', ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '1:2', '2:1', '21:9'], '3:4'),
      pick('model', '出图模型', ['模型2.0', '模型2.5'], '模型2.0'),
      pick('resolution', '分辨率', ['1K', '2K', '4K'], '1K'),
    ]),
  },
  'art-portrait': {
    uploads: [
      { ...upload(1, '人像照'), description: '建议上传清晰、正面或轻微侧脸的生活照；支持 JPG、PNG、WebP，单张不超过 10MB。' },
      upload(1, '风格参考图', false, 'reference'),
    ],
    groups: [
      { id: 'portrait-composition', label: '', fields: [
        { ...pick('composition', '构图', ['头肩特写', '半身', '全身'], '半身'), display: 'tiles' },
      ] },
      { id: 'portrait-brief', label: '', fields: [
        { ...note('brief', '补充要求'), hint: '例如汉服颜色、妆造浓淡、要不要道具等（选填）。' },
      ] },
    ],
    portraitThemePicker: true,
  },
};
