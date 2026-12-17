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
    {"id":"u2","label":"上传模特图","required":false,"max":1,"tips":["建议上传主体清晰、光线均匀的模特图。"],"samples":[{"name":"m1","url":"https://cos.huotu333.cn/images/tryon/model/m1.png"},{"name":"m2","url":"https://cos.huotu333.cn/images/tryon/model/m2.png"},{"name":"m3","url":"https://cos.huotu333.cn/images/tryon/model/m3.png"},{"name":"m4","url":"https://cos.huotu333.cn/images/tryon/model/m4.png"},{"name":"m5","url":"https://cos.huotu333.cn/images/tryon/model/m5.png"},{"name":"m6","url":"https://cos.huotu333.cn/assets/sample-6/m6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"拍摄角度", hint:"不选则由 AI 按商品品类挑合适的角度；鼠标移到选项上可看示例图",
    fields:[
      {id:"garmentset-f0",kind:"pills",label:"拍摄角度",defaultValue:"智能选择",options:[{"label":"智能选择"},{"label":"正面"},{"label":"侧面45度"},{"label":"正侧面"},{"label":"背面"},{"label":"平视正视"},{"label":"俯视30度"},{"label":"俯视45度"},{"label":"仰视30度"},{"label":"仰视45度"},{"label":"细节特写"}]},
    ],
  },
  {
    id:"s2", title:"商品卖点&要求",
    fields:[
      {id:"garmentset-f1",kind:"textarea",label:"商品卖点&要求",defaultValue:"",placeholder:"建议包含以下信息使更精准：\n1. 产品名称\n2. 核心卖点\n3. 适用人群\n4. 期望场景\n5. 具体参数\n（也可上传多视角商品图后点【AI 帮写】一键生成）",maxLength:2000,aiWrite:"1. 产品名称：法式针织开衫\n2. 核心卖点：柔软亲肤、显瘦廓形、百搭通勤\n3. 适用人群：20-35 岁都市女性\n4. 期望场景：通勤、咖啡店、周末出游"},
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
      {id:"garmentset-more6",kind:"textarea",label:"额外描述",defaultValue:"",placeholder:"补充语种、地区、平台、色系或字体要求（选填）",maxLength:600,aiWrite:"主标题使用醒目的手写体，副标题使用简洁无衬线体；整体色调偏浅灰与暖白，图片文案用简体中文。"},
    ],
  },
  {
    id:"s3", title:"画面取向", hint:"美只在光和景，货与上身效果守真。",
    fields:[
      {id:"garmentset-f2",kind:"tabs",label:"画面取向",defaultValue:"平衡",options:[{"label":"宣传大片"},{"label":"平衡"},{"label":"真实试穿"}]},
    ],
  },
  {
    id:"s4", title:"补充要求",
    fields:[
      {id:"garmentset-f3",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：整套色调偏莫兰迪；不要换鞋；背景保持影棚白……",maxLength:500,aiWrite:"整套色调偏莫兰迪；不要换鞋；背景保持影棚白；突出面料质感与版型。"},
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
    {"id":"u1","label":"上传服饰图","required":true,"max":10,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[]},
    {"id":"u2","label":"上传场景图","required":false,"max":6,"tips":["建议上传光线清晰、构图完整的场景图。"],"samples":[{"name":"s1","url":"https://cos.huotu333.cn/images/tryon/scene/s1.png"},{"name":"s2","url":"https://cos.huotu333.cn/images/tryon/scene/s2.png"},{"name":"s3","url":"https://cos.huotu333.cn/images/tryon/scene/s3.png"},{"name":"s4","url":"https://cos.huotu333.cn/images/tryon/scene/s4.png"},{"name":"s5","url":"https://cos.huotu333.cn/images/tryon/scene/s5.png"},{"name":"s6","url":"https://cos.huotu333.cn/assets/sample-6/s6.png"}]}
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
      {id:"lookbook-f1",kind:"textarea",label:"商品卖点&要求",defaultValue:"",placeholder:"建议包含以下信息使更精准：\n1. 产品名称\n2. 核心卖点\n3. 适用人群\n4. 期望场景\n5. 具体参数\n（也可上传多视角商品图后点【AI 帮写】一键生成）",maxLength:2000,aiWrite:"1. 产品名称：法式针织开衫\n2. 核心卖点：柔软亲肤、显瘦廓形、百搭通勤\n3. 适用人群：20-35 岁都市女性\n4. 期望场景：通勤、咖啡店、周末出游"},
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
      {id:"lookbook-more6",kind:"textarea",label:"额外描述",defaultValue:"",placeholder:"补充语种、地区、平台、色系或字体要求（选填）",maxLength:600,aiWrite:"主标题使用醒目的手写体，副标题使用简洁无衬线体；整体色调偏浅灰与暖白，图片文案用简体中文。"},
    ],
  },
  {
    id:"s3", title:"画面取向", hint:"美只在光和景，货与上身效果守真。",
    fields:[
      {id:"lookbook-f2",kind:"tabs",label:"画面取向",defaultValue:"平衡",options:[{"label":"宣传大片"},{"label":"平衡"},{"label":"真实试穿"}]},
    ],
  },
  {
    id:"s4", title:"补充要求",
    fields:[
      {id:"lookbook-f3",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：场景偏日落暖光；保留手持咖啡；文案少一点……",maxLength:500,aiWrite:"整套色调偏莫兰迪；不要换鞋；背景保持影棚白；突出面料质感与版型。"},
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
    {"id":"u1","label":"上传款式图","required":true,"max":10,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"scm1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/scene-match/sample-1.webp"},{"name":"scm2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/scene-match/sample-2.webp"},{"name":"scm3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/scene-match/sample-3.webp"}]}
    ],
    sections:[
  {
    id:"s1", title:"配景方式", hint:"AI识图适配：按服装品类从场景库挑地点；自行选择场景大类与细分点位。",
    fields:[
      {id:"scenematch-f0",kind:"pills",label:"配景方式",defaultValue:"AI识图适配",options:[{"label":"AI识图适配"},{"label":"自行选择"}]},
      {id:"scenematch-big",kind:"select",label:"场景大类",placeholder:"请选择场景大类",choices:["自然外景","特色室内实景","都市公共与出行空间","运动与专业场地","影棚布景","国风中式专属场景","复古怀旧场景","泳衣专属场景","家居服专属场景","日常休闲装场景","童装专属场景","商务正装职业装专属场景","婚纱宴会礼服场景","功能性劳保工装场景","冬季冰雪专属场景","舞台演出秀场场景","街头潮流文化场景","露营旅居场景","水上水下场景","艺术装置网红打卡空间","农场田园场景","复古交通工具场景","集装箱工业美学场景","烘焙美食小店场景","文创手作工作室场景","马厩与马术训练场","农作物温室大棚场景","复古游乐场馆场景","休闲港口码头场景","热气球营地场景","草原牧场场景","复古报刊亭老式小卖部","琴房与艺术画室场景","葡萄酒庄场景","地下艺术隧道场景","学院校园场景","日式和风场景","韩屋朝鲜族传统建筑场景","异域风情场景","雨天雾天特殊天气场景","夜景霓虹赛博朋克街区","大型城市地标广场现代幕墙场景","欧式教堂婚礼场地场景","电影院复古放映厅场景","花市鲜花店场景","快闪店时装展会场景","复古理发店胶片店场景","未来感科技置景场景","军事战术风格场景","宠物主题场景"],visibleWhen:{"field":"配景方式","values":["自行选择"]}},
      {id:"scenematch-spot",kind:"pills",label:"细分点位",visibleWhen:{"field":"场景大类","values":["自然外景","特色室内实景","都市公共与出行空间","运动与专业场地","影棚布景","国风中式专属场景","复古怀旧场景","泳衣专属场景","家居服专属场景","日常休闲装场景","童装专属场景","商务正装职业装专属场景","婚纱宴会礼服场景","功能性劳保工装场景","冬季冰雪专属场景","舞台演出秀场场景","街头潮流文化场景","露营旅居场景","水上水下场景","艺术装置网红打卡空间","农场田园场景","复古交通工具场景","集装箱工业美学场景","烘焙美食小店场景","文创手作工作室场景","马厩与马术训练场","农作物温室大棚场景","复古游乐场馆场景","休闲港口码头场景","热气球营地场景","草原牧场场景","复古报刊亭老式小卖部","琴房与艺术画室场景","葡萄酒庄场景","地下艺术隧道场景","学院校园场景","日式和风场景","韩屋朝鲜族传统建筑场景","异域风情场景","雨天雾天特殊天气场景","夜景霓虹赛博朋克街区","大型城市地标广场现代幕墙场景","欧式教堂婚礼场地场景","电影院复古放映厅场景","花市鲜花店场景","快闪店时装展会场景","复古理发店胶片店场景","未来感科技置景场景","军事战术风格场景","宠物主题场景"]},cascade:{"control":"场景大类","map":{"自然外景":["湖边芦苇","浅滩溪流","海边礁石","沙滩","山脊乱石坡","草甸戈壁","水杉桦树林荫道","梧桐林荫道","茶园","竹林"],"特色室内实景":["咖啡厅","清吧","高级酒店客房走廊露台","LOFT公寓落地窗书房","中古家具展厅","美术馆长廊","书店图书馆","复古剧院拱形回廊","玻璃阳光花房"],"都市公共与出行空间":["奢侈品商场中庭扶梯","写字楼大堂架空连廊","人行天桥滨江步道","城市天台","高架桥下高端地下车库","车内","机场VIP厅机舱","高铁站老火车站","会展中心长廊"],"运动与专业场地":["塑胶跑道","滨江骑行绿道","滑板泵道","篮球场","羽毛球场","落地窗健身房","室内攀岩馆","泳池及池边","林间徒步木栈道"],"影棚布景":["纯白浅灰无影棚","深灰水泥布景","卡拉拉大理石高台","黑色镜面反光台","米灰柔光渐变穹顶","水波纹水景布景","原木粗陶布景","黑白几何块体布景"],"国风中式专属场景":["古典园林亭台月亮门","白墙黛瓦古村落","古寺庙禅院","新中式茶室"],"复古怀旧场景":["旧厂房老式洋房","复古胶片街道","老式霓虹灯街区","复古台球厅保龄球馆","老式音像店"],"泳衣专属场景":["白沙滩海湾","海边礁石","户外无边泳池","山间清潭","酒店轻奢浴室浴缸","室内恒温泳池","影棚水波纹布景"],"家居服专属场景":["简约公寓卧室","原木客厅","飘窗阳台纱帘","轻奢酒店客房","开放式厨房餐厅","干湿分离浴室","别墅小庭院露台"],"日常休闲装场景":["简约住宅客厅卧室","干净社区街道","城市公园草坪步道","滨江绿道","人行天桥","社区干净露天停车场","咖啡店日系杂货铺","近郊林荫道"],"童装专属场景":["低饱和儿童房","阅读绘本馆","小型儿童游戏棚软垫区","城市大草坪低饱和小花田","农场菜地","林间浅小溪浅水区","简约儿童乐园滑梯"],"商务正装职业装专属场景":["简约总裁办公室","落地玻璃窗会议室","简约商务茶室","企业园区广场商务道路","机场商务候机厅"],"婚纱宴会礼服场景":["高端宴会厅水晶大厅","欧式教堂礼堂","别墅旋转楼梯","庄园大草坪","花海","古堡庭院","影棚烟雾大柔光布景"],"功能性劳保工装场景":["标准化干净车间","合规仓储货架仓库","码头堆场","市政户外作业场地"],"冬季冰雪专属场景":["滑雪场雪道缆车","雪松林","冰封湖面冰瀑","城市积雪街道","雪地小木屋"],"舞台演出秀场场景":["音乐节舞台Livehouse","T台走秀通道","复古舞池"],"街头潮流文化场景":["大型涂鸦墙","集装箱涂鸦园区","霓虹夜景街区","金属卷帘门","天台涂鸦区桥下涂鸦墙"],"露营旅居场景":["天幕帐篷营地折叠椅","房车营地","林间野餐垫"],"水上水下场景":["泳池水下浅水区","冲浪海岸","透明无边泳池日落"],"艺术装置网红打卡空间":["美术馆大型艺术装置","莫兰迪几何色块墙","弧形镜面极简水泥展厅"],"农场田园场景":["菜园麦田向日葵大田","干草堆木栅栏","果园","农场畜舍外围"],"复古交通工具场景":["复古老爷车甲壳虫老式面包车","复古蒸汽小火车车厢站台","复古帆船"],"集装箱工业美学场景":["艺术化彩色集装箱堆场","金属货柜墙面"],"烘焙美食小店场景":["面包房甜品工坊"],"文创手作工作室场景":["陶艺木工织物手作工坊"],"马厩与马术训练场":["白色马场围栏草坪","原木马厩隔间"],"农作物温室大棚场景":["透光塑料大棚作物行间"],"复古游乐场馆场景":["复古保龄球馆","老式旱冰场"],"休闲港口码头场景":["游船栈桥白色浮桥"],"热气球营地场景":["清晨热气球地面营地"],"草原牧场场景":["平坦大草原开阔地平线"],"复古报刊亭老式小卖部":["低饱和老式街边小店门面"],"琴房与艺术画室场景":["钢琴房画室"],"葡萄酒庄场景":["葡萄藤长廊","酒窖石墙橡木酒桶"],"地下艺术隧道场景":["长隧道墙面彩绘涂鸦"],"学院校园场景":["教室阶梯教室","教学楼走廊","操场看台","校园梧桐道","校门口"],"日式和风场景":["日式庭院枯山水","和室障子门","石灯笼小径"],"韩屋朝鲜族传统建筑场景":["传统韩屋青瓦木窗矮墙"],"异域风情场景":["摩洛哥花纹庭院彩色瓷砖","藤编软装灯饰店"],"雨天雾天特殊天气场景":["江南烟雨小巷雨天街道","雨滴车窗","晨雾竹林雾面湖畔"],"夜景霓虹赛博朋克街区":["老城夜市招牌彩色灯箱"],"大型城市地标广场现代幕墙场景":["城市雕塑广场镜面玻璃异形建筑"],"欧式教堂婚礼场地场景":["教堂中庭哥特拱门长椅","城堡花园拱门"],"电影院复古放映厅场景":["老式影院座椅胶片墙海报灯箱"],"花市鲜花店场景":["鲜花档口成片花墙"],"快闪店时装展会场景":["品牌快闪空间展会陈列区商场中庭装置"],"复古理发店胶片店场景":["复古理发椅旋转灯柱胶片冲印店"],"未来感科技置景场景":["银白色弧形墙LED灯带亚克力太空舱"],"军事战术风格场景":["战术训练场伪装网铁网围墙安全丛林"],"宠物主题场景":["宠物咖啡厅公园遛狗区域宠物店"]}},options:[{"label":"湖边芦苇"},{"label":"浅滩溪流"},{"label":"海边礁石"},{"label":"沙滩"},{"label":"山脊乱石坡"},{"label":"草甸戈壁"},{"label":"水杉桦树林荫道"},{"label":"梧桐林荫道"},{"label":"茶园"},{"label":"竹林"},{"label":"咖啡厅"},{"label":"清吧"},{"label":"高级酒店客房走廊露台"},{"label":"LOFT公寓落地窗书房"},{"label":"中古家具展厅"},{"label":"美术馆长廊"},{"label":"书店图书馆"},{"label":"复古剧院拱形回廊"},{"label":"玻璃阳光花房"},{"label":"奢侈品商场中庭扶梯"},{"label":"写字楼大堂架空连廊"},{"label":"人行天桥滨江步道"},{"label":"城市天台"},{"label":"高架桥下高端地下车库"},{"label":"车内"},{"label":"机场VIP厅机舱"},{"label":"高铁站老火车站"},{"label":"会展中心长廊"},{"label":"塑胶跑道"},{"label":"滨江骑行绿道"},{"label":"滑板泵道"},{"label":"篮球场"},{"label":"羽毛球场"},{"label":"落地窗健身房"},{"label":"室内攀岩馆"},{"label":"泳池及池边"},{"label":"林间徒步木栈道"},{"label":"纯白浅灰无影棚"},{"label":"深灰水泥布景"},{"label":"卡拉拉大理石高台"},{"label":"黑色镜面反光台"},{"label":"米灰柔光渐变穹顶"},{"label":"水波纹水景布景"},{"label":"原木粗陶布景"},{"label":"黑白几何块体布景"},{"label":"古典园林亭台月亮门"},{"label":"白墙黛瓦古村落"},{"label":"古寺庙禅院"},{"label":"新中式茶室"},{"label":"旧厂房老式洋房"},{"label":"复古胶片街道"},{"label":"老式霓虹灯街区"},{"label":"复古台球厅保龄球馆"},{"label":"老式音像店"},{"label":"白沙滩海湾"},{"label":"户外无边泳池"},{"label":"山间清潭"},{"label":"酒店轻奢浴室浴缸"},{"label":"室内恒温泳池"},{"label":"影棚水波纹布景"},{"label":"简约公寓卧室"},{"label":"原木客厅"},{"label":"飘窗阳台纱帘"},{"label":"轻奢酒店客房"},{"label":"开放式厨房餐厅"},{"label":"干湿分离浴室"},{"label":"别墅小庭院露台"},{"label":"简约住宅客厅卧室"},{"label":"干净社区街道"},{"label":"城市公园草坪步道"},{"label":"滨江绿道"},{"label":"人行天桥"},{"label":"社区干净露天停车场"},{"label":"咖啡店日系杂货铺"},{"label":"近郊林荫道"},{"label":"低饱和儿童房"},{"label":"阅读绘本馆"},{"label":"小型儿童游戏棚软垫区"},{"label":"城市大草坪低饱和小花田"},{"label":"农场菜地"},{"label":"林间浅小溪浅水区"},{"label":"简约儿童乐园滑梯"},{"label":"简约总裁办公室"},{"label":"落地玻璃窗会议室"},{"label":"简约商务茶室"},{"label":"企业园区广场商务道路"},{"label":"机场商务候机厅"},{"label":"高端宴会厅水晶大厅"},{"label":"欧式教堂礼堂"},{"label":"别墅旋转楼梯"},{"label":"庄园大草坪"},{"label":"花海"},{"label":"古堡庭院"},{"label":"影棚烟雾大柔光布景"},{"label":"标准化干净车间"},{"label":"合规仓储货架仓库"},{"label":"码头堆场"},{"label":"市政户外作业场地"},{"label":"滑雪场雪道缆车"},{"label":"雪松林"},{"label":"冰封湖面冰瀑"},{"label":"城市积雪街道"},{"label":"雪地小木屋"},{"label":"音乐节舞台Livehouse"},{"label":"T台走秀通道"},{"label":"复古舞池"},{"label":"大型涂鸦墙"},{"label":"集装箱涂鸦园区"},{"label":"霓虹夜景街区"},{"label":"金属卷帘门"},{"label":"天台涂鸦区桥下涂鸦墙"},{"label":"天幕帐篷营地折叠椅"},{"label":"房车营地"},{"label":"林间野餐垫"},{"label":"泳池水下浅水区"},{"label":"冲浪海岸"},{"label":"透明无边泳池日落"},{"label":"美术馆大型艺术装置"},{"label":"莫兰迪几何色块墙"},{"label":"弧形镜面极简水泥展厅"},{"label":"菜园麦田向日葵大田"},{"label":"干草堆木栅栏"},{"label":"果园"},{"label":"农场畜舍外围"},{"label":"复古老爷车甲壳虫老式面包车"},{"label":"复古蒸汽小火车车厢站台"},{"label":"复古帆船"},{"label":"艺术化彩色集装箱堆场"},{"label":"金属货柜墙面"},{"label":"面包房甜品工坊"},{"label":"陶艺木工织物手作工坊"},{"label":"白色马场围栏草坪"},{"label":"原木马厩隔间"},{"label":"透光塑料大棚作物行间"},{"label":"复古保龄球馆"},{"label":"老式旱冰场"},{"label":"游船栈桥白色浮桥"},{"label":"清晨热气球地面营地"},{"label":"平坦大草原开阔地平线"},{"label":"低饱和老式街边小店门面"},{"label":"钢琴房画室"},{"label":"葡萄藤长廊"},{"label":"酒窖石墙橡木酒桶"},{"label":"长隧道墙面彩绘涂鸦"},{"label":"教室阶梯教室"},{"label":"教学楼走廊"},{"label":"操场看台"},{"label":"校园梧桐道"},{"label":"校门口"},{"label":"日式庭院枯山水"},{"label":"和室障子门"},{"label":"石灯笼小径"},{"label":"传统韩屋青瓦木窗矮墙"},{"label":"摩洛哥花纹庭院彩色瓷砖"},{"label":"藤编软装灯饰店"},{"label":"江南烟雨小巷雨天街道"},{"label":"雨滴车窗"},{"label":"晨雾竹林雾面湖畔"},{"label":"老城夜市招牌彩色灯箱"},{"label":"城市雕塑广场镜面玻璃异形建筑"},{"label":"教堂中庭哥特拱门长椅"},{"label":"城堡花园拱门"},{"label":"老式影院座椅胶片墙海报灯箱"},{"label":"鲜花档口成片花墙"},{"label":"品牌快闪空间展会陈列区商场中庭装置"},{"label":"复古理发椅旋转灯柱胶片冲印店"},{"label":"银白色弧形墙LED灯带亚克力太空舱"},{"label":"战术训练场伪装网铁网围墙安全丛林"},{"label":"宠物咖啡厅公园遛狗区域宠物店"}]},
    ],
  },
  {
    id:"s2", title:"补充要求",
    fields:[
      {id:"scenematch-f1",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例如：景深再浅一点、不要路人、地面干净。不写也可以。",maxLength:2000,aiWrite:"景深再浅一点；不要路人；地面干净；背景暖调但不抢服装颜色。"},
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
    {"id":"u2","label":"参考图","required":false,"max":6,"tips":["支持 .jpg / .png / .jpeg / .webp，不支持 .gif"],"samples":[]},
    {"id":"u3","label":"姿势参考图","required":false,"max":1,"tips":["支持 .jpg / .png / .jpeg / .webp，不支持 .gif"],"samples":[]},
    {"id":"u4","label":"场景参考图","required":false,"max":1,"tips":["支持 .jpg / .png / .jpeg / .webp，不支持 .gif"],"samples":[]}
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
      {id:"setfission-f1",kind:"pills",label:"秀场模特步",multiple:true,options:[{"label":"秀场直线走"},{"label":"秀场3/4走"},{"label":"秀场提袋走"},{"label":"秀场停步展衣"},{"label":"秀场侧面走"},{"label":"秀场迎面走"},{"label":"秀场侧目"}]},
      {id:"setfission-f2",kind:"pills",label:"优美站姿",multiple:true,options:[{"label":"重心偏移站"},{"label":"3/4对位站"},{"label":"双手交叠站"},{"label":"拨发站定"},{"label":"驻足看景"},{"label":"垂手轻站"},{"label":"一腿承重站"},{"label":"插兜站定"},{"label":"抱臂站定"}]},
      {id:"setfission-f3",kind:"pills",label:"行走回望",multiple:true,options:[{"label":"自然行走"},{"label":"侧面跟拍走"},{"label":"停步回望"},{"label":"交叉步缓行"},{"label":"走远背影"},{"label":"插兜缓行"}]},
      {id:"setfission-f4",kind:"pills",label:"坐倚整理",multiple:true,options:[{"label":"抬手理衣"},{"label":"倚靠墙柱"},{"label":"侧坐长椅"},{"label":"轻提衣摆"},{"label":"转身动势"},{"label":"轻伸展"},{"label":"过肩回望"},{"label":"低头看包"}]},
    ],
  },
  {
    id:"s3", title:"美学", hint:"「智能美学」由 AI 按服装自动匹配；选其它美学会取消智能美学，最多取前 6 种混搭",
    fields:[
      {id:"setfission-f5",kind:"pills",label:"美学",defaultValue:"智能美学",options:[{"label":"智能美学"},{"label":"Ins Pin大片"},{"label":"小红书种草"},{"label":"电商橱窗"},{"label":"雅痞松弛"},{"label":"老钱风"},{"label":"狂野户外"},{"label":"韩系甜美"},{"label":"光影艺术"},{"label":"对镜自拍"},{"label":"复古魅力"},{"label":"极简时髦"},{"label":"都市前卫"},{"label":"东方美学"},{"label":"户外旅拍"},{"label":"日常抓拍"},{"label":"纯欲风"},{"label":"禁欲风"},{"label":"负空间"},{"label":"饱满元素"},{"label":"法式浪漫"},{"label":"日系青春"},{"label":"时装杂志"},{"label":"运动抓拍"},{"label":"春暖花开"},{"label":"春意盎然"},{"label":"清凉一夏"},{"label":"海滩度假"},{"label":"秋高气爽"},{"label":"冬日恋歌"},{"label":"异域风情"},{"label":"国风新中式"},{"label":"圣诞狂欢"},{"label":"灯火年味"},{"label":"欢乐年味"},{"label":"小香风"},{"label":"学院风"},{"label":"英伦风"},{"label":"原生态"},{"label":"温馨家居"},{"label":"文艺小清新"},{"label":"卡通可爱"},{"label":"酷帅街头"}]},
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
    ],
  },
  {
    id:"s7", title:"补充要求",
    fields:[
      {id:"setfission-f9",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：整套色调偏莫兰迪；不要出背面图；背景保持干净……",maxLength:500,aiWrite:"整套色调偏莫兰迪；不要出背面图；背景干净简洁；保留衣服原有图案。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"3:4"},"count":{"label":"每个方向张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"},"totalHint":"=1 张模特图 × 1 个裂变方向 × 每方向 1 张 = 共 1 张"},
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
      {id:"garmentrecolor-f0",kind:"color",label:"颜色",hint:"可选择常用色块或点击色块自定义颜色；对应目标站「替换颜色」选择器。",defaultValue:"#c0392b"},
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
      {id:"bodyadjust-f0",kind:"cards",label:"整体身材",required:true,countUnit:"档",options:[{"label":"明显变瘦","desc":"全身收一到两档，腰腹腿臂同步变细"},{"label":"微瘦一档","desc":"轻微收身，仍像同一个人"},{"label":"微胖一档","desc":"轻微丰满，上下身体量一致"},{"label":"明显变胖","desc":"原图基础上胖一到两码，仍是日常身材，不是大码"},{"label":"大码丰满","desc":"大码体型（XL–2XL），比「明显变胖」再满一档"},{"label":"超大码","desc":"超大码全身（约 3XL+），比大码再升一档"}]},
    ],
  },
  {
    id:"s2", title:"局部微调",
    fields:[
      {id:"bodyadjust-f1",kind:"pills",label:"局部微调",multiple:true,defaultValue:[],options:[{"label":"腰更细"},{"label":"腰更丰"},{"label":"臀更翘"},{"label":"臀更收"},{"label":"胸更丰"},{"label":"胸更平"},{"label":"手臂更细"},{"label":"手臂更粗"},{"label":"大腿更细"},{"label":"大腿更粗"},{"label":"小腿更细"},{"label":"小腿更粗"},{"label":"肩更窄"},{"label":"肩更宽"}]},
    ],
  },
  {
    id:"s3", title:"其他体态",
    fields:[
      {id:"bodyadjust-f2",kind:"pills",label:"其他体态",multiple:true,defaultValue:[],options:[{"label":"看起来更高"},{"label":"更娇小"},{"label":"更有线条"},{"label":"更柔软圆润"},{"label":"脖子更细"}]},
    ],
  },
  {
    id:"s4", title:"补充要求",
    fields:[
      {id:"bodyadjust-f3",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：腰腹再收一圈，腿不要细，上下身体量一致；脖子保持原样……",maxLength:500,aiWrite:"腰腹再收一圈；腿不要细；上下身体量保持一致；脖子保持原样。"},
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
    {"id":"u-pose","label":"姿势参考图","required":true,"max":6,"tips":["可从姿势库勾选，也可本地上传自己的姿势参考图","模特图与姿势参考图里的人物 / 衣服不会被带入结果，只借鉴姿势与身体朝向","每个姿势出一组"],"samples":[],"description":"选择目标姿势的模特图（可多选）","visibleWhen":{"field":"参考姿势","values":["以图换姿"]},"section":"参考姿势"}
    ],
    sections:[
  {
    id:"s1", title:"参考姿势", hint:"点选角度或手势会切换到文字换姿。每个角度与每种手势组合成一组；以图换姿按参考图逐张计算。",
    fields:[
      {id:"changepose-f3",kind:"tabs",label:"参考姿势",defaultValue:"智能换姿",options:[{"label":"智能换姿"},{"label":"文字换姿"},{"label":"以图换姿"}]},
      {id:"changepose-f0",kind:"tiles",label:"构图范围",defaultValue:"按原图可见范围",options:[{"label":"按原图可见范围","desc":"只改姿势，半身 / 七分身仍按原图截取，不补全身"},{"label":"AI 扩成全身","desc":"自动补出原图看不见的下肢与鞋子，出全身商拍"}]},
      {id:"changepose-f1",kind:"pills",multiple:true,label:"快捷角度",options:[{"label":"正侧背一套"},{"label":"正面"},{"label":"侧面"},{"label":"背面"}]},
      {id:"changepose-f2",kind:"pills",multiple:true,label:"快捷手势",options:[{"label":"自然垂手"},{"label":"单手叉腰"},{"label":"单手插兜"},{"label":"轻捏衣角"},{"label":"轻拨头发"},{"label":"整理衣领"},{"label":"走动摆臂"}]},
      {id:"changepose-desc",kind:"textarea",label:"姿势描述",defaultValue:"",placeholder:"描述想要的姿势，例如：模特侧身站立，一只手轻扶衣领，另一只手自然下垂，目光看向镜头",maxLength:2000,visibleWhen:{"field":"参考姿势","values":["文字换姿"]},aiWrite:"模特自然站立，身体微微侧向镜头，一只手轻扶衣领，另一只手自然下垂，目光看向镜头，表情自然放松。"},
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
      {id:"changepose-f5",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"例：保留原图手持物与连接关系；裤腿图文大小位置不变；不要双手插兜……",maxLength:500,aiWrite:"保留原图手持物与连接关系；裤腿图文大小位置不变；不要双手插兜。"},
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
      {id:"cameralens-f0",kind:"tiles",label:"拍摄角度 CAMERA ANGLE",defaultValue:"侧拍",options:[{"label":"正视角"},{"label":"微仰拍"},{"label":"侧拍"},{"label":"超低仰拍"},{"label":"微俯拍"},{"label":"仰拍"},{"label":"超高俯拍"},{"label":"背面"},{"label":"四分之三侧"},{"label":"过肩视角"}]},
    ],
  },
  {
    id:"s2", title:"相机景别",
    fields:[
      {id:"cameralens-f1",kind:"tiles",label:"相机景别 CAMERA SHOT",defaultValue:"中景",options:[{"label":"超大远景"},{"label":"大远景"},{"label":"远景"},{"label":"中景"},{"label":"近景"},{"label":"头肩特写"},{"label":"上半身特写"},{"label":"下半身特写"},{"label":"面部特写"},{"label":"手部特写"},{"label":"腰部特写"},{"label":"脚部特写"}]},
    ],
  },
  {
    id:"s3", title:"拍摄镜头",
    fields:[
      {id:"cameralens-f2",kind:"tiles",label:"拍摄镜头 SHOOTING LENS",allowDeselect:true,hint:"选填 · 再点一次取消",options:[{"label":"标准镜头"},{"label":"广角镜头"},{"label":"长焦镜头"},{"label":"微距镜头"},{"label":"鱼眼镜头"},{"label":"畸变镜头"}]},
    ],
  },
  {
    id:"s4", title:"滤镜",
    fields:[
      {id:"cameralens-f3",kind:"tiles",label:"滤镜 FILTER",allowDeselect:true,hint:"选填 · 再点一次取消",options:[{"label":"景深效果"},{"label":"噪点纹理"},{"label":"前景遮挡"},{"label":"复古胶片"},{"label":"高对比度"},{"label":"黑白摄影"},{"label":"电影感"},{"label":"暖色调"},{"label":"冷色调"},{"label":"鲜艳"}]},
    ],
  },
  {
    id:"s5", title:"布光方式",
    fields:[
      {id:"cameralens-f4",kind:"tiles",label:"布光方式 LIGHTING STYLE",allowDeselect:true,hint:"选填 · 再点一次取消",options:[{"label":"自然光"},{"label":"柔光箱"},{"label":"硬光"},{"label":"轮廓光"},{"label":"蝴蝶光"},{"label":"伦勃朗光"},{"label":"分割光"},{"label":"电影感布光"},{"label":"高调布光"},{"label":"低调布光"}]},
      {id:"camera-lens-lock",kind:"switch",label:"人物 / 商品结构保真",desc:"减少多手多脚、比例失衡，商品形态、Logo 与文字无故改变",defaultValue:true},
    ],
  }
    ],
    outputs:{"ratio":{"options":["自动比例","1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"3:4"},"count":{"label":"生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "shoe-tryon": {
    slug:"shoe-tryon",
    title:"鞋靴试穿",
    help:"鞋靴商品图 + 模特图，一键上脚商拍",
    uploads:[
    {"id":"u1","label":"鞋靴商品图","required":true,"max":6,"tips":["20M 以下，jpg、jpeg、png、avif 等常见格式"],"samples":[{"name":"sh1","url":"https://cos.huotu333.cn/images/tryon/shoe/sh1.png"},{"name":"sh2","url":"https://cos.huotu333.cn/images/tryon/shoe/sh2.png"},{"name":"sh3","url":"https://cos.huotu333.cn/images/tryon/shoe/sh3.png"},{"name":"sh4","url":"https://cos.huotu333.cn/images/tryon/shoe/sh4.png"},{"name":"sh5","url":"https://cos.huotu333.cn/images/tryon/shoe/sh5.png"},{"name":"sh6","url":"https://cos.huotu333.cn/assets/sample-6/sh6.png"}]},
    {"id":"u2","label":"选择模特参考图","required":true,"max":1,"tips":[],"samples":[],"picker":"model","description":"从 AI 模特库挑选或本地上传模特图"}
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
