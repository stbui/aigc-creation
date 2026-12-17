import type { SchemaTool } from './schema-types';

/** 表单字段、选项与默认值提取自目标站只读页面；仅用于本地配置校验，不建单。 */
export const SCHEMA_TOOLS_IMAGE: Record<string, SchemaTool> = {
  "multi-image-fusion": {
    slug:"multi-image-fusion",
    title:"通用多图融合",
    help:"上传 2～8 张人物 / 商品 / 场景 / 材质素材，选择融合模式与强度，并按图1、图2 顺序说明每张图的用途与最终画面，AI 自然融合成一张完整画面。可先上传素材再点「AI 帮写」",
    uploads:[
    {"id":"u1","label":"上传商品 / 设计素材","required":true,"max":8,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"tb-fusion-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/multi-fusion/sample/mf-1.webp"},{"name":"tb-fusion-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/multi-fusion/sample/mf-2.webp"},{"name":"tb-fusion-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/multi-fusion/sample/mf-3.webp"},{"name":"tb-fusion-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/multi-fusion/sample/mf-4.webp"},{"name":"tb-fusion-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/multi-fusion/sample/mf-5.webp"},{"name":"tb-fusion-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/multi-fusion/sample/mf-6.png"}],"min":2}
    ],
    sections:[
  {
    id:"s1", title:"融合模式",
    fields:[
      {id:"multiimagefusion-f0",kind:"pills",label:"融合模式",required:true,defaultValue:"多主体合成",options:[{"label":"多主体合成"},{"label":"定向替换"},{"label":"风格融合"},{"label":"材质融合"}]},
    ],
  },
  {
    id:"s2", title:"融合强度",
    fields:[
      {id:"multiimagefusion-f1",kind:"pills",label:"融合强度",required:true,defaultValue:"自然平衡",options:[{"label":"主体保真优先"},{"label":"自然平衡"},{"label":"创意重构"}]},
    ],
  },
  {
    id:"s3", title:"融合说明", required:true,
    fields:[
      {id:"multiimagefusion-f2",kind:"textarea",label:"融合说明",required:true,defaultValue:"",placeholder:"请按图1、图2顺序说明每张图的用途与最终画面",maxLength:1600,aiWrite:"图1 为商品主体，图2 为场景参考：把图1 的商品自然融入图2 场景，保持图1 商品的形状、颜色与标识不变，光影与图2 一致。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "photo-style-transfer": {
    slug:"photo-style-transfer",
    title:"通用风格转换",
    help:"上传商品 / 人像 / 摄影 / 插画素材（最多 8 张），选择目标风格与内容保持程度，AI 把整张图转换成统一的视觉风格；选「自定义」时请在下方描述媒介、色彩、光影与笔触",
    uploads:[
    {"id":"u1","label":"上传图片","required":true,"max":8,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"tb-style-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/photo-style/sample/ps-1.webp"},{"name":"tb-style-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/photo-style/sample/ps-2.webp"},{"name":"tb-style-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/photo-style/sample/ps-3.webp"},{"name":"tb-style-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/photo-style/sample/ps-4.webp"},{"name":"tb-style-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/photo-style/sample/ps-5.webp"},{"name":"tb-style-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/photo-style/sample/ps-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"目标风格",
    fields:[
      {id:"photostyletransfer-f0",kind:"pills",label:"目标风格",defaultValue:"商业杂志",options:[{"label":"商业杂志"},{"label":"电影胶片"},{"label":"高级插画"},{"label":"水彩绘本"},{"label":"3D 渲染"},{"label":"自定义"}]},
    ],
  },
  {
    id:"s2", title:"内容保持",
    fields:[
      {id:"photostyletransfer-f1",kind:"pills",label:"内容保持",defaultValue:"严格保主体",options:[{"label":"严格保主体"},{"label":"主体与风格平衡"},{"label":"风格优先"}]},
    ],
  },
  {
    id:"s3", title:"自定义风格说明",
    fields:[
      {id:"photostyletransfer-f2",kind:"textarea",label:"自定义风格说明",defaultValue:"",placeholder:"可描述媒介、色彩、光影、笔触、年代与参考气质",maxLength:1600,aiWrite:"电影胶片质感，低饱和青橙色调，柔和颗粒，保留主体细节与构图。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "lineart-studio": {
    slug:"lineart-studio",
    title:"线稿提取与上色",
    help:"上传商品 / 设计素材（最多 8 张）。选「图片提取线稿」把图片转成线稿，选「线稿智能上色」为线稿填色（可在下方写色板与材质），选「线稿净化」去掉杂线与污点",
    uploads:[
    {"id":"u1","label":"上传商品 / 设计素材","required":true,"max":8,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"tb-line-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/lineart/sample/ls-1.webp"},{"name":"tb-line-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/lineart/sample/ls-2.webp"},{"name":"tb-line-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/lineart/sample/ls-3.webp"},{"name":"tb-line-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/lineart/sample/ls-4.webp"},{"name":"tb-line-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/lineart/sample/ls-5.webp"},{"name":"tb-line-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/lineart/sample/ls-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"处理方式",
    fields:[
      {id:"lineartstudio-f0",kind:"pills",label:"处理方式",required:true,defaultValue:"图片提取线稿",options:[{"label":"图片提取线稿"},{"label":"线稿智能上色"},{"label":"线稿净化"}]},
    ],
  },
  {
    id:"s2", title:"线稿风格",
    fields:[
      {id:"lineartstudio-f1",kind:"pills",label:"线稿风格",required:true,defaultValue:"清晰闭合线",options:[{"label":"清晰闭合线"},{"label":"铅笔草图"},{"label":"漫画墨线"},{"label":"产品技术线稿"}]},
    ],
  },
  {
    id:"s3", title:"配色 / 线稿要求",
    fields:[
      {id:"lineartstudio-f2",kind:"textarea",label:"配色 / 线稿要求",defaultValue:"",placeholder:"上色时填写色板与材质；提线时填写需要保留的细节",maxLength:1600,aiWrite:"线稿清晰闭合，线条粗细均匀；上色使用低饱和莫兰迪色板，保持产品结构不变。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "product-explode": {
    slug:"product-explode",
    title:"产品分解图",
    help:"上传产品图（最多 3 张），一键生成「整体 + 各零部件有序排列」的分解展示图。提示词自带默认、可自行修改",
    uploads:[
    {"id":"u1","label":"上传目标图片","required":true,"max":3,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"tb-explode-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-explode/sample/product-explode-1.webp"},{"name":"tb-explode-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-explode/sample/product-explode-2.webp"},{"name":"tb-explode-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-explode/sample/product-explode-3.webp"},{"name":"tb-explode-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-explode/sample/product-explode-4.webp"},{"name":"tb-explode-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-explode/sample/product-explode-5.webp"},{"name":"tb-explode-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-explode/sample/product-explode-6.webp"}]}
    ],
    sections:[
  {
    id:"s1", title:"提示词",
    fields:[
      {id:"productexplode-f0",kind:"textarea",label:"提示词",defaultValue:"用写实风格将图中的产品拆解成展示图，将完整的产品与分解后的零部件、装饰件（如有）有序排列，用黑色边框相框装裱，背景为简洁白底，突出产品拆解科普感，高精度写实，零部件按产品真实材质（金属、塑料、布料、木材、陶瓷等）还原质感与反光，标注文字清晰规整，模拟实物拍摄的光影层次。",placeholder:"描述你想要的分解效果…",maxLength:1000,restoreDefault:true},
    ],
  }
    ],
    outputs:{"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"4"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "product-pile": {
    slug:"product-pile",
    title:"商品堆品图",
    help:"上传多件商品图，选择堆叠方式（金字塔/平铺/货架/礼盒/堆头等）与背景，AI 把它们组合成统一光影、有促销陈列感的商品堆品图；每件商品本体保持真实不变",
    uploads:[
    {"id":"u1","label":"上传产品图","required":true,"max":8,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"tb-pile-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-pile/sample/product-pile-1.webp"},{"name":"tb-pile-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-pile/sample/product-pile-2.webp"},{"name":"tb-pile-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-pile/sample/product-pile-3.webp"},{"name":"tb-pile-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-pile/sample/product-pile-4.webp"},{"name":"tb-pile-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-pile/sample/product-pile-5.webp"},{"name":"tb-pile-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/product-pile/sample/product-pile-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"堆叠方式", required:true,
    fields:[
      {id:"productpile-f0",kind:"pills",label:"堆叠方式",required:true,defaultValue:"金字塔堆叠",options:[{"label":"金字塔堆叠"},{"label":"平铺俯拍"},{"label":"货架陈列"},{"label":"礼盒组合"},{"label":"场景堆头"},{"label":"整齐方阵"}]},
    ],
  },
  {
    id:"s2", title:"背景",
    fields:[
      {id:"productpile-f1",kind:"pills",label:"背景",defaultValue:"纯白背景",options:[{"label":"纯白背景"},{"label":"柔和渐变"},{"label":"原木台面"},{"label":"生活场景"}]},
    ],
  },
  {
    id:"s3", title:"补充要求",
    fields:[
      {id:"productpile-f2",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"如：突出主推品、加促销氛围、道具搭配等（选填）",maxLength:500,aiWrite:"主推商品放正中间，其余商品按大小错落堆叠；背景干净，光线柔和。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "pre-check": {
    slug:"pre-check",
    title:"投前检测",
    help:"上传商品图 / 主图，一键检测清晰度、主体完整、构图留白、合规风险与平台适配，投放前先自查，提升投放通过率与转化",
    uploads:[
    {"id":"u1","label":"上传图片","required":true,"max":8,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[]}
    ],
    sections:[

    ],
    outputs:{},
    actionLabel:"开始检测",
  },
  "ai-cutout": {
    slug:"ai-cutout",
    title:"AI 抠图",
    help:"专业级抠图：通用自动抠图（发丝级精度，复杂背景也能抠）、印花抠图（纺织印花与镂空图案专用）。支持批量，输出透明底 PNG",
    uploads:[
    {"id":"u1","label":"上传图片","required":true,"max":100,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[]}
    ],
    sections:[
  {
    id:"s1", title:"抠图模式", hint:"不只是背景移除，复杂背景也能抠。一键生成透明底图，满足发丝级精度需求。",
    fields:[
      {id:"aicutout-f0",kind:"tabs",label:"抠图模式",required:true,defaultValue:"通用自动",options:[{"label":"通用自动"},{"label":"印花抠图"}]},
    ],
  },
  {
    id:"s2", title:"边缘增强", hint:"增强会让边缘更锐利干净，但毛发、蕾丝这类细节可能被削掉，按图选。",
    fields:[
      {id:"aicutout-f1",kind:"pills",label:"边缘增强",required:true,defaultValue:"不增强",options:[{"label":"不增强"},{"label":"轻微"},{"label":"强"}]},
    ],
  },
  {
    id:"s3", title:"抠图后裁切", hint:"裁切到主体＝去掉透明底的多余留白，画布收紧到主体边界。",
    fields:[
      {id:"aicutout-f2",kind:"pills",label:"抠图后裁切",required:true,defaultValue:"不裁切",options:[{"label":"不裁切"},{"label":"裁切到主体"}]},
    ],
  }
    ],
    outputs:{},
    actionLabel:"开始抠图",
    submitCredit:"3 点数",
  },
  "logo-design": {
    slug:"logo-design",
    title:"设计 Logo",
    help:"填公司名称、所属行业，选一种风格（卡通 / 线条 / 色块 / 像素 / 手绘），再补一句元素与配色要求，一键生成可商用的原创品牌 Logo",
    uploads:[
    {"id":"u-logo-ref","label":"风格参考图","required":false,"max":1,"tips":["上传一张你喜欢的 Logo 风格参考图，仅借鉴风格，不照抄内容"],"samples":[],"description":"上传参考图作为 Logo 风格参考","visibleWhen":{"field":"Logo 风格","values":["自定义"]},"section":"Logo 风格"}
    ],
    sections:[
  {
    id:"s1", title:"公司 / 品牌名称", required:true, hint:"将作为 Logo 主体文字，建议 2–8 个字",
    fields:[
      {id:"logodesign-f0",kind:"text",label:"公司 / 品牌名称",required:true,defaultValue:"",placeholder:"输入公司或品牌名称"},
    ],
  },
  {
    id:"s2", title:"宣传语",
    fields:[
      {id:"logodesign-f1",kind:"text",label:"宣传语",defaultValue:"",placeholder:"一句话品牌主张，显示在名称下方（可留空）"},
    ],
  },
  {
    id:"s3", title:"所属行业", required:true,
    fields:[
      {id:"logodesign-f2",kind:"pills",label:"所属行业",required:true,options:[{"label":"餐饮·食品"},{"label":"教育·教培"},{"label":"IT·科技"},{"label":"金融·商业"},{"label":"服务·生活"},{"label":"美容·美业"},{"label":"政企·机构"},{"label":"服装·时尚"},{"label":"娱乐·文化"},{"label":"母婴·亲子"},{"label":"健身·运动"},{"label":"制造·工业"},{"label":"酒店·旅游"},{"label":"医疗·健康"},{"label":"宠物·玩具"}]},
    ],
  },
  {
    id:"s4", title:"Logo 风格", hint:"选一种风格，或上传参考图自定义",
    fields:[
      {id:"logodesign-f3",kind:"cards",label:"Logo 风格",required:true,defaultValue:"卡通风",options:[{"label":"卡通风","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/logo/style/cartoon.webp"},{"label":"线条风","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/logo/style/line.webp"},{"label":"色块风","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/logo/style/block.webp"},{"label":"像素风","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/logo/style/pixel.webp"},{"label":"手绘风","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/logo/style/hand.webp"},{"label":"自定义"}]},
    ],
  },
  {
    id:"s5", title:"元素与配色", hint:"补充想要的图形、颜色或风格，留空则由 AI 自由发挥",
    fields:[
      {id:"logodesign-f4",kind:"textarea",label:"元素与配色",defaultValue:"",placeholder:"想要的图形元素、配色与氛围，例如：一只展翅的蓝色小鸟，蓝白配色，简洁现代",maxLength:1000,aiWrite:"一只展翅的蓝色小鸟，蓝白配色，简洁现代，扁平矢量风格。",aiWriteNeedsUpload:false},
    ],
  }
    ],
    outputs:{"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "smart-layout": {
    slug:"smart-layout",
    title:"智能版式适配",
    help:"在不同尺寸间自动重排文字、商品和装饰元素",
    uploads:[
    {"id":"u1","label":"上传商品 / 设计素材","required":true,"max":8,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"tb-layout-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/smart-layout/sample/smart-layout-1.webp"},{"name":"tb-layout-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/smart-layout/sample/smart-layout-2.webp"},{"name":"tb-layout-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/smart-layout/sample/smart-layout-3.webp"},{"name":"tb-layout-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/smart-layout/sample/smart-layout-4.webp"},{"name":"tb-layout-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/smart-layout/sample/smart-layout-5.webp"},{"name":"tb-layout-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/smart-layout/sample/smart-layout-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"目标版式",
    fields:[
      {id:"smartlayout-f0",kind:"pills",label:"目标版式",multiple:true,defaultValue:["1:1 方图","4:5 竖图","9:16 竖屏"],options:[{"label":"1:1 方图"},{"label":"4:5 竖图"},{"label":"3:4 竖图"},{"label":"16:9 横图"},{"label":"9:16 竖屏"}]},
    ],
  },
  {
    id:"s2", title:"安全区策略",
    fields:[
      {id:"smartlayout-f1",kind:"pills",label:"安全区策略",required:true,defaultValue:"按平台安全区",options:[{"label":"按平台安全区"},{"label":"核心内容居中"},{"label":"自定义留白"}]},
    ],
  },
  {
    id:"s3", title:"必须保留的层级",
    fields:[
      {id:"smartlayout-f2",kind:"textarea",label:"必须保留的层级",defaultValue:"",placeholder:"如：Logo 左上；价格右下；主标题不超过两行；商品不得被裁切",maxLength:1600,aiWrite:"必须保留商品主体、品牌 Logo 与主标题文案；次要信息可按平台安全区重新排布，不裁切主体。"},
    ],
  }
    ],
    outputs:{"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "white-bg-pro": {
    slug:"white-bg-pro",
    title:"商品白底图（批量）",
    help:"上传最多 20 张商品图，一次批量抠成白底图；每张独立出图，互不合并",
    uploads:[
    {"id":"u1","label":"上传商品图","required":true,"max":20,"tips":["每张商品图会单独出白底，最多 20 张；不是把多件货拼进同一张图","请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"ws-top-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/white-bg-pro/sample/ws-top-1.png"},{"name":"ws-dress-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/white-bg-pro/sample/ws-dress-1.png"},{"name":"ws-jacket-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/white-bg-pro/sample/ws-jacket-1.png"},{"name":"ws-hat-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/white-bg-pro/sample/ws-hat-1.png"},{"name":"ws-bag-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/white-bg-pro/sample/ws-bag-1.png"},{"name":"ws-necklace-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/white-bg-pro/sample/ws-necklace-1.png"}]}
    ],
    sections:[

    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"每张商品生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "hand-foot-repair": {
    slug:"hand-foot-repair",
    title:"手脚修复",
    help:"上传图片，智能修复手脚崩坏细节",
    uploads:[
    {"id":"u1","label":"待修复图","required":true,"max":1,"tips":["可修复手指数量/形态异常、关节变形等崩坏细节","不涂抹时由 AI 自行定位画面中异常的手脚","支持 JPG / PNG / WebP，单张 ≤10MB"],"samples":[{"name":"手部示例","url":"https://img-oss.kkfapiao.com/pdftools/design/utility-samples/hand-foot-repair.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"额外描述",
    fields:[
      {id:"handfootrepair-f0",kind:"textarea",label:"额外描述",defaultValue:"",placeholder:"可补充你的额外要求，如：需要保留 / 去除的部位、想修复的细节、期望的画面效果等。也可在上传图片后点击【AI 帮写】一键分析",maxLength:2000,aiWrite:"修复手指数量与关节结构，使手部自然；保留原图肤色、光影与背景不变。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"},"totalHint":"共计 1 张"},
  },
  "garment-repair": {
    slug:"garment-repair",
    title:"服饰修复",
    help:"上传图片，修复服饰版型与细节瑕疵",
    uploads:[
    {"id":"u1","label":"待修复图","required":true,"max":1,"tips":["可修复服饰版型走形、褶皱错乱、图案与 logo 错位","不涂抹时由 AI 自行定位最明显的服饰瑕疵","支持 JPG / PNG / WebP，单张 ≤10MB"],"samples":[{"name":"服饰示例","url":"https://img-oss.kkfapiao.com/pdftools/design/utility-samples/garment-repair.png"}]},
    {"id":"u2","label":"参考商品图","required":false,"max":1,"tips":["上传同款服饰的清晰参考图，用于还原真实的款式、比例与配色","参考图只用于还原真实款式与配色，不会改变待修复图的构图"],"samples":[]}
    ],
    sections:[
  {
    id:"s1", title:"修复类型",
    fields:[
      {id:"garmentrepair-f0",kind:"pills",label:"修复类型",defaultValue:"款式修复",options:[{"label":"款式修复","desc":"修复衣摆、腰头、领口袖口走形，褶皱错乱、拼接与图案错位等版型问题"},{"label":"细节修复New","desc":"修复 logo、印花、刺绣、拉链、纽扣、缝线等细节的缺损与变形"}]},
    ],
  },
  {
    id:"s2", title:"参考商品图",
    fields:[
      {id:"garmentrepair-f1",kind:"pills",label:"参考商品图",defaultValue:"平铺图",options:[{"label":"平铺图"},{"label":"人台/模特图"}]},
    ],
  },
  {
    id:"s3", title:"额外描述",
    fields:[
      {id:"garmentrepair-f2",kind:"textarea",label:"额外描述",defaultValue:"",placeholder:"可补充你的额外要求，如：需要保留 / 去除的部位、想修复的细节、期望的画面效果等。也可在上传图片后点击【AI 帮写】一键分析",maxLength:2000,aiWrite:"修复手指数量与关节结构，使手部自然；保留原图肤色、光影与背景不变。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"},"totalHint":"共计 1 张"},
  },
  "shoe-repair": {
    slug:"shoe-repair",
    title:"鞋靴修复",
    help:"上传图片，AI 精修还原鞋靴细节",
    uploads:[
    {"id":"u1","label":"待修复图","required":true,"max":1,"tips":["可修复鞋型、鞋面材质、图案与 logo 等商品细节","不涂抹时由 AI 自行定位鞋靴上最明显的瑕疵","支持 JPG / PNG / WebP，单张 ≤10MB"],"samples":[{"name":"鞋靴示例","url":"https://img-oss.kkfapiao.com/pdftools/design/utility-samples/shoe-repair.png"}]},
    {"id":"u2","label":"参考商品图","required":false,"max":1,"tips":["上传同款鞋靴的清晰参考图，用于还原真实的鞋型、材质与配色","参考图只用于还原真实款式与配色，不会改变待修复图的构图"],"samples":[]}
    ],
    sections:[
  {
    id:"s1", title:"额外描述",
    fields:[
      {id:"shoerepair-f0",kind:"textarea",label:"额外描述",defaultValue:"",placeholder:"可补充你的额外要求，如：需要保留 / 去除的部位、想修复的细节、期望的画面效果等。也可在上传图片后点击【AI 帮写】一键分析",maxLength:2000,aiWrite:"修复手指数量与关节结构，使手部自然；保留原图肤色、光影与背景不变。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"},"totalHint":"共计 1 张"},
  },
  "lossless-resize": {
    slug:"lossless-resize",
    title:"无损改尺寸",
    help:"上传图片，AI 智能重新构图到目标尺寸，视觉无损、按分辨率与模型消耗点数",
    uploads:[
    {"id":"u1","label":"上传图片","required":true,"max":6,"tips":["支持多图：每张图各自独立生成 1 张结果，画布尺寸/模型/分辨率共用","AI 会自动把图片重新构图进目标画幅，不需要手动选裁剪/扩展方向","只想改变画幅比例、不想让 AI 改变构图？可以试试「画布扩图」","支持 JPG / PNG / WebP，单张 ≤10MB"],"samples":[{"name":"上装示例","url":"https://img-oss.kkfapiao.com/pdftools/design/wb-samples/ws-top-1.png"},{"name":"连衣裙示例","url":"https://img-oss.kkfapiao.com/pdftools/design/wb-samples/ws-dress-1.png"},{"name":"外套示例","url":"https://img-oss.kkfapiao.com/pdftools/design/wb-samples/ws-jacket-1.png"},{"name":"帽子示例","url":"https://img-oss.kkfapiao.com/pdftools/design/wb-samples/ws-hat-1.png"},{"name":"箱包示例","url":"https://img-oss.kkfapiao.com/pdftools/design/wb-samples/ws-bag-1.png"},{"name":"饰品示例","url":"https://img-oss.kkfapiao.com/pdftools/design/wb-samples/ws-necklace-1.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"生成尺寸", hint:"原图比例：按原图自动匹配输出尺寸；自由比例：可选预设尺寸或自定义宽高（100–4096px）。",
    fields:[
      {id:"losslessresize-f0",kind:"tabs",label:"画布比例",required:true,defaultValue:"原图比例",options:[{"label":"原图比例"},{"label":"自由比例"}]},
      {id:"losslessresize-y20",kind:"pills",label:"预设尺寸",allowDeselect:true,visibleWhen:{"field":"画布比例","values":["自由比例"]},ratioPreset:{"width":"宽","height":"高","base":1000},options:[{"label":"1:1"},{"label":"2:3"},{"label":"3:2"},{"label":"3:4"},{"label":"4:3"},{"label":"4:5"},{"label":"5:4"},{"label":"9:16"},{"label":"16:9"},{"label":"1:2"},{"label":"2:1"},{"label":"21:9"},{"label":"自定义"}]},
      {id:"losslessresize-f1",kind:"number",label:"宽",defaultValue:1000,min:100,max:4096,step:1,disabledWhen:{"field":"画布比例","values":["原图比例"]}},
      {id:"losslessresize-f2",kind:"number",label:"高",defaultValue:1000,min:100,max:4096,step:1,disabledWhen:{"field":"画布比例","values":["原图比例"]}},
    ],
  }
    ],
    outputs:{"model":{"options":["模型2.5","模型2.0"],"defaultValue":"模型2.5"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "text-retouch": {
    slug:"text-retouch",
    title:"无痕改字",
    help:"上传原图，框选要改的文字并填入新字，AI 还原原字体、字迹、材质与光影，只改选区、其余画面保持不变。也可继续用「原文 → 新文」一次改多处。",
    uploads:[
    {"id":"u1","label":"上传原图","required":true,"max":1,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"tb-text-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-1.webp"},{"name":"tb-text-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-2.webp"},{"name":"tb-text-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-3.webp"},{"name":"tb-text-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-4.webp"},{"name":"tb-text-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-5.webp"},{"name":"tb-text-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-6.webp"}]}
    ],
    sections:[
  {
    id:"text-retouch-box",
    fields:[
      {id:"textretouch-x50",kind:"mask",label:"框选要改的文字",required:true},
    ],
  },
  {
    id:"s1", title:"新文字", required:true, hint:"建议与原文长度接近；最多 32 字。",
    fields:[
      {id:"textretouch-f0",kind:"text",label:"新文字",required:true,defaultValue:"",placeholder:"填写新字，例如：藝術",maxLength:32},
    ],
  },
  {
    id:"s2", title:"改字范围",
    fields:[
      {id:"textretouch-f1",kind:"pills",label:"改字范围",required:true,defaultValue:"只改指定文案",options:[{"label":"自动识别全部文字"},{"label":"只改指定文案"},{"label":"翻译并改字"}]},
    ],
  },
  {
    id:"s3", title:"排版适配",
    fields:[
      {id:"textretouch-f2",kind:"pills",label:"排版适配",required:true,defaultValue:"智能微调字号",options:[{"label":"严格保持版式"},{"label":"智能微调字号"},{"label":"允许重新排版"}]},
    ],
  },
  {
    id:"s4", title:"原文 → 新文",
    fields:[
      {id:"textretouch-f3",kind:"textarea",label:"原文 → 新文",defaultValue:"",placeholder:"选填。每行一条，如：夏日上新 → 秋季焕新；已框选并填写新字时可留空",maxLength:1600},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"},"totalHint":"共计 1 张"},
    examples:[{"name":"印刷页 · 设计 → 藝術","before":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/case/case-print-before.webp","after":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/case/case-print-after.webp"},{"name":"平面海报 · 生活家品质 → 北欧风系列","before":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/case/case-poster-before.webp","after":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/case/case-poster-after.webp"},{"name":"立体字招牌 · 拾光 → 悦素·Joy Su","before":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/case/case-sign-before.webp","after":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/case/case-sign-after.webp"}],
  },
  "eraser-pen": {
    slug:"eraser-pen",
    title:"消除笔",
    help:"上传图片，在图上把不想要的东西涂掉（人、杂物、文字、水印都行），AI 按你涂的范围无痕修复。一次一张",
    uploads:[
    {"id":"u1","label":"上传图片","required":true,"max":1,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"ws-top-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/title-sample/ws-top-1.png"},{"name":"ws-dress-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/title-sample/ws-dress-1.png"},{"name":"ws-jacket-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/title-sample/ws-jacket-1.png"},{"name":"ws-hat-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/title-sample/ws-hat-1.png"},{"name":"ws-bag-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/title-sample/ws-bag-1.png"},{"name":"ws-necklace-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/title-sample/ws-necklace-1.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"涂抹要消除的区域",
    fields:[
      {id:"eraserpen-x50",kind:"mask",label:"涂抹要消除的区域",required:true},
    ],
  }
    ],
    outputs:{},
    actionLabel:"开始消除",
    submitCredit:"0 点数",
  },
  "image-translate-pro": {
    slug:"image-translate-pro",
    title:"通用图片翻译",
    help:"上传带文字的图片（最多 5 张），多选目标语言（最多 20 种），AI 把图中文字翻译成目标语言并保持原图排版；总张数 = 图片数 × 语言数 × 每种语言生成张数",
    uploads:[
    {"id":"u1","label":"上传图片","required":true,"max":5,"tips":["注意：请上传同一款产品的不同角度 / 细节图，请勿混传不同类型产品，以免 AI 识别混乱","请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"tb-translate-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-1.webp"},{"name":"tb-translate-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-2.webp"},{"name":"tb-translate-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-3.webp"},{"name":"tb-translate-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-4.webp"},{"name":"tb-translate-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-5.webp"},{"name":"tb-translate-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/text-retouch/sample/ai-text-edit-6.webp"}]}
    ],
    sections:[
  {
    id:"s1", title:"目标语言", hint:"上传带文字的图片，一键翻译图中文字并保持原图排版",
    fields:[
      {id:"imagetranslatepro-f0",kind:"langs",label:"目标语言",required:true,multiple:true,maxSelect:20,defaultValue:["英语"],options:[{"label":"英语"},{"label":"西班牙语"},{"label":"葡萄牙语"},{"label":"法语"},{"label":"德语"},{"label":"俄语"},{"label":"中文（简体）"},{"label":"日语"},{"label":"韩语"},{"label":"越南语"},{"label":"印地语"},{"label":"阿拉伯语"},{"label":"泰语"},{"label":"意大利语"},{"label":"马来语"},{"label":"印尼语"},{"label":"土耳其语"},{"label":"荷兰语"},{"label":"波兰语"},{"label":"繁体中文"}]},
    ],
  }
    ],
    outputs:{"count":{"label":"每种语言生成张数","options":["1","2","3","4"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
};
