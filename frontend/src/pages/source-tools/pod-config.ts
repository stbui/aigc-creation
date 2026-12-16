import type { SourceFieldGroup, SourceUploadSlot } from './types';

/**
 * POD 工具的纯前端表单设计，不包含网络调用、图片处理或结果生成。
 * 源站表单无法可靠访问：字段、选项、默认值、范围及上传数量均未核实，
 * 仅根据各工具含义设计，不代表准确迁移，也不代表真实生产规格或服务能力。
 * 这里只导出配置，页面接入与执行逻辑由调用方另行完成。
 */
const options = (...labels: string[]) => labels.map((label) => ({ value: label, label }));

export const POD_CONFIG_OVERRIDES: Record<string, { uploads: SourceUploadSlot[]; groups: SourceFieldGroup[] }> = {
  'print-crop': {
    uploads: [
      { id: 'source', label: '待裁剪图案', description: '上传包含完整图案边缘的图片。', required: true, max: 1 },
    ],
    groups: [
      {
        id: 'crop', label: '裁剪模式', fields: [
          { id: 'mode', label: '裁剪方式', kind: 'select', options: options('按内容边界裁剪', '按固定比例裁剪', '按指定尺寸裁剪'), defaultValue: '按内容边界裁剪' },
          { id: 'ratio', label: '裁剪比例', kind: 'select', description: '仅固定比例裁剪时使用。', options: options('1:1', '3:4', '4:3', '2:3', '3:2'), defaultValue: '1:1' },
          { id: 'margin', label: '四周边距（像素）', kind: 'number', description: '内容边界与输出边缘之间的留白。', min: 0, max: 500, step: 1, defaultValue: 20 },
        ],
      },
      {
        id: 'size', label: '输出尺寸', fields: [
          { id: 'width', label: '宽度（像素）', kind: 'number', description: '仅指定尺寸裁剪时使用，不拉伸图案。', min: 64, max: 12000, step: 1, defaultValue: 2048 },
          { id: 'height', label: '高度（像素）', kind: 'number', description: '仅指定尺寸裁剪时使用。', min: 64, max: 12000, step: 1, defaultValue: 2048 },
          { id: 'anchor', label: '裁剪对齐', kind: 'select', options: options('居中', '靠上', '靠下', '靠左', '靠右'), defaultValue: '居中' },
          { id: 'preserve-transparency', label: '保留原图透明区域', kind: 'toggle', defaultValue: true },
        ],
      },
    ],
  },
  'pattern-extract': {
    uploads: [
      { id: 'source', label: '印花实拍图', description: '上传能看清印花细节的服装或商品图。', required: true, max: 1 },
    ],
    groups: [
      {
        id: 'extraction', label: '提取对象', fields: [
          { id: 'target', label: '印花位置描述', kind: 'text', description: '例：胸前的花卉图案，不含周围文字。', required: true, maxLength: 200, defaultValue: '' },
          { id: 'scope', label: '提取范围', kind: 'select', options: options('完整印花', '单个图案元素', '图案与文字'), defaultValue: '完整印花' },
          { id: 'background', label: '输出底色', kind: 'select', options: options('透明底', '白底', '保留印花底色'), defaultValue: '透明底' },
        ],
      },
      {
        id: 'restoration', label: '印花还原', fields: [
          { id: 'remove-fabric', label: '去除面料纹理', kind: 'toggle', defaultValue: true },
          { id: 'flatten-folds', label: '校平褶皱变形', kind: 'toggle', defaultValue: true },
          { id: 'restore-missing', label: '补全遮挡区域', kind: 'toggle', description: '补全属于设计推断，不代表原始图案。', defaultValue: false },
          { id: 'color', label: '颜色处理', kind: 'select', options: options('保留实拍颜色', '减弱光影偏色', '转为单色图案'), defaultValue: '保留实拍颜色' },
        ],
      },
    ],
  },
  'allover-extract': {
    uploads: [
      { id: 'source', label: '满印面料图', description: '选择重复纹样清晰、遮挡较少的区域。', required: true, max: 1 },
      { id: 'detail', label: '纹样细节参考', description: '补充同款面料的局部细节。', max: 2 },
    ],
    groups: [
      {
        id: 'surface', label: '满印纹样提取', fields: [
          { id: 'area', label: '取样区域', kind: 'select', options: options('整幅可见面料', '中央平整区域', '按描述选择区域'), defaultValue: '中央平整区域' },
          { id: 'region-description', label: '区域描述', kind: 'text', description: '按描述选区时填写位置和边界。', maxLength: 200, defaultValue: '' },
          { id: 'unit', label: '提取内容', kind: 'select', options: options('完整重复单元', '连续面料纹样'), defaultValue: '完整重复单元' },
          { id: 'correct-perspective', label: '校正透视与褶皱', kind: 'toggle', defaultValue: true },
        ],
      },
      {
        id: 'tile', label: '底色与密度', fields: [
          { id: 'background', label: '纹样底色', kind: 'select', options: options('保留面料底色', '透明底', '白底'), defaultValue: '保留面料底色' },
          { id: 'density', label: '纹样密度', kind: 'select', options: options('保持原密度', '稀疏排列', '紧密排列'), defaultValue: '保持原密度' },
          { id: 'repair-seams', label: '整理重复单元边缘', kind: 'toggle', defaultValue: true },
        ],
      },
    ],
  },
  'material-bond': {
    uploads: [
      { id: 'base', label: '主体素材', description: '作为画面主体，保留其构图关系。', required: true, max: 1 },
      { id: 'elements', label: '粘合元素', description: '上传需要组合到主体中的图案素材。', required: true, max: 6 },
    ],
    groups: [
      {
        id: 'composition', label: '素材组合', fields: [
          { id: 'layout', label: '组合方式', kind: 'select', options: options('中心叠放', '左右并置', '上下组合', '自由拼贴'), defaultValue: '中心叠放' },
          { id: 'hierarchy', label: '视觉层级', kind: 'select', options: options('主体优先', '元素等权', '粘合元素优先'), defaultValue: '主体优先' },
          { id: 'scale', label: '粘合元素大小（%）', kind: 'number', description: '相对主体画布宽度。', min: 5, max: 100, step: 1, defaultValue: 40 },
          { id: 'overlap', label: '允许元素相互重叠', kind: 'toggle', defaultValue: true },
        ],
      },
      {
        id: 'integration', label: '衔接处理', fields: [
          { id: 'edge', label: '衔接边缘', kind: 'select', options: options('保留剪贴边缘', '柔和融合', '描边分隔'), defaultValue: '柔和融合' },
          { id: 'unify-color', label: '统一素材色调', kind: 'toggle', defaultValue: false },
          { id: 'instructions', label: '组合说明', kind: 'text', description: '说明各素材的位置和前后关系。', maxLength: 300, defaultValue: '' },
        ],
      },
    ],
  },
  'seamless-pattern': {
    uploads: [
      { id: 'motifs', label: '重复图案元素', description: '上传用于铺排的独立图案。', required: true, max: 6 },
    ],
    groups: [
      {
        id: 'repeat', label: '连续排列', fields: [
          { id: 'arrangement', label: '排列方式', kind: 'select', options: options('直排平铺', '半落错位', '砖形错位', '镜像交替', '自由散点'), defaultValue: '直排平铺' },
          { id: 'spacing', label: '元素间距（像素）', kind: 'number', min: 0, max: 500, step: 1, defaultValue: 40 },
          { id: 'rotation', label: '元素朝向', kind: 'select', options: options('保持原方向', '交替旋转', '随机旋转'), defaultValue: '保持原方向' },
          { id: 'background', label: '底色方案', kind: 'select', options: options('透明底', '白底', '保留素材底色'), defaultValue: '透明底' },
        ],
      },
      {
        id: 'repeat-unit', label: '循环单元', fields: [
          { id: 'tile-size', label: '单元尺寸', kind: 'select', options: options('1024 × 1024 像素', '2048 × 2048 像素', '4096 × 4096 像素'), defaultValue: '2048 × 2048 像素' },
          { id: 'edge-match', label: '整理四边衔接', kind: 'toggle', defaultValue: true },
          { id: 'preview', label: '铺排预览', kind: 'select', options: options('3 × 3 单元', '5 × 5 单元'), defaultValue: '3 × 3 单元' },
        ],
      },
    ],
  },
  'print-design': {
    uploads: [
      { id: 'reference', label: '印花灵感参考', description: '可选上传题材、笔触或配色参考。', max: 3 },
    ],
    groups: [
      {
        id: 'brief', label: '印花创意', fields: [
          { id: 'theme', label: '图案主题', kind: 'text', description: '描述主体、装饰元素和希望表达的内容。', required: true, maxLength: 500, defaultValue: '' },
          { id: 'technique', label: '表现手法', kind: 'select', options: options('手绘插画', '水彩晕染', '几何构成', '复古版画', '线条勾勒'), defaultValue: '手绘插画' },
          { id: 'palette', label: '配色描述', kind: 'text', description: '例：低饱和蓝绿，少量暖黄点缀。', maxLength: 150, defaultValue: '' },
        ],
      },
      {
        id: 'application', label: '应用方式', fields: [
          { id: 'layout', label: '印花布局', kind: 'select', options: options('单幅定位印花', '满版连续纹样', '边框装饰纹样'), defaultValue: '单幅定位印花' },
          { id: 'carrier', label: '承印品类', kind: 'select', options: options('服装', '箱包', '家纺', '纸品', '杯具'), defaultValue: '服装' },
          { id: 'exclude', label: '不包含的元素', kind: 'text', maxLength: 200, defaultValue: '' },
        ],
      },
    ],
  },
  'skin-design': {
    uploads: [
      { id: 'product', label: '产品外观图', description: '上传需要覆盖外观图案的产品。', required: true, max: 1 },
      { id: 'reference', label: '皮肤图案参考', description: '可选上传外观图案或色彩参考。', max: 2 },
    ],
    groups: [
      {
        id: 'skin', label: '产品皮肤', fields: [
          { id: 'product-type', label: '产品类别', kind: 'select', options: options('手机壳', '笔记本贴膜', '杯身', '箱包表面', '其他产品'), defaultValue: '手机壳' },
          { id: 'coverage', label: '覆盖区域', kind: 'select', options: options('正面主展示区', '背面', '整面包覆', '按描述指定'), defaultValue: '正面主展示区' },
          { id: 'design', label: '外观设计要求', kind: 'text', required: true, maxLength: 400, defaultValue: '' },
          { id: 'keep-openings', label: '避开孔位与功能部件', kind: 'toggle', defaultValue: true },
        ],
      },
      {
        id: 'surface', label: '表面表现', fields: [
          { id: 'finish', label: '表面质感', kind: 'select', options: options('保留产品原质感', '哑光', '亮面', '磨砂'), defaultValue: '保留产品原质感' },
          { id: 'edge-wrap', label: '图案延伸到边缘', kind: 'toggle', defaultValue: false },
        ],
      },
    ],
  },
  'fulfillment-art': {
    uploads: [
      { id: 'artwork', label: '生产图案原稿', description: '上传准备排版到生产画布的图案。', required: true, max: 1 },
      { id: 'template', label: '生产模板参考', description: '可选上传标有裁切区与安全区的图片。', max: 1 },
    ],
    groups: [
      {
        id: 'production', label: '生产画布', description: '规格需与履约方确认，本页不预设厂商标准。', fields: [
          { id: 'width', label: '成品宽度（毫米）', kind: 'number', required: true, min: 10, max: 2000, step: 1, defaultValue: 300 },
          { id: 'height', label: '成品高度（毫米）', kind: 'number', required: true, min: 10, max: 2000, step: 1, defaultValue: 400 },
          { id: 'dpi', label: '印刷分辨率（DPI）', kind: 'select', options: options('150', '300', '600'), defaultValue: '300' },
          { id: 'bleed', label: '四边出血（毫米）', kind: 'number', min: 0, max: 30, step: 0.5, defaultValue: 3 },
        ],
      },
      {
        id: 'delivery', label: '文件交付', fields: [
          { id: 'placement', label: '原稿适配', kind: 'select', options: options('完整放入安全区', '铺满画布并裁切'), defaultValue: '完整放入安全区' },
          { id: 'background', label: '文件底色', kind: 'select', options: options('透明底', '白底', '保留原稿底色'), defaultValue: '透明底' },
          { id: 'notes', label: '履约方特殊要求', kind: 'text', maxLength: 300, defaultValue: '' },
        ],
      },
    ],
  },
  'image-variant': {
    uploads: [
      { id: 'source', label: '原始图案', description: '上传需要扩展设计方向的原稿。', required: true, max: 1 },
    ],
    groups: [
      {
        id: 'variation', label: '裂变方向', fields: [
          { id: 'directions', label: '变化维度', kind: 'multi', options: options('配色', '元素组合', '疏密关系', '构图', '装饰细节'), defaultValue: ['配色'] },
          { id: 'strength', label: '变化幅度', kind: 'select', options: options('小幅调整', '保留主题重新组合', '围绕主题自由延展'), defaultValue: '小幅调整' },
          { id: 'locked', label: '必须保留的内容', kind: 'text', description: '说明不可改动的主体、文字或视觉特征。', maxLength: 240, defaultValue: '' },
          { id: 'avoid', label: '排除方向', kind: 'text', maxLength: 200, defaultValue: '' },
        ],
      },
    ],
  },
  'style-transfer': {
    uploads: [
      { id: 'source', label: '原图', description: '上传需要转绘的图案或图片。', required: true, max: 1 },
      { id: 'reference', label: '转绘风格参考', description: '选择参考图风格时使用。', max: 1 },
    ],
    groups: [
      {
        id: 'rendering', label: '转绘笔触', fields: [
          { id: 'style', label: '目标画法', kind: 'select', options: options('水彩', '油画', '木刻版画', '铅笔素描', '扁平插画', '参考图风格'), defaultValue: '水彩' },
          { id: 'strength', label: '风格强度（%）', kind: 'number', min: 0, max: 100, step: 5, defaultValue: 60 },
          { id: 'preserve-shape', label: '保留主体轮廓', kind: 'toggle', defaultValue: true },
          { id: 'color-source', label: '配色来源', kind: 'select', options: options('沿用原图', '跟随目标画法', '跟随参考图'), defaultValue: '沿用原图' },
          { id: 'texture', label: '笔触纹理', kind: 'select', options: options('细腻平滑', '自然笔触', '明显肌理'), defaultValue: '自然笔触' },
        ],
      },
    ],
  },
  'local-replace': {
    uploads: [
      { id: 'source', label: '待修改图片', description: '上传需要替换局部内容的图片。', required: true, max: 1 },
      { id: 'reference', label: '替换素材参考', description: '可选上传局部替换内容的参考图。', max: 1 },
    ],
    groups: [
      {
        id: 'region', label: '局部编辑', fields: [
          { id: 'region', label: '替换区域描述', kind: 'text', description: '例：画面左下角的红色花朵。', required: true, maxLength: 200, defaultValue: '' },
          { id: 'replacement', label: '替换成什么', kind: 'text', required: true, maxLength: 300, defaultValue: '' },
          { id: 'boundary', label: '区域衔接', kind: 'select', options: options('自然过渡', '清晰边界', '保留原始轮廓'), defaultValue: '自然过渡' },
          { id: 'lock-outside', label: '保留区域外内容', kind: 'toggle', defaultValue: true },
          { id: 'match-light', label: '匹配原图光影', kind: 'toggle', defaultValue: true },
        ],
      },
    ],
  },
  'print-mockup': {
    uploads: [
      { id: 'artwork', label: '印花设计稿', description: '上传要展示在商品上的图案。', required: true, max: 1 },
      { id: 'product', label: '承印商品图', description: '上传空白商品或展示载体。', required: true, max: 1 },
    ],
    groups: [
      {
        id: 'printing', label: '印花展示', fields: [
          { id: 'placement', label: '印花位置', kind: 'select', options: options('正面居中', '背面居中', '局部定位', '满版覆盖'), defaultValue: '正面居中' },
          { id: 'position-note', label: '局部位置描述', kind: 'text', description: '局部定位时说明图案所在位置。', maxLength: 150, defaultValue: '' },
          { id: 'scale', label: '图案宽度占比（%）', kind: 'number', description: '相对商品可见展示区域。', min: 5, max: 100, step: 1, defaultValue: 50 },
          { id: 'process', label: '印花工艺表现', kind: 'select', options: options('平面印花', '刺绣质感', '热转印质感', '浮雕压印'), defaultValue: '平面印花' },
        ],
      },
      {
        id: 'fit', label: '贴合效果', fields: [
          { id: 'follow-folds', label: '随商品褶皱变形', kind: 'toggle', defaultValue: true },
          { id: 'retain-texture', label: '透出承印材质纹理', kind: 'toggle', defaultValue: true },
        ],
      },
    ],
  },
  'smart-cutout': {
    uploads: [
      { id: 'source', label: '待抠图素材', description: '上传需要分离主体与背景的图片。', required: true, max: 6 },
    ],
    groups: [
      {
        id: 'matting', label: '主体分离', fields: [
          { id: 'subject', label: '主体类型', kind: 'select', options: options('自动识别', '印花图案', '服饰商品', '人物', '毛绒物品', '透明物品'), defaultValue: '自动识别' },
          { id: 'edge', label: '边缘处理', kind: 'select', options: options('自然边缘', '发丝与绒毛细化', '硬边轮廓'), defaultValue: '自然边缘' },
          { id: 'keep-shadow', label: '保留主体投影', kind: 'toggle', defaultValue: false },
          { id: 'background', label: '输出背景', kind: 'select', options: options('透明底', '白底', '浅灰底'), defaultValue: '透明底' },
          { id: 'trim', label: '裁去四周多余空白', kind: 'toggle', defaultValue: false },
        ],
      },
    ],
  },
  'product-main': {
    uploads: [
      { id: 'product', label: '商品图片', description: '上传同一商品的外观与细节图。', required: true, max: 4 },
    ],
    groups: [
      {
        id: 'main', label: '商品主图', fields: [
          { id: 'background', label: '主图背景', kind: 'select', options: options('纯白背景', '浅灰棚拍', '柔和渐变', '按描述布置'), defaultValue: '纯白背景' },
          { id: 'composition', label: '主体构图', kind: 'select', options: options('正面居中', '斜侧展示', '俯拍平铺', '细节特写'), defaultValue: '正面居中' },
          { id: 'occupancy', label: '主体占画比例（%）', kind: 'number', min: 30, max: 95, step: 1, defaultValue: 75 },
          { id: 'ratio', label: '主图比例', kind: 'select', options: options('1:1', '3:4', '4:5'), defaultValue: '1:1' },
        ],
      },
      {
        id: 'selling', label: '展示重点', fields: [
          { id: 'features', label: '突出内容', kind: 'multi', options: options('图案细节', '材质纹理', '商品轮廓', '工艺细节'), defaultValue: ['图案细节'] },
          { id: 'copy', label: '画面文案', kind: 'text', description: '留空表示不添加文字。', maxLength: 80, defaultValue: '' },
        ],
      },
    ],
  },
  'targeted-replace': {
    uploads: [
      { id: 'source', label: '待替换商品图', description: '上传包含目标元素的原始图片。', required: true, max: 1 },
      { id: 'target', label: '目标元素参考', description: '上传希望替换进去的图案或商品部件。', required: true, max: 1 },
    ],
    groups: [
      {
        id: 'target', label: '定向匹配', fields: [
          { id: 'object', label: '匹配对象', kind: 'select', options: options('印花图案', '商品颜色', '面料纹理', '装饰配件'), defaultValue: '印花图案' },
          { id: 'source-description', label: '原对象描述', kind: 'text', description: '说明要匹配和替换的原始元素。', required: true, maxLength: 200, defaultValue: '' },
          { id: 'scope', label: '替换范围', kind: 'select', options: options('只替换指定对象', '替换全部同类对象'), defaultValue: '只替换指定对象' },
          { id: 'matching', label: '参考匹配方式', kind: 'select', options: options('尽量还原参考', '适配原图透视', '只借鉴颜色与纹理'), defaultValue: '适配原图透视' },
          { id: 'preserve-structure', label: '保持商品结构与轮廓', kind: 'toggle', defaultValue: true },
        ],
      },
    ],
  },
  'product-size': {
    uploads: [
      { id: 'product', label: '商品正视图', description: '上传边缘清楚、透视较小的商品图。', required: true, max: 1 },
    ],
    groups: [
      {
        id: 'measurements', label: '实测尺寸', description: '请填写实测数据，不从图片猜测真实尺寸。', fields: [
          { id: 'unit', label: '标注单位', kind: 'select', options: options('厘米', '毫米', '英寸'), defaultValue: '厘米' },
          { id: 'dimensions', label: '尺寸数据', kind: 'text', description: '例：长 30，宽 20，高 12。单位使用上方选择。', required: true, maxLength: 300, defaultValue: '' },
          { id: 'tolerance', label: '测量说明', kind: 'text', description: '填写测量方式或实际允许误差。', maxLength: 150, defaultValue: '' },
        ],
      },
      {
        id: 'annotation', label: '尺寸标注', fields: [
          { id: 'layout', label: '引线布局', kind: 'select', options: options('图外双向箭头', '图内尺寸引线', '侧边尺寸列表'), defaultValue: '图外双向箭头' },
          { id: 'background', label: '信息图底色', kind: 'select', options: options('白底', '浅灰底', '保留原背景'), defaultValue: '白底' },
          { id: 'title', label: '尺寸图标题', kind: 'text', maxLength: 40, defaultValue: '商品尺寸' },
        ],
      },
    ],
  },
  'scene-image': {
    uploads: [
      { id: 'product', label: '商品主体图', description: '上传要放入使用场景的商品。', required: true, max: 1 },
      { id: 'scene', label: '场景参考图', description: '可选提供空间布局或布光参考。', max: 2 },
    ],
    groups: [
      {
        id: 'scene', label: '使用场景', fields: [
          { id: 'space', label: '场景空间', kind: 'select', options: options('居家客厅', '卧室', '办公桌面', '咖啡馆', '户外休闲', '自定义场景'), defaultValue: '居家客厅' },
          { id: 'description', label: '场景描述', kind: 'text', description: '描述商品的使用方式和周围陈设。', maxLength: 350, defaultValue: '' },
          { id: 'lighting', label: '场景光线', kind: 'select', options: options('清晨自然光', '午后柔光', '室内暖光', '阴天漫射光'), defaultValue: '午后柔光' },
          { id: 'props', label: '道具密度', kind: 'select', options: options('无额外道具', '少量点缀', '丰富生活陈设'), defaultValue: '少量点缀' },
        ],
      },
      {
        id: 'camera', label: '画面构图', fields: [
          { id: 'view', label: '镜头视角', kind: 'select', options: options('平视', '轻俯视', '顶部俯拍', '局部近景'), defaultValue: '轻俯视' },
          { id: 'negative-space', label: '文案留白', kind: 'select', options: options('不预留', '左侧', '右侧', '顶部'), defaultValue: '不预留' },
          { id: 'preserve-product', label: '保留商品图案与结构', kind: 'toggle', defaultValue: true },
        ],
      },
    ],
  },
  'pod-title': {
    uploads: [
      { id: 'product', label: '商品与印花图片', description: '上传用于整理商品标题的图片。', required: true, max: 3 },
    ],
    groups: [
      {
        id: 'title-rules', label: '标题规则', fields: [
          { id: 'language', label: '标题语言', kind: 'select', options: options('中文', '英文', '德文', '法文', '日文'), defaultValue: '中文' },
          { id: 'category', label: '商品品类', kind: 'text', description: '例：印花 T 恤、马克杯、帆布袋。', required: true, maxLength: 80, defaultValue: '' },
          { id: 'emphasis', label: '信息重点', kind: 'multi', options: options('图案主题', '商品类型', '适用人群', '使用场景', '节日礼赠'), defaultValue: ['图案主题', '商品类型'] },
          { id: 'title-length', label: '标题字数上限', kind: 'number', min: 20, max: 200, step: 1, defaultValue: 80 },
        ],
      },
      {
        id: 'title-content', label: '内容约束', fields: [
          { id: 'required-words', label: '需要包含的词', kind: 'text', maxLength: 180, defaultValue: '' },
          { id: 'excluded-words', label: '需要排除的词', kind: 'text', maxLength: 180, defaultValue: '' },
          { id: 'facts', label: '已确认的商品信息', kind: 'text', description: '补充实际材质、工艺等信息，不凭图片推断。', maxLength: 300, defaultValue: '' },
        ],
      },
    ],
  },
  'print-ip-check': {
    uploads: [
      { id: 'artwork', label: '待复核印花', description: '上传计划使用或销售的印花图案。', required: true, max: 3 },
      { id: 'reference', label: '对比参考图', description: '可选上传已知相似作品用于对比。', max: 3 },
    ],
    groups: [
      {
        id: 'scope', label: '复核范围', description: '风险提示不构成授权证明或法律结论。', fields: [
          { id: 'focus', label: '关注内容', kind: 'multi', options: options('图案视觉相似性', '角色形象', '文字与标语', '构图与纹样'), defaultValue: ['图案视觉相似性', '角色形象'] },
          { id: 'market', label: '计划销售地区', kind: 'select', options: options('中国大陆', '美国', '欧盟', '英国', '日本', '其他地区'), defaultValue: '中国大陆' },
          { id: 'usage', label: '使用方式', kind: 'select', options: options('实体商品印制', '数字图案销售', '商品宣传展示'), defaultValue: '实体商品印制' },
        ],
      },
      {
        id: 'provenance', label: '来源与授权', fields: [
          { id: 'source-type', label: '图案来源', kind: 'select', options: options('自行创作', '已获授权', '购买素材', '生成式设计', '来源待确认'), defaultValue: '来源待确认' },
          { id: 'license', label: '授权与来源说明', kind: 'text', description: '填写授权范围、使用期限或原始出处。', maxLength: 500, defaultValue: '' },
          { id: 'known-concern', label: '重点疑虑', kind: 'text', description: '说明担心相似的作品或具体图案元素。', maxLength: 250, defaultValue: '' },
        ],
      },
    ],
  },
};
