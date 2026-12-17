import { lookbookSample } from './lookbook-assets';
import { categoryNames, spotsByCategory, spotOptions } from './scene-match-data';
import type { SchemaTool } from './schema-types';

/** 表单字段、选项与默认值提取自目标站只读页面；仅用于本地配置校验，不建单。 */
export const SCHEMA_TOOLS_MODEL: Record<string, SchemaTool> = {
  "real-tryon": {
    slug:"real-tryon",
    title:"真人图试衣",
    help:"真人服饰图精准换装上身",
    uploads:[
    {"id":"u1","label":"真人服饰图","required":true,"max":6,"tips":["jpg、png、webp 格式，不超过 20M，建议正面视图","支持上传正面的单人模特图，不支持多人模特图","人物主体清晰、肢体无遮挡，生成效果更稳定"],"samples":[{"name":"ht-garment","url":"https://cos.huotu333.cn/assets/wb-preview/ht-garment.webp"},{"name":"ht-garment-2","url":"https://cos.huotu333.cn/assets/wb-preview/ht-garment-2.webp"},{"name":"htp-1","url":"https://cos.huotu333.cn/images/workbench/samples/htp-1.png"},{"name":"htp-2","url":"https://cos.huotu333.cn/images/workbench/samples/htp-2.png"},{"name":"htp-3","url":"https://cos.huotu333.cn/images/workbench/samples/htp-3.png"},{"name":"htp-4","url":"https://cos.huotu333.cn/images/workbench/samples/htp-4.png"}]},
    {"id":"u2","label":"模特图","required":true,"max":6,"tips":[],"samples":[],"picker":"model","description":"从 AI 模特库挑选或本地上传模特图"}
    ],
    sections:[
  {
    id:"s1", title:"生成模式",
    fields:[
      {id:"realtryon-f0",kind:"pills",label:"生成模式",defaultValue:"标准模式",options:[{"label":"标准模式","desc":"常规成衣试穿：外套、裙裤、毛衣等按原款松量上身。"},{"label":"内衣/童装","desc":"内衣 / 童装专用模式：按更贴合的松量与覆盖效果处理。"}]},
    ],
  },
  {
    id:"s2", title:"生成配置",
    fields:[
      {id:"realtryon-f1",kind:"switch",label:"同版替换",defaultValue:false},
    ],
  },
  {
    id:"s3", title:"专业摄影控制（机位 / 景别 / 布光 / 镜头 / 景深 / 背景）",
    fields:[
      {id:"realtryon-f2",kind:"pills",label:"机位角度",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label": "平视", "desc": "镜头与人物视线齐平，透视最自然、不变形。主图最稳妥的选择。", "image": "https://cos.huotu333.cn/assets/derive/camera/angle-eye.webp"},{"label": "略俯拍", "desc": "镜头略高往下看，人物显得小巧可爱，亲和力强。", "image": "https://cos.huotu333.cn/assets/derive/camera/angle-high.webp"},{"label": "正俯拍", "desc": "几乎垂直向下，适合表现整体版面与地面场景。", "image": "https://cos.huotu333.cn/assets/derive/camera/angle-top.webp"},{"label": "仰拍", "desc": "镜头低于视线往上看，腿部拉长、人显得挺拔。", "image": "https://cos.huotu333.cn/assets/derive/camera/angle-low.webp"},{"label": "低角度特写", "desc": "贴近地面拍，突出鞋子与下装，画面有张力。", "image": "https://cos.huotu333.cn/assets/derive/camera/angle-lowtop.webp"},{"label": "侧拍", "desc": "相机移到人物正侧，交代侧面轮廓与服装侧缝结构。", "image": "https://cos.huotu333.cn/assets/lens/angle/side.webp"},{"label": "四分之三侧", "desc": "斜前方 30–45°，同时看到正面与一个侧面，立体感最强。", "image": "https://cos.huotu333.cn/assets/cl-opt/angle/three-quarter.webp"},{"label": "过肩视觉", "desc": "镜头越过一侧肩后向前看，肩线与后脑勺入画，侧后关系明确。", "image": "https://cos.huotu333.cn/assets/cl-opt/angle/over-shoulder.webp"},{"label": "背面", "desc": "正后方机位，完整展示背影、后片版型与后领。", "image": "https://cos.huotu333.cn/assets/cl-opt/angle/back.webp"}]},
      {id:"realtryon-f3",kind:"pills",label:"景别（镜头拉近拉远）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label": "远景", "desc": "人小景大，交代环境与空间感，适合场景氛围图。", "image": "https://cos.huotu333.cn/assets/derive/camera/shot-wide.webp"},{"label": "全身", "desc": "头到鞋完整入镜，整体版型一目了然。", "image": "https://cos.huotu333.cn/assets/derive/camera/shot-full.webp"},{"label": "七分身", "desc": "取到膝盖上下，上装细节与整体比例兼顾。", "image": "https://cos.huotu333.cn/assets/derive/camera/shot-three.webp"},{"label": "半身", "desc": "取到腰以上，突出领型、门襟与面料质感。", "image": "https://cos.huotu333.cn/assets/derive/camera/shot-half.webp"},{"label": "特写", "desc": "拉近到印花、领口、袖口，细节纤毫毕现。", "image": "https://cos.huotu333.cn/assets/derive/camera/shot-close.webp"}]},
      {id:"realtryon-f4",kind:"pills",label:"布光",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label": "柔光顺光", "desc": "柔和的正面顺光，几乎没有硬阴影，颜色织纹还原最准。", "image": "https://cos.huotu333.cn/assets/derive/camera/light-soft.webp"},{"label": "逆光", "desc": "主光源在人物后方，轮廓与边缘被勾出光晕，面料更通透。", "image": "https://cos.huotu333.cn/assets/derive/camera/light-back.webp"},{"label": "侧逆光", "desc": "主光从斜后方约 45 度勾出轮廓光，正面仍有足够补光。", "image": "https://cos.huotu333.cn/assets/derive/camera/light-rim.webp"},{"label": "侧光", "desc": "主光源在侧面，明暗交界清楚，面料立体感被强化。", "image": "https://cos.huotu333.cn/assets/derive/camera/light-side.webp"},{"label": "自然窗光", "desc": "光线从侧前方大窗户柔和照进来，有方向但过渡软，生活感强。", "image": "https://cos.huotu333.cn/assets/derive/camera/light-window.webp"},{"label": "黄昏暖光", "desc": "黄昏暖调低角度斜光，色温暖，影子略长，高光偏金。", "image": "https://cos.huotu333.cn/assets/derive/camera/light-golden.webp"},{"label": "棚拍均匀光", "desc": "标准商业影棚布光，光比均匀、无杂光无色偏、投影干净。", "image": "https://cos.huotu333.cn/assets/derive/camera/light-studio.webp"},{"label": "硬光高对比", "desc": "单盏硬光直打，明暗对比强、投影边缘清晰。", "image": "https://cos.huotu333.cn/assets/derive/camera/light-hard.webp"}]},
      {id:"realtryon-f5",kind:"pills",label:"镜头（焦段 / 机位）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label": "标准机位", "desc": "约 50mm 等效，透视自然、无明显畸变，最接近肉眼观感。", "image": "https://cos.huotu333.cn/assets/camera-ext/lens-standard.webp"},{"label": "长焦压缩", "desc": "长焦拉远压缩空间，背景更近、主体更扁平、更显瘦挺拔。", "image": "https://cos.huotu333.cn/assets/camera-ext/lens-tele.webp"},{"label": "广角透视", "desc": "广角带来夸张的近大远小与空间纵深，张力强但边缘会拉伸。", "image": "https://cos.huotu333.cn/assets/camera-ext/lens-wide.webp"},{"label": "微距镜头", "desc": "微距贴近拍局部，面料纹理、走线与配件纤毫毕现。", "image": "https://cos.huotu333.cn/assets/camera-ext/lens-macro.webp"}]},
      {id:"realtryon-f6",kind:"pills",label:"景深",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label": "全景清晰", "desc": "大景深前后都清晰，服装与场景细节全部锐利可见。", "image": "https://cos.huotu333.cn/assets/camera-ext/depth-deep.webp"},{"label": "自然景深", "desc": "中等景深，主体清晰、背景略微柔化，观感自然。", "image": "https://cos.huotu333.cn/assets/camera-ext/depth-natural.webp"},{"label": "浅景深虚化", "desc": "大光圈浅景深，背景奶油般虚化，突出主体。", "image": "https://cos.huotu333.cn/assets/camera-ext/depth-shallow.webp"}]},
      {id:"realtryon-f7",kind:"pills",label:"背景",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label": "保持原背景", "desc": "不改动原图背景，仅调整其它摄影参数。", "image": "https://cos.huotu333.cn/assets/camera-ext/bg-keep.webp"},{"label": "纯色影棚", "desc": "干净纯色影棚背景，无杂物，最规范好过审。", "image": "https://cos.huotu333.cn/assets/camera-ext/bg-studio.webp"},{"label": "真实室内", "desc": "真实室内家居场景，生活感强。", "image": "https://cos.huotu333.cn/assets/camera-ext/bg-indoor.webp"},{"label": "城市街景", "desc": "城市街道场景，时髦有都市感。", "image": "https://cos.huotu333.cn/assets/camera-ext/bg-street.webp"},{"label": "自然户外", "desc": "户外自然环境，阳光通透清新。", "image": "https://cos.huotu333.cn/assets/camera-ext/bg-outdoor.webp"},{"label": "背景柔焦", "desc": "保留大致环境但整体柔焦虚化，突出主体。", "image": "https://cos.huotu333.cn/assets/camera-ext/bg-blur.webp"}]},
      {id:"real-tryon-lock",kind:"switch",label:"人物 / 商品结构保真",desc:"减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变",defaultValue:false},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"3:4"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"},"totalHint":"共计 1 张"},
  },
  "swap-model": {
    slug:"swap-model",
    title:"AI换模特",
    help:"使用潮款内置 AI 模特，为模特图更换脸型、肤色、人种、发型等，一键素人变超模。如仅需换脸，请使用 AI 换脸",
    uploads:[
    {"id":"u1","label":"原模特图","required":true,"max":10,"tips":["jpg、png、webp 格式，不超过 20M，建议正面视图","支持上传正面的单人模特图，不支持多人模特图","人物主体清晰、肢体无遮挡，生成效果更稳定","推荐分辨率 1024×1024，最佳宽高比 1.5，不超过 2","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"m1","url":"https://cos.huotu333.cn/images/tryon/model/m1.png"},{"name":"m2","url":"https://cos.huotu333.cn/images/tryon/model/m2.png"},{"name":"m3","url":"https://cos.huotu333.cn/images/tryon/model/m3.png"},{"name":"m4","url":"https://cos.huotu333.cn/images/tryon/model/m4.png"},{"name":"m5","url":"https://cos.huotu333.cn/images/tryon/model/m5.png"},{"name":"m6","url":"https://cos.huotu333.cn/assets/sample-6/m6.png"}]},
    {"id":"u2","label":"目标模特","required":true,"max":1,"tips":[],"samples":[],"picker":"model","description":"从 AI 模特库挑选或本地上传模特图"}
    ],
    sections:[
  {
    id:"s1", title:"生成配置",
    fields:[
      {id:"swapmodel-f0",kind:"switch",label:"脸朝向·姿势自然贴合原图",desc:"换脸后头脸朝向、视线与颈肩衔接以原图为准，避免贴脸感、大头象；不扩图、不缩小人物。",defaultValue:true},
    ],
  },
  {
    id:"s2", title:"生成配置",
    fields:[
      {id:"swapmodel-f1",kind:"switch",label:"手脚自动修复",desc:"生成后自动检查并修正手部和脚部结构，减少多指、畸形等问题。",defaultValue:false},
    ],
  },
  {
    id:"s3", title:"补充要求",
    fields:[
      {id:"swapmodel-f2",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：脸型五官/肤色按目标模特；头脸朝向按原图；发型按目标模特；头脸以下保持原图；不要大头象，不要扩图也不要缩小……",maxLength:500,aiWrite:"脸型五官、肤色、发型按目标模特；头脸朝向与姿势保持原图；头脸以下保持原图服装与身体。"},
    ],
  },
  {
    id:"s4", title:"专业摄影控制（机位 / 景别 / 布光 / 镜头 / 景深 / 背景）",
    fields:[
      {id:"swapmodel-f3",kind:"pills",label:"机位角度",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"平视"},{"label":"略俯拍"},{"label":"正俯拍"},{"label":"仰拍"},{"label":"低角度特写"},{"label":"侧拍"},{"label":"四分之三侧"},{"label":"过肩视觉"},{"label":"背面"}]},
      {id:"swapmodel-f4",kind:"pills",label:"景别（镜头拉近拉远）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"远景"},{"label":"全身"},{"label":"七分身"},{"label":"半身"},{"label":"特写"}]},
      {id:"swapmodel-f5",kind:"pills",label:"布光",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"柔光顺光"},{"label":"逆光"},{"label":"侧逆光"},{"label":"侧光"},{"label":"自然窗光"},{"label":"黄昏暖光"},{"label":"棚拍均匀光"},{"label":"硬光高对比"}]},
      {id:"swapmodel-f6",kind:"pills",label:"镜头（焦段 / 机位）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"标准机位"},{"label":"长焦压缩"},{"label":"广角透视"},{"label":"微距镜头"}]},
      {id:"swapmodel-f7",kind:"pills",label:"景深",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"全景清晰"},{"label":"自然景深"},{"label":"浅景深虚化"}]},
      {id:"swapmodel-f8",kind:"pills",label:"背景",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"保持原背景"},{"label":"纯色影棚"},{"label":"真实室内"},{"label":"城市街景"},{"label":"自然户外"},{"label":"背景柔焦"}]},
      {id:"swap-model-lock",kind:"switch",label:"人物 / 商品结构保真",desc:"减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变",defaultValue:false},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"自动比例"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "face-swap": {
    slug:"face-swap",
    title:"AI 换脸",
    help:"上传参考脸图和模特图，一键无痕替换模特面部特征",
    uploads:[
    {"id":"u1","label":"原模特图","required":true,"max":10,"tips":["jpg、png、webp 格式，不超过 20M，建议正面视图","支持上传正面的单人模特图，不支持多人模特图","人物主体清晰、肢体无遮挡，生成效果更稳定","推荐分辨率 1024×1024，最佳宽高比 1.5，不超过 2","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"m1","url":"https://cos.huotu333.cn/images/tryon/model/m1.png"},{"name":"m2","url":"https://cos.huotu333.cn/images/tryon/model/m2.png"},{"name":"m3","url":"https://cos.huotu333.cn/images/tryon/model/m3.png"},{"name":"m4","url":"https://cos.huotu333.cn/images/tryon/model/m4.png"},{"name":"m5","url":"https://cos.huotu333.cn/images/tryon/model/m5.png"},{"name":"m6","url":"https://cos.huotu333.cn/assets/sample-6/m6.png"}]},
    {"id":"u2","label":"目标人脸","required":true,"max":Number.MAX_SAFE_INTEGER,"tips":[],"samples":[],"picker":"face","description":"建议选择与原图肤色相近的人脸"}
    ],
    sections:[
  {
    id:"s1", title:"换脸方案", required:true, hint:"骨相、五官、肤色、妆容都换成目标脸",
    fields:[
      {id:"faceswap-f0",kind:"tabs",label:"换脸方案",required:true,defaultValue:"完整换脸",options:[{"label":"完整换脸","desc":"骨相、五官、肤色、妆容都换成目标脸"},{"label":"只换五官","desc":"只换五官轮廓与长相，肤色、妆容和表情尽量沿用原图"},{"label":"保留原表情","desc":"换成目标脸的五官与肤色，嘴角、眼神和表情保持原图"},{"label":"保留原妆容","desc":"换成目标脸的骨相与五官，眉色、唇色、眼影沿用原图"},{"label":"轻度融合","desc":"在原脸上轻度融入目标脸的特征，不要换得面目全非"},{"label":"连发型一起换","desc":"五官、肤色、妆容以及发型、发色都换成目标脸"},{"label":"自定义描述","desc":"用自己的话说明怎么换，可配合目标人脸"}]},
    ],
  },
  {
    id:"s2", title:"额外描述",
    fields:[
      {id:"faceswap-f1",kind:"textarea",label:"额外描述",defaultValue:"",placeholder:"例：保留眼镜；不要磨皮；脖子肤色要和脸接上；刘海长度跟原图……",maxLength:500},
    ],
  },
  {
    id:"s3", title:"专业摄影控制（机位 / 景别 / 布光 / 镜头 / 景深 / 背景）",
    fields:[
      {id:"faceswap-f2",kind:"pills",label:"机位角度",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"平视"},{"label":"略俯拍"},{"label":"正俯拍"},{"label":"仰拍"},{"label":"低角度特写"},{"label":"侧拍"},{"label":"四分之三侧"},{"label":"过肩视觉"},{"label":"背面"}]},
      {id:"faceswap-f3",kind:"pills",label:"景别（镜头拉近拉远）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"远景"},{"label":"全身"},{"label":"七分身"},{"label":"半身"},{"label":"特写"}]},
      {id:"faceswap-f4",kind:"pills",label:"布光",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"柔光顺光"},{"label":"逆光"},{"label":"侧逆光"},{"label":"侧光"},{"label":"自然窗光"},{"label":"黄昏暖光"},{"label":"棚拍均匀光"},{"label":"硬光高对比"}]},
      {id:"faceswap-f5",kind:"pills",label:"镜头（焦段 / 机位）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"标准机位"},{"label":"长焦压缩"},{"label":"广角透视"},{"label":"微距镜头"}]},
      {id:"faceswap-f6",kind:"pills",label:"景深",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"全景清晰"},{"label":"自然景深"},{"label":"浅景深虚化"}]},
      {id:"faceswap-f7",kind:"pills",label:"背景",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"保持原背景"},{"label":"纯色影棚"},{"label":"真实室内"},{"label":"城市街景"},{"label":"自然户外"},{"label":"背景柔焦"}]},
      {id:"face-swap-lock",kind:"switch",label:"人物 / 商品结构保真",desc:"减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变",defaultValue:true},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"3:4"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "scene-swap": {
    slug:"scene-swap",
    title:"模拍换景",
    help:"上传模特图和场景图，模特与衣服保持不变，一键将拍摄背景换成新场景",
    uploads:[
    {"id":"u1","label":"上传模特图","required":true,"max":8,"tips":["建议上传单人正面/侧面全身照，背景简洁、人物清晰"],"samples":[{"name":"m1","url":"https://cos.huotu333.cn/images/tryon/model/m1.png"},{"name":"m2","url":"https://cos.huotu333.cn/images/tryon/model/m2.png"},{"name":"m3","url":"https://cos.huotu333.cn/images/tryon/model/m3.png"},{"name":"m4","url":"https://cos.huotu333.cn/images/tryon/model/m4.png"},{"name":"m5","url":"https://cos.huotu333.cn/images/tryon/model/m5.png"},{"name":"m6","url":"https://cos.huotu333.cn/assets/sample-6/m6.png"}]},
    {"id":"u2","label":"上传场景图","required":true,"max":6,"tips":["建议上传清晰、构图简洁的场景参考图，主体边缘干净"],"samples":[{"name":"s1","url":"https://cos.huotu333.cn/images/tryon/scene/s1.png"},{"name":"s2","url":"https://cos.huotu333.cn/images/tryon/scene/s2.png"},{"name":"s3","url":"https://cos.huotu333.cn/images/tryon/scene/s3.png"},{"name":"s4","url":"https://cos.huotu333.cn/images/tryon/scene/s4.png"},{"name":"s5","url":"https://cos.huotu333.cn/images/tryon/scene/s5.png"},{"name":"s6","url":"https://cos.huotu333.cn/assets/sample-6/s6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"专业摄影控制（机位 / 景别 / 布光 / 镜头 / 景深 / 背景）",
    fields:[
      {id:"sceneswap-f0",kind:"pills",label:"机位角度",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"平视"},{"label":"略俯拍"},{"label":"正俯拍"},{"label":"仰拍"},{"label":"低角度特写"},{"label":"侧拍"},{"label":"四分之三侧"},{"label":"过肩视觉"},{"label":"背面"}]},
      {id:"sceneswap-f1",kind:"pills",label:"景别（镜头拉近拉远）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"远景"},{"label":"全身"},{"label":"七分身"},{"label":"半身"},{"label":"特写"}]},
      {id:"sceneswap-f2",kind:"pills",label:"布光",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"柔光顺光"},{"label":"逆光"},{"label":"侧逆光"},{"label":"侧光"},{"label":"自然窗光"},{"label":"黄昏暖光"},{"label":"棚拍均匀光"},{"label":"硬光高对比"}]},
      {id:"sceneswap-f3",kind:"pills",label:"镜头（焦段 / 机位）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"标准机位"},{"label":"长焦压缩"},{"label":"广角透视"},{"label":"微距镜头"}]},
      {id:"sceneswap-f4",kind:"pills",label:"景深",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"全景清晰"},{"label":"自然景深"},{"label":"浅景深虚化"}]},
      {id:"sceneswap-f5",kind:"pills",label:"背景",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"保持原背景"},{"label":"纯色影棚"},{"label":"真实室内"},{"label":"城市街景"},{"label":"自然户外"},{"label":"背景柔焦"}]},
      {id:"scene-swap-lock",kind:"switch",label:"人物 / 商品结构保真",desc:"减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变",defaultValue:true},
    ],
  },
  {
    id:"s2", title:"光照与时段",
    fields:[
      {id:"sceneswap-f6",kind:"tabs",label:"光照方向",defaultValue:"正面光",options:[{"label":"正面光"},{"label":"左侧光"},{"label":"右侧光"},{"label":"顶光"},{"label":"逆光"}]},
      {id:"sceneswap-f7",kind:"tabs",label:"时段",defaultValue:"白天",options:[{"label":"白天"},{"label":"黄昏"},{"label":"夜晚"}]},
    ],
  },
  {
    id:"s3", title:"补充要求",
    fields:[
      {id:"sceneswap-f8",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：面部保留原有妆感；衣服褶皱不要抹平；不要改发型……",maxLength:500,hint:"补充换景时要保留的细节，例如妆感、衣服褶皱、发型。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"自动比例"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "garment-set": {
    slug:"garment-set",
    title:"服饰商拍套图",
    help:"上传服饰图，选择角度与场景，一键批量生成多角度多场景的服饰商拍套图",
    uploads:[
    {"id":"u1","label":"上传服饰图","required":true,"max":5,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"ws-top-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-top-1.png"},{"name":"ws-dress-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-dress-1.png"},{"name":"ws-jacket-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-jacket-1.png"},{"name":"ws-hat-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-hat-1.png"},{"name":"ws-bag-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-bag-1.png"},{"name":"ws-necklace-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-necklace-1.png"}]},
    {"id":"u2","label":"上传模特图","required":true,"max":1,"tips":["建议上传主体清晰、光线均匀的模特图。"],"samples":[{"name":"m1","url":"https://cos.huotu333.cn/images/tryon/model/m1.png"},{"name":"m2","url":"https://cos.huotu333.cn/images/tryon/model/m2.png"},{"name":"m3","url":"https://cos.huotu333.cn/images/tryon/model/m3.png"},{"name":"m4","url":"https://cos.huotu333.cn/images/tryon/model/m4.png"},{"name":"m5","url":"https://cos.huotu333.cn/images/tryon/model/m5.png"},{"name":"m6","url":"https://cos.huotu333.cn/assets/sample-6/m6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"拍摄角度", hint:"不选则由 AI 按商品品类挑合适的角度；鼠标移到选项上可看示例图",
    fields:[
      {id:"garmentset-f0",kind:"pills",label:"拍摄角度",multiple:true,defaultValue:[],options:[{"label":"智能选择"},{"label":"正面","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/view-angle/va-front.webp","desc":"商品正对镜头、左右对称，电商第一张主图最稳的选择。"},{"label":"侧面45度","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/view-angle/va-side.webp","desc":"同时看到正面和一个侧面，立体感最强，最百搭的第二张图。"},{"label":"正侧面","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/view-angle/va-profile.webp","desc":"纯 90° 侧视，看不到正面，用来交代厚度和外形线条。"},{"label":"背面","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/view-angle/va-back.webp","desc":"展示背部结构、后片或背标，服饰和箱包必备。"},{"label":"平视正视","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/view-angle/va-eyelevel.webp","desc":"绝对水平、零俯仰，几乎没有透视畸变，最接近产品图纸的观感。"},{"label":"俯视30度","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/view-angle/va-top30.webp","desc":"轻微俯拍，顶面和正面都看得清，最接近人站着看桌上商品的样子。"},{"label":"俯视45度","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/view-angle/va-top45.webp","desc":"标准 45° 俯拍，顶面占比明显加大，常用于杯具、餐具、礼盒。"},{"label":"仰视30度","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/view-angle/va-low30.webp","desc":"轻微仰拍，商品略显挺拔，又不会出现夸张的畸变。"},{"label":"仰视45度","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/view-angle/va-low45.webp","desc":"标准 45° 仰拍，气势明显，适合要显高显大的品类。"},{"label":"细节特写","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/view-angle/va-detail.webp","desc":"凑近拍最有质感的那一处，浅景深虚化背景。"}]},
    ],
  },
  {
    id:"s2", title:"商品卖点&要求",
    fields:[
      {id:"garmentset-f1",kind:"textarea",label:"商品卖点&要求",defaultValue:"",placeholder:"建议包含以下信息使更精准：\n1. 产品名称\n2. 核心卖点\n3. 适用人群\n4. 期望场景\n5. 具体参数\n（也可上传多视角商品图后点【AI 帮写】一键生成）",maxLength:2000},
    ],
  },
  {
    id:"garment-set-s-more", title:"更多设置", collapsible:true, summary:"中国 · 简体中文 · 淘宝/天猫/1688 · 默认中国人 · 智能主题色 · 智能字体风格", summaryFields:["目标销售国家/地区","图片文案语言","目标平台","主题色","字体风格"],
    fields:[
      {id:"garmentset-more1",kind:"select",label:"目标销售国家/地区",defaultValue:"中国",choices:["中国","美国","英国","德国","法国","意大利","日本","加拿大","巴西","俄罗斯","沙特","越南","印度尼西亚","墨西哥","印度","波兰","韩国","泰国","澳大利亚","西班牙","荷兰","阿联酋","土耳其","马来西亚","菲律宾","新加坡","阿根廷","智利","自定义"]},
      {id:"garmentset-more2",kind:"select",label:"图片文案语言",defaultValue:"简体中文",choices:["简体中文","繁体中文","英语","德语","西班牙语","日语","法语","葡萄牙语","阿拉伯语","韩语","俄语","马来语","泰语","意大利语","越南语","印尼语","波兰语","土耳其语","荷兰语"]},
      {id:"garmentset-more3",kind:"select",label:"目标平台",defaultValue:"淘宝/天猫/1688",choices:["淘宝/天猫/1688","1688","亚马逊","拼多多","抖音","小红书","京东","TikTok","Temu","Shopee","Shein","速卖通","Shopify","eBay","Lazada","Etsy","Ozon","Walmart","美客多","Wildberries","Coupang","乐天"]},
      {id:"garmentset-more4",kind:"select",label:"主题色",defaultValue:"智能主题色",choices:["智能主题色","自定义颜色"]},
      {id:"garmentset-more5",kind:"select",label:"字体风格",defaultValue:"智能字体风格",choices:["智能字体风格","极简无衬线体","优雅衬线体","力量粗体/营销体","手写/书法体","自定义"]},
      {id:"garmentset-more6",kind:"textarea",label:"额外描述",defaultValue:"",placeholder:"补充语种、地区、平台、色系或字体要求（选填）",maxLength:600},
    ],
  },
  {
    id:"s3", title:"画面取向", hint:"美只在光和景，货与上身效果守真。",
    fields:[
      {id:"garmentset-f2",kind:"tabs",label:"画面取向",defaultValue:"平衡",options:[{"label":"宣传大片","desc":"光影场景可以更强，商品身份仍锁死。"},{"label":"平衡","desc":"美只在光和景，货与上身效果守真。"},{"label":"真实试穿","desc":"保留松量、衣长、垂坠与体型差异，禁止理想合身。"}]},
    ],
  },
  {
    id:"s4", title:"补充要求",
    fields:[
      {id:"garmentset-f3",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：整套色调偏莫兰迪；不要换鞋；背景保持影棚白……",maxLength:500},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"自动比例"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "lookbook": {
    slug:"lookbook",
    title:"服饰种草图",
    help:"上传服饰图，一键生成搭配种草营销文案的服饰种草图",
    uploads:[
    {"id":"u1","label":"上传服饰图","required":true,"max":10,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],samples: [
      'ws-top-1', 'ws-dress-1', 'ws-jacket-1', 'ws-hat-1', 'ws-bag-1', 'ws-necklace-1',
    ].map(lookbookSample)},
    { id: 'u2', label: '上传场景图', required: true, max: 1, tips: ['建议上传光线清晰、构图完整的场景图。'],
      samples: ['s1', 's2', 's3', 's4', 's5', 's6'].map(lookbookSample) },
    ],
    sections:[
  {
    id:"s1", title:"文案风格",
    fields:[
      {id:"lookbook-f0",kind:"tabs",label:"文案风格",defaultValue:"小红书",options:[{"label":"小红书"},{"label":"抖音"},{"label":"淘宝"},{"label":"INS"}]},
    ],
  },
  {
    id:"s2", title:"商品卖点&要求",
    fields:[
      {id:"lookbook-f1",kind:"textarea",label:"商品卖点&要求",defaultValue:"",placeholder:"建议包含以下信息使更精准：\n1. 产品名称\n2. 核心卖点\n3. 适用人群\n4. 期望场景\n5. 具体参数\n（也可上传多视角商品图后点【AI 帮写】一键生成）",maxLength:2000},
    ],
  },
  {
    id:"lookbook-s-more", title:"更多设置", collapsible:true, summary:"中国 · 简体中文 · 淘宝/天猫/1688 · 默认中国人 · 智能主题色 · 智能字体风格", summaryFields:["目标销售国家/地区","图片文案语言","目标平台","主题色","字体风格"],
    fields:[
      {id:"lookbook-more1",kind:"select",label:"目标销售国家/地区",defaultValue:"中国",choices:["中国","美国","英国","德国","法国","意大利","日本","加拿大","巴西","俄罗斯","沙特","越南","印度尼西亚","墨西哥","印度","波兰","韩国","泰国","澳大利亚","西班牙","荷兰","阿联酋","土耳其","马来西亚","菲律宾","新加坡","阿根廷","智利","自定义"]},
      {id:"lookbook-more2",kind:"select",label:"图片文案语言",defaultValue:"简体中文",choices:["简体中文","繁体中文","英语","德语","西班牙语","日语","法语","葡萄牙语","阿拉伯语","韩语","俄语","马来语","泰语","意大利语","越南语","印尼语","波兰语","土耳其语","荷兰语"]},
      {id:"lookbook-more3",kind:"select",label:"目标平台",defaultValue:"淘宝/天猫/1688",choices:["淘宝/天猫/1688","1688","亚马逊","拼多多","抖音","小红书","京东","TikTok","Temu","Shopee","Shein","速卖通","Shopify","eBay","Lazada","Etsy","Ozon","Walmart","美客多","Wildberries","Coupang","乐天"]},
      {id:"lookbook-more4",kind:"select",label:"主题色",defaultValue:"智能主题色",choices:["智能主题色","自定义颜色"]},
      {id:"lookbook-more5",kind:"select",label:"字体风格",defaultValue:"智能字体风格",choices:["智能字体风格","极简无衬线体","优雅衬线体","力量粗体/营销体","手写/书法体","自定义"]},
      {id:"lookbook-more6",kind:"textarea",label:"额外描述",defaultValue:"",placeholder:"补充语种、地区、平台、色系或字体要求（选填）",maxLength:600},
    ],
  },
  {
    id:"s3", title:"画面取向",
    fields:[
      {id:"lookbook-f2",kind:"tabs",label:"画面取向",defaultValue:"平衡",options:[
        {label:"宣传大片",desc:"光影场景可以更强，商品身份仍锁死。"},
        {label:"平衡",desc:"美只在光和景，货与上身效果守真。"},
        {label:"真实试穿",desc:"保留松量、衣长、垂坠与体型差异，禁止理想合身。"},
      ]},
    ],
  },
  {
    id:"s4", title:"补充要求",
    fields:[
      {id:"lookbook-f3",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：场景偏日落暖光；保留手持咖啡；文案少一点……",maxLength:500},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"自动比例"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "scene-match": {
    slug:"scene-match",
    title:"AI配景",
    help:"上传一张款式图（平铺 / 人台 / 上身均可）。AI 识图适配按服装品类从场景库挑地点，也可自行选场景大类与细分点位。同一人、同一件衣，只换拍摄空间，背景点缀不抢衣服",
    uploads:[
    {"id":"u1","label":"上传款式图","required":true,"max":10,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"scm1","url":new URL('./scene-match-1.webp', import.meta.url).href},{"name":"scm2","url":new URL('./scene-match-2.webp', import.meta.url).href},{"name":"scm3","url":new URL('./scene-match-3.webp', import.meta.url).href}]}
    ],
    sections:[
  {
    id:"s1", title:"配景方式", hint:"AI识图适配：按服装品类从场景库挑地点；自行选择场景大类与细分点位。",
    fields:[
      {id:"scenematch-f0",kind:"pills",label:"配景方式",defaultValue:"AI识图适配",options:[{"label":"AI识图适配"},{"label":"自行选择"}]},
      {id:'scenematch-big',kind:'select',label:'场景大类',choices:categoryNames,defaultValue:categoryNames[0],
        visibleWhen:{field:'配景方式',values:['自行选择']}},
      {id:'scenematch-spot',kind:'pills',label:'细分点位',multiple:true,defaultValue:[],
        visibleWhen:{field:'场景大类',values:categoryNames},cascade:{control:'场景大类',map:spotsByCategory},options:spotOptions},
    ],
  },
  {
    id:"s2", title:"补充要求",
    fields:[
      {id:"scenematch-f1",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例如：景深再浅一点、不要路人、地面干净。不写也可以。",maxLength:2000},
    ],
  },
  {
    id:"s3", title:"专业摄影控制（机位 / 景别 / 布光 / 镜头 / 景深 / 背景）",
    fields:[
      {id:"scenematch-f2",kind:"pills",label:"机位角度",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"平视"},{"label":"略俯拍"},{"label":"正俯拍"},{"label":"仰拍"},{"label":"低角度特写"},{"label":"侧拍"},{"label":"四分之三侧"},{"label":"过肩视觉"},{"label":"背面"}]},
      {id:"scenematch-f3",kind:"pills",label:"景别（镜头拉近拉远）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"远景"},{"label":"全身"},{"label":"七分身"},{"label":"半身"},{"label":"特写"}]},
      {id:"scenematch-f4",kind:"pills",label:"布光",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"柔光顺光"},{"label":"逆光"},{"label":"侧逆光"},{"label":"侧光"},{"label":"自然窗光"},{"label":"黄昏暖光"},{"label":"棚拍均匀光"},{"label":"硬光高对比"}]},
      {id:"scenematch-f5",kind:"pills",label:"镜头（焦段 / 机位）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"标准机位"},{"label":"长焦压缩"},{"label":"广角透视"},{"label":"微距镜头"}]},
      {id:"scenematch-f6",kind:"pills",label:"景深",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"全景清晰"},{"label":"自然景深"},{"label":"浅景深虚化"}]},
      {id:"scenematch-f7",kind:"pills",label:"背景",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"保持原背景"},{"label":"纯色影棚"},{"label":"真实室内"},{"label":"城市街景"},{"label":"自然户外"},{"label":"背景柔焦"}]},
      {id:"scene-match-lock",kind:"switch",label:"人物 / 商品结构保真",desc:"减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变",defaultValue:false},
    ],
  },
  {
    id:"s4", title:"锁定与保真",
    fields:[
      {id:"scenematch-z70",kind:"switch",label:"锁定姿势构图",desc:"默认开启：上身商拍只换空间，不另摆 pose。平铺 / 人台图不受影响，会匹配模特把原款上身。",defaultValue:true},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"自动比例"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "set-fission": {
    slug:"set-fission",
    title:"套图裂变",
    help:"上传一张商拍模特图，勾选姿态 / 场景 / 光影 / 角度 / 景别等裂变方向，同一模特同一件衣服一键裂变出整组套图",
    uploads:[
    {"id":"u1","label":"上传模特图","required":true,"max":5,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"setf-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/sample/setf-1.webp"},{"name":"setf-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/sample/setf-2.webp"},{"name":"setf-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/sample/setf-3.webp"},{"name":"setf-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/sample/setf-4.webp"},{"name":"setf-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/sample/setf-5.webp"},{"name":"setf-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/sample/setf-6.webp"}]},
    {"id":"u2","label":"参考图","description":"借鉴其构图、光感与美学，不会换脸换衣","required":false,"max":3,"tips":["支持 .jpg / .png / .jpeg / .webp，不支持 .gif"],"samples":[]},
    {"id":"u3","label":"姿势参考图","description":"按这张图的人物姿势来摆（上传后「指定姿势」不再生效）","required":false,"max":1,"tips":["支持 .jpg / .png / .jpeg / .webp，不支持 .gif"],"samples":[]},
    {"id":"u4","label":"场景参考图","description":"按这张图的拍摄空间来配景","required":false,"max":1,"tips":["支持 .jpg / .png / .jpeg / .webp，不支持 .gif"],"samples":[]}
    ],
    sections:[
  {
    id:"s1", title:"裂变选择", required:true, hint:"至少选 1 项，可多选；每多选一个方向，多生成 1 张，点数同步增加",
    fields:[
      {id:"setfission-f0",kind:"pills",label:"裂变选择",required:true,multiple:true,maxSelect:7,defaultValue:[],options:[{"label":"姿态裂变"},{"label":"场景裂变"},{"label":"光影裂变"},{"label":"角度裂变"},{"label":"景别裂变"},{"label":"风格裂变"},{"label":"特写裂变"}]},
    ],
  },
  {
    id:"s2", title:"指定姿势", hint:"不选则由 AI 按「姿态裂变」自动安排；选了多个姿势会按顺序分配到各张图",
    fields:[
      {id:"setfission-f1",kind:"pills",label:"秀场模特步",multiple:true,options:[{label:"秀场直线走",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/runway-line.webp"},{label:"秀场3/4走",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/runway-34.webp"},{label:"秀场提袋走",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/runway-bag.webp"},{label:"秀场停步展衣",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/runway-stop.webp"},{label:"秀场侧面走",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/runway-side.webp"},{label:"秀场迎面走",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/runway-in.webp"},{label:"秀场侧目",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/runway-34.webp"}]},
      {id:"setfission-f2",kind:"pills",label:"优美站姿",multiple:true,options:[{label:"重心偏移站",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/stand-shift.webp"},{label:"3/4对位站",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/stand-34.webp"},{label:"双手交叠站",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/stand-fold.webp"},{label:"拨发站定",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/stand-hair.webp"},{label:"驻足看景",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/stand-view.webp"},{label:"垂手轻站",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/stand-side.webp"},{label:"一腿承重站",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/stand-hip.webp"},{label:"插兜站定",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/stand-side.webp"},{label:"抱臂站定",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/stand-fold.webp"}]},
      {id:"setfission-f3",kind:"pills",label:"行走回望",multiple:true,options:[{label:"自然行走",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/walk-natural.webp"},{label:"侧面跟拍走",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/walk-side.webp"},{label:"停步回望",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/walk-turn.webp"},{label:"交叉步缓行",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/walk-cross.webp"},{label:"走远背影",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/walk-back.webp"},{label:"插兜缓行",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/walk-natural.webp"}]},
      {id:"setfission-f4",kind:"pills",label:"坐倚整理",multiple:true,options:[{label:"抬手理衣",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/rest-tidy.webp"},{label:"倚靠墙柱",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/rest-lean.webp"},{label:"侧坐长椅",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/rest-sit.webp"},{label:"轻提衣摆",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/rest-skirt.webp"},{label:"转身动势",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/rest-turn.webp"},{label:"轻伸展",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/rest-stretch.webp"},{label:"过肩回望",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/walk-turn.webp"},{label:"低头看包",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/pose/rest-tidy.webp"}]},
    ],
  },
  {
    id:"s3", title:"美学", hint:"「智能美学」由 AI 按服装自动匹配；选其它美学会取消智能美学，最多取前 6 种混搭",
    fields:[
      {id:"setfission-f5",kind:"pills",label:"美学",multiple:true,defaultValue:["智能美学"],options:[{label:"智能美学",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/smart.webp"},{label:"Ins Pin大片",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/insp.webp"},{label:"小红书种草",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/xhs.webp"},{label:"电商橱窗",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/ecom.webp"},{label:"雅痞松弛",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/yuppie.webp"},{label:"老钱风",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/oldmoney.webp"},{label:"狂野户外",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/wild.webp"},{label:"韩系甜美",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/korean.webp"},{label:"光影艺术",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/lightart.webp"},{label:"对镜自拍",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/mirror.webp"},{label:"复古魅力",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/retro.webp"},{label:"极简时髦",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/minimal.webp"},{label:"都市前卫",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/urban.webp"},{label:"东方美学",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/oriental.webp"},{label:"户外旅拍",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/travel.webp"},{label:"日常抓拍",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/candid.webp"},{label:"纯欲风",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/pure.webp"},{label:"禁欲风",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/ascetic.webp"},{label:"负空间",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/negspace.webp"},{label:"饱满元素",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/dense.webp"},{label:"法式浪漫",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/french.webp"},{label:"日系青春",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/jpyouth.webp"},{label:"时装杂志",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/magazine.webp"},{label:"运动抓拍",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/sport.webp"},{label:"春暖花开",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/spring.webp"},{label:"春意盎然",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/vernal.webp"},{label:"清凉一夏",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/coolsummer.webp"},{label:"海滩度假",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/beach.webp"},{label:"秋高气爽",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/autumn.webp"},{label:"冬日恋歌",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/snowfall.webp"},{label:"异域风情",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/boho.webp"},{label:"国风新中式",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/neochn.webp"},{label:"圣诞狂欢",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/xmas.webp"},{label:"灯火年味",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/cny.webp"},{label:"欢乐年味",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/cnyjoy.webp"},{label:"小香风",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/ccchic.webp"},{label:"学院风",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/preppy.webp"},{label:"英伦风",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/british.webp"},{label:"原生态",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/organic.webp"},{label:"温馨家居",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/cozyhome.webp"},{label:"文艺小清新",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/litfresh.webp"},{label:"卡通可爱",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/kawaii.webp"},{label:"酷帅街头",image:"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/aesthetic/streetcool.webp"}]},
    ],
  },
  {
    id:"s4", title:"AI配景",
    fields:[
      {id:"setfission-f6",kind:"pills",label:"AI配景",defaultValue:"不指定",options:[{"label":"不指定"},{"label":"AI识图适配"},{"label":"自行选择"}]},
    ],
  },
  {
    id:"s5", title:"裂变维度",
    fields:[
      {id:"setfission-f7",kind:"pills",label:"裂变维度",defaultValue:"单图",options:[{"label":"单图","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/layout/single.webp"},{"label":"4宫格","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/layout/grid4.webp"},{"label":"9宫格","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/set-fission/layout/grid9.webp"}]},
    ],
  },
  {
    id:"s6", title:"保持不变",
    fields:[
      {id:"setfission-f8",kind:"pills",label:"保持不变",multiple:true,defaultValue:["人物身份","服装款式","主色调"],options:[{"label":"人物身份"},{"label":"服装款式"},{"label":"主色调"},{"label":"随身道具"}]},
      {id:'setfission-lock',kind:'switch',label:'人物结构保真',defaultValue:false},
      {id:'setfission-assoc',kind:'switch',label:'智能联想',defaultValue:false},
    ],
  },
  {
    id:"s7", title:"补充要求",
    fields:[
      {id:"setfission-f9",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：整套色调偏莫兰迪；不要出背面图；背景保持干净……",maxLength:500},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"3:4"},"count":{"label":"每个方向张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "garment-recolor": {
    slug:"garment-recolor",
    title:"服饰换色",
    help:"上传服饰图，指定要换的颜色，一键更换服饰配色，无需重新拍摄",
    uploads:[
    {"id":"u1","label":"上传模特图","required":true,"max":8,"tips":["建议上传单人正面/侧面全身照，背景简洁、人物清晰"],"samples":[{"name":"m1","url":"https://cos.huotu333.cn/images/tryon/model/m1.png"},{"name":"m2","url":"https://cos.huotu333.cn/images/tryon/model/m2.png"},{"name":"m3","url":"https://cos.huotu333.cn/images/tryon/model/m3.png"},{"name":"m4","url":"https://cos.huotu333.cn/images/tryon/model/m4.png"},{"name":"m5","url":"https://cos.huotu333.cn/images/tryon/model/m5.png"},{"name":"m6","url":"https://cos.huotu333.cn/assets/sample-6/m6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"颜色",
    fields:[
      {id:'garmentrecolor-f0',kind:'color',label:'颜色',multiple:true,required:true,maxSelect:6,defaultValue:[]},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"自动比例"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "body-adjust": {
    slug:"body-adjust",
    title:"模特塑形",
    help:"上传一张或多张自己的模特图，选择变瘦 / 变胖 / 局部围度，或填写其他体型要求，AI 保持脸、服装、姿势与背景不变，只调整身材",
    uploads:[
    {"id":"u1","label":"上传模特图","required":true,"max":10,"tips":["jpg、png、webp 格式，不超过 20M，建议正面视图","支持上传正面的单人模特图，不支持多人模特图","人物主体清晰、肢体无遮挡，生成效果更稳定","推荐分辨率 1024×1024，最佳宽高比 1.5，不超过 2","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"m1","url":"https://cos.huotu333.cn/images/tryon/model/m1.png"},{"name":"m2","url":"https://cos.huotu333.cn/images/tryon/model/m2.png"},{"name":"m3","url":"https://cos.huotu333.cn/images/tryon/model/m3.png"},{"name":"m4","url":"https://cos.huotu333.cn/images/tryon/model/m4.png"},{"name":"m5","url":"https://cos.huotu333.cn/images/tryon/model/m5.png"},{"name":"m6","url":"https://cos.huotu333.cn/assets/sample-6/m6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"整体身材", required:true,
    fields:[
      {id:'bodyadjust-f0',kind:'cards',label:'整体身材',required:true,multiple:true,countUnit:'档',
        hint:'可多选：每选一档，每张模特图就会各出一组结果，生成张数和点数按选择数量累加。',
        options:[
          {label:'明显变瘦',desc:'全身收一到两档，腰腹腿臂同步变细',image:'https://img-oss.kkfapiao.com/pdftools/design/assets/body-adjust/slim.webp'},
          {label:'微瘦一档',desc:'轻微收身，仍像同一个人',image:'https://img-oss.kkfapiao.com/pdftools/design/assets/body-adjust/slimish.webp'},
          {label:'微胖一档',desc:'轻微丰满，上下身体量一致',image:'https://img-oss.kkfapiao.com/pdftools/design/assets/body-adjust/plusish.webp'},
          {label:'明显变胖',desc:'原图基础上胖一到两码，仍是日常身材，不是大码',image:'https://img-oss.kkfapiao.com/pdftools/design/assets/body-adjust/plus.webp'},
          {label:'大码丰满',desc:'大码体型（XL–2XL），比「明显变胖」再满一档',image:'https://img-oss.kkfapiao.com/pdftools/design/assets/body-adjust/plus-size.webp'},
          {label:'超大码',desc:'超大码全身（约 3XL+），比大码再升一档',image:'https://img-oss.kkfapiao.com/pdftools/design/assets/body-adjust/extra-plus.webp'},
        ]},
    ],
  },
  {
    id:"s2", title:"局部微调",
    fields:[
      {id:'bodyadjust-f1',hint:'在整体身材基础上，再单独调整某个部位，可多选。',kind:"pills",label:"局部微调",multiple:true,defaultValue:[],options:[{"label":"腰更细"},{"label":"腰更丰"},{"label":"臀更翘"},{"label":"臀更收"},{"label":"胸更丰"},{"label":"胸更平"},{"label":"手臂更细"},{"label":"手臂更粗"},{"label":"大腿更细"},{"label":"大腿更粗"},{"label":"小腿更细"},{"label":"小腿更粗"},{"label":"肩更窄"},{"label":"肩更宽"}]},
    ],
  },
  {
    id:"s3", title:"其他体态",
    fields:[
      {id:'bodyadjust-f2',hint:'整体观感上的微调，例如看起来更高、更有线条，可多选。',kind:"pills",label:"其他体态",multiple:true,defaultValue:[],options:[{"label":"看起来更高"},{"label":"更娇小"},{"label":"更有线条"},{"label":"更柔软圆润"},{"label":"脖子更细"}]},
    ],
  },
  {
    id:"s4", title:"补充要求",
    fields:[
      {id:"bodyadjust-f3",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：腰腹再收一圈，腿不要细，上下身体量一致；脖子保持原样……",maxLength:500,hint:'补充体型细节，例如腰腹再收一圈、腿不要细、上下身体量一致，或某部位保持原样。'},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"自动比例"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "change-pose": {
    slug:"change-pose",
    title:"模特换姿势",
    help:"上传一张模特图，选择目标姿势，一键生成多种姿势的模特套图，告别单图困境",
    uploads:[
    {"id":"u1","label":"上传模特图","required":true,"max":6,"tips":["建议上传单人正面/侧面全身照，背景简洁、人物清晰。推荐示例可多选，每张各出一套姿势"],"samples":[{"name":"m1","url":"https://cos.huotu333.cn/images/tryon/model/m1.png"},{"name":"m2","url":"https://cos.huotu333.cn/images/tryon/model/m2.png"},{"name":"m3","url":"https://cos.huotu333.cn/images/tryon/model/m3.png"},{"name":"m4","url":"https://cos.huotu333.cn/images/tryon/model/m4.png"},{"name":"m5","url":"https://cos.huotu333.cn/images/tryon/model/m5.png"},{"name":"m6","url":"https://cos.huotu333.cn/assets/sample-6/m6.png"}]},
    {"id":"u-pose","label":"姿势参考图","required":true,"max":30,"tips":["可从姿势库勾选，也可本地上传自己的姿势参考图","模特图与姿势参考图里的人物 / 衣服不会被带入结果，只借鉴姿势与身体朝向","每个姿势出一组"],"samples":[],"description":"选择目标姿势的模特图（可多选）","visibleWhen":{"field":"参考姿势","values":["以图换姿"]},"section":"参考姿势"}
    ],
    sections:[
  {
    id:"s1", title:"参考姿势", hint:"点选角度或手势会切换到文字换姿。每个角度与每种手势组合成一组；以图换姿按参考图逐张计算。",
    fields:[
      {id:"changepose-f3",kind:"tabs",label:"参考姿势",defaultValue:"智能换姿",options:[{"label":"智能换姿"},{"label":"文字换姿"},{"label":"以图换姿"}]},
      {id:"changepose-f0",kind:"tiles",label:"构图范围",defaultValue:"按原图可见范围",options:[{"label":"按原图可见范围","desc":"只改姿势，半身 / 七分身仍按原图截取，不补全身"},{"label":"AI 扩成全身","desc":"自动补出原图看不见的下肢与鞋子，出全身商拍"}]},
      {id:"changepose-f1",kind:"pills",multiple:true,label:"快捷角度",options:[{"label":"正侧背一套"},{"label":"正面"},{"label":"侧面"},{"label":"背面"}]},
      {id:"changepose-f2",kind:"pills",multiple:true,label:"快捷手势",options:[{"label":"自然垂手"},{"label":"单手叉腰"},{"label":"单手插兜"},{"label":"轻捏衣角"},{"label":"轻拨头发"},{"label":"整理衣领"},{"label":"走动摆臂"}]},
      {id:"changepose-desc",kind:"textarea",label:"姿势描述",defaultValue:"",placeholder:"描述目标姿势；想一次生成多组，用换行或「|」分隔，例如：叉腰站姿 | 回眸浅笑",maxLength:2000,visibleWhen:{"field":"参考姿势","values":["文字换姿"]}},
    ],
  },
  {
    id:"s2", title:"附加功能",
    fields:[
      {id:"changepose-f4",kind:"switch",label:"爆款风格推荐",desc:"根据模特图分析电商爆款趋势，给出 4 组风格；勾选后每种风格各出一遍。不勾选则只让姿态与神态更自然松弛。",defaultValue:false},
    ],
  },
  {
    id:"s3", title:"补充要求",
    fields:[
      {id:"changepose-f5",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：保留原图手持物与连接关系；裤腿图文大小位置不变；不要双手插兜……",maxLength:500},
    ],
  },
  {
    id:"s4", title:"专业摄影控制（机位 / 景别 / 布光 / 镜头 / 景深 / 背景）",
    fields:[
      {id:"changepose-f6",kind:"pills",label:"机位角度",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"平视"},{"label":"略俯拍"},{"label":"正俯拍"},{"label":"仰拍"},{"label":"低角度特写"},{"label":"侧拍"},{"label":"四分之三侧"},{"label":"过肩视觉"},{"label":"背面"}]},
      {id:"changepose-f7",kind:"pills",label:"景别（镜头拉近拉远）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"远景"},{"label":"全身"},{"label":"七分身"},{"label":"半身"},{"label":"特写"}]},
      {id:"changepose-f8",kind:"pills",label:"布光",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"柔光顺光"},{"label":"逆光"},{"label":"侧逆光"},{"label":"侧光"},{"label":"自然窗光"},{"label":"黄昏暖光"},{"label":"棚拍均匀光"},{"label":"硬光高对比"}]},
      {id:"changepose-f9",kind:"pills",label:"镜头（焦段 / 机位）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"标准机位"},{"label":"长焦压缩"},{"label":"广角透视"},{"label":"微距镜头"}]},
      {id:"changepose-f10",kind:"pills",label:"景深",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"全景清晰"},{"label":"自然景深"},{"label":"浅景深虚化"}]},
      {id:"changepose-f11",kind:"pills",label:"背景",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"保持原背景"},{"label":"纯色影棚"},{"label":"真实室内"},{"label":"城市街景"},{"label":"自然户外"},{"label":"背景柔焦"}]},
      {id:"change-pose-lock",kind:"switch",label:"人物 / 商品结构保真",desc:"减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变",defaultValue:false},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"自动比例"},"count":{"label":"每套张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"},"totalHint":"=4 组姿势 × 每组 1 张 = 共 4 张"},
  },
  "camera-lens": {
    slug:"camera-lens",
    title:"相机镜头",
    help:"上传一张模特或商品原图，选择相机角度、景别，还可选镜头、滤镜与布光；AI 保持人物、服装与姿势不变，按新机位与所选摄影参数重新出图",
    uploads:[
    {"id":"u1","label":"上传原图","required":true,"max":8,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"ws-top-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-top-1.png"},{"name":"ws-dress-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-dress-1.png"},{"name":"ws-jacket-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-jacket-1.png"},{"name":"ws-hat-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-hat-1.png"},{"name":"ws-bag-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-bag-1.png"},{"name":"ws-necklace-1","url":"https://cos.huotu333.cn/assets/wb-samples/ws-necklace-1.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"拍摄角度",
    fields:[
      {id:"cameralens-f0",kind:"tiles",label:"拍摄角度 CAMERA ANGLE",defaultValue:"侧拍",options:[{"label":"正视角","image":"https://cos.huotu333.cn/assets/lens/angle/front.webp"},{"label":"微仰拍","image":"https://cos.huotu333.cn/assets/lens/angle/slight-low.webp"},{"label":"侧拍","image":"https://cos.huotu333.cn/assets/lens/angle/side.webp"},{"label":"超低仰拍","image":"https://cos.huotu333.cn/assets/lens/angle/extreme-low.webp"},{"label":"微俯拍","image":"https://cos.huotu333.cn/assets/lens/angle/slight-high.webp"},{"label":"仰拍","image":"https://cos.huotu333.cn/assets/lens/angle/low.webp"},{"label":"超高俯拍","image":"https://cos.huotu333.cn/assets/lens/angle/extreme-high.webp"},{"label":"背面","image":"https://cos.huotu333.cn/assets/cl-opt/angle/back.webp"},{"label":"四分之三侧","image":"https://cos.huotu333.cn/assets/cl-opt/angle/three-quarter.webp"},{"label":"过肩视角","image":"https://cos.huotu333.cn/assets/cl-opt/angle/over-shoulder.webp"}]},
    ],
  },
  {
    id:"s2", title:"相机景别",
    fields:[
      {id:"cameralens-f1",kind:"tiles",label:"相机景别 CAMERA SHOT",defaultValue:"中景",options:[{"label":"超大远景","image":"https://cos.huotu333.cn/assets/lens/shot/extreme-long.webp"},{"label":"大远景","image":"https://cos.huotu333.cn/assets/lens/shot/long.webp"},{"label":"远景","image":"https://cos.huotu333.cn/assets/lens/shot/wide.webp"},{"label":"中景","image":"https://cos.huotu333.cn/assets/lens/shot/medium.webp"},{"label":"近景","image":"https://cos.huotu333.cn/assets/lens/shot/close.webp"},{"label":"头肩特写","image":"https://cos.huotu333.cn/assets/lens/shot/head-shoulder.webp"},{"label":"上半身特写","image":"https://cos.huotu333.cn/assets/lens/shot/upper.webp"},{"label":"下半身特写","image":"https://cos.huotu333.cn/assets/lens/shot/lower.webp"},{"label":"面部特写","image":"https://cos.huotu333.cn/assets/cl-opt/shot/face.webp"},{"label":"手部特写","image":"https://cos.huotu333.cn/assets/cl-opt/shot/hands.webp"},{"label":"腰部特写","image":"https://cos.huotu333.cn/assets/cl-opt/shot/waist.webp"},{"label":"脚部特写","image":"https://cos.huotu333.cn/assets/cl-opt/shot/feet.webp"}]},
    ],
  },
  {
    id:"s3", title:"拍摄镜头",
    fields:[
      {id:"cameralens-f2",kind:"tiles",label:"拍摄镜头 SHOOTING LENS",allowDeselect:true,hint:"选填 · 再点一次取消",options:[{"label":"标准镜头","image":"https://cos.huotu333.cn/assets/cl-opt/lens/standard.webp"},{"label":"广角镜头","image":"https://cos.huotu333.cn/assets/cl-opt/lens/wide.webp"},{"label":"长焦镜头","image":"https://cos.huotu333.cn/assets/cl-opt/lens/tele.webp"},{"label":"微距镜头","image":"https://cos.huotu333.cn/assets/cl-opt/lens/macro.webp"},{"label":"鱼眼镜头","image":"https://cos.huotu333.cn/assets/cl-opt/lens/fisheye.webp"},{"label":"畸变镜头","image":"https://cos.huotu333.cn/assets/cl-opt/lens/distort.webp"}]},
    ],
  },
  {
    id:"s4", title:"滤镜",
    fields:[
      {id:"cameralens-f3",kind:"tiles",label:"滤镜 FILTER",allowDeselect:true,hint:"选填 · 再点一次取消",options:[{"label":"景深效果","image":"https://cos.huotu333.cn/assets/cl-opt/filter/dof.webp"},{"label":"噪点纹理","image":"https://cos.huotu333.cn/assets/cl-opt/filter/grain.webp"},{"label":"前景遮挡","image":"https://cos.huotu333.cn/assets/cl-opt/filter/foreground.webp"},{"label":"复古胶片","image":"https://cos.huotu333.cn/assets/cl-opt/filter/film.webp"},{"label":"高对比度","image":"https://cos.huotu333.cn/assets/cl-opt/filter/contrast.webp"},{"label":"黑白摄影","image":"https://cos.huotu333.cn/assets/cl-opt/filter/bw.webp"},{"label":"电影感","image":"https://cos.huotu333.cn/assets/cl-opt/filter/cinematic.webp"},{"label":"暖色调","image":"https://cos.huotu333.cn/assets/cl-opt/filter/warm.webp"},{"label":"冷色调","image":"https://cos.huotu333.cn/assets/cl-opt/filter/cool.webp"},{"label":"鲜艳","image":"https://cos.huotu333.cn/assets/cl-opt/filter/vivid.webp"}]},
    ],
  },
  {
    id:"s5", title:"布光方式",
    fields:[
      {id:"cameralens-f4",kind:"tiles",label:"布光方式 LIGHTING STYLE",allowDeselect:true,hint:"选填 · 再点一次取消",options:[{"label":"自然光","image":"https://cos.huotu333.cn/assets/cl-opt/light/natural.webp"},{"label":"柔光箱","image":"https://cos.huotu333.cn/assets/cl-opt/light/softbox.webp"},{"label":"硬光","image":"https://cos.huotu333.cn/assets/cl-opt/light/hard.webp"},{"label":"轮廓光","image":"https://cos.huotu333.cn/assets/cl-opt/light/rim.webp"},{"label":"蝴蝶光","image":"https://cos.huotu333.cn/assets/cl-opt/light/butterfly.webp"},{"label":"伦勃朗光","image":"https://cos.huotu333.cn/assets/cl-opt/light/rembrandt.webp"},{"label":"分割光","image":"https://cos.huotu333.cn/assets/cl-opt/light/split.webp"},{"label":"电影感布光","image":"https://cos.huotu333.cn/assets/cl-opt/light/cinematic-light.webp"},{"label":"高调布光","image":"https://cos.huotu333.cn/assets/cl-opt/light/high-key.webp"},{"label":"低调布光","image":"https://cos.huotu333.cn/assets/cl-opt/light/low-key.webp"}]},
      {id:"camera-lens-lock",kind:"switch",label:"人物 / 商品结构保真",desc:"减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变",defaultValue:true},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"3:4"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "exclusive-shoot": {
    slug:"exclusive-shoot",
    title:"专属模特套拍",
    help:"选专属模特，上传 1～5 款服装，一次批量出正侧背 × 手势的整组商拍图",
    uploads:[
      {"id":"u1","label":"上传服装","required":true,"max":5,"tips":["每一张图算一款服装，最多 5 款；小码模特图、平铺图、人台图都可以","建议上传能看清整件的主图，款式、颜色、面料以这张图为准","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"示例阔腿裤","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/exclusive-shoot/pants.webp"},{"name":"示例小码衬衫","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/exclusive-shoot/shirt.webp"}]},
      {"id":"u2","label":"选择专属模特","required":true,"max":1,"tips":[],"samples":[{"name":"示例大码模特","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/exclusive-shoot/model.webp"}],"picker":"model","description":"从「我的定制」选一位模特，或上传自己的模特图"},
      ...["action", "hair", "headwear", "jewelry", "bag", "shoes", "outfit", "bg"].map(key => ({
        id: "exclusive-" + key + "-image", label: "参考图", max: 1, tips: [], samples: [],
      }))
    ],
    sections:[
      {id:"s1",title:"模特体型数据",fields:[
        {id:"exclusive-size",kind:"select",label:"码数",defaultValue:"",choices:["S-M","L","XL","2XL","3XL","4XL","5XL","6XL"]},
        {id:"exclusive-height",kind:"number",label:"身高",defaultValue:"",max:300},
        {id:"exclusive-weight",kind:"number",label:"体重",defaultValue:"",max:300},
        {id:"exclusive-bust",kind:"number",label:"胸围",defaultValue:"",max:300},
        {id:"exclusive-waist",kind:"number",label:"腰围",defaultValue:"",max:300},
        {id:"exclusive-hip",kind:"number",label:"臀围",defaultValue:"",max:300},
        {id:"exclusive-size-note",kind:"textarea",label:"体型补充",defaultValue:"",maxLength:80,placeholder:"如梨形身材，臀腿偏丰满，小腿不要变粗"}
      ]},
      {id:"s2",title:"机位与手势",fields:[
        {id:"exclusive-camera",kind:"pills",label:"机位",multiple:true,defaultValue:["正面","正侧面","背面"],options:[{"label":"正面"},{"label":"45° 侧前"},{"label":"正侧面"},{"label":"背面"}]},
        {id:"exclusive-gesture",kind:"pills",label:"手势",multiple:true,defaultValue:["自然垂手"],options:[{"label":"自然垂手"},{"label":"单手叉腰"},{"label":"单手插兜"},{"label":"轻捏衣角"},{"label":"轻拨头发"},{"label":"整理衣领"},{"label":"走动摆臂"}]},
        {id:"exclusive-combo",kind:"tabs",label:"组合",defaultValue:"全组合",options:[{"label":"全组合"},{"label":"一一配对"}]},
        {id:"exclusive-shot",kind:"tabs",label:"景别",defaultValue:"全身",options:[{"label":"全身"},{"label":"七分身"},{"label":"半身"}]},
        {id:"exclusive-action",kind:"textarea",label:"参考动作",defaultValue:"",maxLength:200,placeholder:"用来对准复杂姿势。上传参考图，或只写要做什么动作"}
      ]},
      {id:"s3",title:"造型元素",fields:[
        {id:"exclusive-hair",kind:"tabs",label:"发型",defaultValue:"同定妆照",options:[{"label":"同定妆照"},{"label":"文字描述"},{"label":"参考图取"}]},
        {id:"exclusive-headwear",kind:"tabs",label:"头饰 / 帽子",defaultValue:"不戴",options:[{"label":"不戴"},{"label":"文字描述"},{"label":"参考图取"}]},
        {id:"exclusive-jewelry",kind:"tabs",label:"首饰",defaultValue:"同定妆照",options:[{"label":"同定妆照"},{"label":"文字描述"},{"label":"参考图取"}]},
        {id:"exclusive-bag",kind:"tabs",label:"包",defaultValue:"不拿包",options:[{"label":"不拿包"},{"label":"文字描述"},{"label":"参考图取"}]},
        {id:"exclusive-shoes",kind:"tabs",label:"鞋子",defaultValue:"AI 搭配",options:[{"label":"AI 搭配"},{"label":"文字描述"},{"label":"参考图取"}]},
        {id:"exclusive-outfit",kind:"tabs",label:"搭配服装",defaultValue:"AI 搭配",options:[{"label":"AI 搭配"},{"label":"文字描述"},{"label":"参考图取"}]}
      ]},
      {id:"s4",title:"背景",fields:[
        {id:"exclusive-bg",kind:"tabs",label:"背景",defaultValue:"纯色影棚",options:[{"label":"纯色影棚"},{"label":"场景库"},{"label":"文字描述"},{"label":"参考图匹配"}]},
        {id:"exclusive-solid",kind:"swatches",label:"影棚色",defaultValue:"浅灰",options:["纯白","浅灰","暖米","奶油","浅粉","雾蓝","燕麦","深灰"].map(label => ({label}))},
        {id:"exclusive-bg-text",kind:"textarea",label:"背景描述",defaultValue:"",maxLength:300,placeholder:"描述想要的背景"},
        {id:"exclusive-notes",kind:"textarea",label:"补充要求",defaultValue:"",maxLength:500,placeholder:"选填，对每一张生效"}
      ]}
    ],
    outputs:{ratio:{options:["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],defaultValue:"3:4"},count:{label:"生成张数",options:["1","2","3","4"],defaultValue:"1"},model:{options:["模型2.0","模型2.5"],defaultValue:"模型2.0"},resolution:{options:["1K","2K","4K"],defaultValue:"1K"}}
  },
  "shoe-tryon": {
    slug:"shoe-tryon",
    title:"鞋靴试穿",
    help:"鞋靴商品图 + 模特图，一键上脚商拍",
    uploads:[
    {"id":"u1","label":"鞋靴商品图","required":true,"max":6,"tips":["20M 以下，jpg、jpeg、png、avif 等常见格式"],"samples":[{"name":"sh1","url":"https://cos.huotu333.cn/images/tryon/shoe/sh1.png"},{"name":"sh2","url":"https://cos.huotu333.cn/images/tryon/shoe/sh2.png"},{"name":"sh3","url":"https://cos.huotu333.cn/images/tryon/shoe/sh3.png"},{"name":"sh4","url":"https://cos.huotu333.cn/images/tryon/shoe/sh4.png"},{"name":"sh5","url":"https://cos.huotu333.cn/images/tryon/shoe/sh5.png"},{"name":"sh6","url":"https://cos.huotu333.cn/assets/sample-6/sh6.png"}]},
    {"id":"u2","label":"选择模特参考图","required":true,"max":6,"tips":[],"samples":[],"picker":"model","description":"成图默认沿用该图的人物、角度与场景，只换脚上的鞋"}
    ],
    sections:[
  {
    id:"s1", title:"鞋靴商品图", required:true,
    fields:[
      {id:"shoetryon-f0",kind:"tabs",label:"视角模式",required:true,defaultValue:"单视角图",options:[{"label":"单视角图"},{"label":"多视角图"}]},
    ],
  },
  {
    id:"s2", title:"专业摄影控制（机位 / 景别 / 布光 / 镜头 / 景深 / 背景）",
    fields:[
      {id:"shoetryon-f1",kind:"pills",label:"机位角度",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"平视"},{"label":"略俯拍"},{"label":"正俯拍"},{"label":"仰拍"},{"label":"低角度特写"},{"label":"侧拍"},{"label":"四分之三侧"},{"label":"过肩视觉"},{"label":"背面"}]},
      {id:"shoetryon-f2",kind:"pills",label:"景别（镜头拉近拉远）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"远景"},{"label":"全身"},{"label":"七分身"},{"label":"半身"},{"label":"特写"}]},
      {id:"shoetryon-f3",kind:"pills",label:"布光",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"柔光顺光"},{"label":"逆光"},{"label":"侧逆光"},{"label":"侧光"},{"label":"自然窗光"},{"label":"黄昏暖光"},{"label":"棚拍均匀光"},{"label":"硬光高对比"}]},
      {id:"shoetryon-f4",kind:"pills",label:"镜头（焦段 / 机位）",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"标准机位"},{"label":"长焦压缩"},{"label":"广角透视"},{"label":"微距镜头"}]},
      {id:"shoetryon-f5",kind:"pills",label:"景深",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"全景清晰"},{"label":"自然景深"},{"label":"浅景深虚化"}]},
      {id:"shoetryon-f6",kind:"pills",label:"背景",defaultValue:"沿用主图",options:[{"label":"沿用主图"},{"label":"跟参考图"},{"label":"保持原背景"},{"label":"纯色影棚"},{"label":"真实室内"},{"label":"城市街景"},{"label":"自然户外"},{"label":"背景柔焦"}]},
      {id:"shoe-tryon-lock",kind:"switch",label:"人物 / 商品结构保真",desc:"减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变",defaultValue:false},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"3:4"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"},"totalHint":"共计 1 张"},
  },
};
