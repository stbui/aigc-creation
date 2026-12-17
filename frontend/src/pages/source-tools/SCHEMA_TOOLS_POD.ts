import type { SchemaTool } from './schema-types';

/** 表单字段、选项与默认值提取自目标站只读页面；仅用于本地配置校验，不建单。 */
export const SCHEMA_TOOLS_POD: Record<string, SchemaTool> = {
  "print-crop": {
    slug:"print-crop",
    title:"图案裁剪",
    help:"上传带图案的商品图或印花图，选专项品类（T恤 / 马克杯 / 圆形亚克力等），一键裁成干净可投产的平面图稿",
    uploads:[
    {"id":"u1","label":"上传带图案的商品图","required":true,"max":1,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-printed-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-1.webp"},{"name":"pod-printed-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-2.webp"},{"name":"pod-printed-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-3.webp"},{"name":"pod-printed-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-4.webp"},{"name":"pod-printed-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-5.webp"},{"name":"pod-printed-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"专项品类", hint:"按该品类的可印区域裁切。通用 = 居中裁成干净矩形图稿。",
    fields:[
      {id:"printcrop-f0",kind:"pills",label:"专项品类",required:true,defaultValue:"通用",options:[{"label":"通用"},{"label":"T恤"},{"label":"马克杯"},{"label":"保温杯"},{"label":"圆形亚克力"},{"label":"圆形桌布"},{"label":"挂钟"}]},
    ],
  },
  {
    id:"s2", title:"补充描述",
    fields:[
      {id:"printcrop-f1",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：只留杯壁图案、去掉杯把和底座",maxLength:500,aiWrite:"按可印区域居中裁成干净矩形图稿，保留完整图案边缘，不变形。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "pattern-extract": {
    slug:"pattern-extract",
    title:"印花提取",
    help:"上传带图案的商品图，一键提取图案与印花，去掉商品本体，方便自由复用",
    uploads:[
    {"id":"u1","label":"上传带图案的商品图","required":true,"max":1,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-printed-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-1.webp"},{"name":"pod-printed-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-2.webp"},{"name":"pod-printed-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-3.webp"},{"name":"pod-printed-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-4.webp"},{"name":"pod-printed-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-5.webp"},{"name":"pod-printed-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/printed-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"提取方式",
    fields:[
      {id:"patternextract-f0",kind:"tiles",label:"提取方式",required:true,options:[{"label":"本地精确提取像素级","desc":"在浏览器本地按像素分离印花，免费、不耗点数、不改动图案细节。适合纯色底或已框选到只剩印花的图。"},{"label":"AI 智能提取","desc":"由 AI 理解图案并重绘成独立图稿，可处理曲面、褶皱遮挡与复杂底纹，会消耗点数。"}]},
    ],
  },
  {
    id:"s2", title:"专项品类", hint:"曲面、圆形商品选对应品类，裁切与提取会按可印区域展开。通用不改变现有行为。",
    fields:[
      {id:"patternextract-f1",kind:"pills",label:"专项品类",required:true,defaultValue:"通用",options:[{"label":"通用"},{"label":"T恤"},{"label":"马克杯"},{"label":"保温杯"},{"label":"圆形亚克力"},{"label":"圆形桌布"},{"label":"挂钟"}]},
    ],
  },
  {
    id:"pattern-extract-box", title:"框选印花区域", hint:"拖拽框选到只剩印花那块，分离更干净；调节容差控制残留底色与细节保留。", visibleWhen:{"field":"提取方式","values":["本地精确提取像素级"]},
    fields:[
      {id:"patternextract-x-100",kind:"mask",label:"框选印花区域",required:true,visibleWhen:{"field":"提取方式","values":["本地精确提取像素级"]}},
      {id:"patternextract-x50",kind:"number",label:"分离容差",hint:"残留底色 → 调小；印花细节被吃掉 → 调大",defaultValue:1,placeholder:"1.00",min:0,max:5,step:0.1,visibleWhen:{"field":"提取方式","values":["本地精确提取像素级"]}},
    ],
  },
  {
    id:"s3", title:"输出底色",
    fields:[
      {id:"patternextract-f2",kind:"pills",label:"输出底色",required:true,defaultValue:"白底",visibleWhen:{"field":"提取方式","values":["本地精确提取像素级"]},options:[{"label":"白底"},{"label":"透明底"},{"label":"原色背景"}]},
    ],
  }
    ],
    outputs:{},
    submitCredit:"本地·免费",
  },
  "allover-extract": {
    slug:"allover-extract",
    title:"满印提取",
    help:"上传满印（全幅印花）商品图，AI 自动去掉商品形状、褶皱与阴影，还原成完整的平铺花纹 / 可拼接单元花，支持多图批量",
    uploads:[
    {"id":"u1","label":"上传满印商品图","required":true,"max":5,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-allover-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/allover-1.webp"},{"name":"pod-allover-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/allover-2.webp"},{"name":"pod-allover-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/allover-3.webp"},{"name":"pod-allover-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/allover-4.webp"},{"name":"pod-allover-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/allover-5.webp"},{"name":"pod-allover-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/allover-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"提取范围",
    fields:[
      {id:"alloverextract-f0",kind:"pills",label:"提取范围",required:true,defaultValue:"边框定位花",options:[{"label":"完整满印"},{"label":"单元花"},{"label":"边框定位花"}]},
    ],
  },
  {
    id:"s2", title:"输出形态",
    fields:[
      {id:"alloverextract-f1",kind:"pills",label:"输出形态",required:true,defaultValue:"平铺 + 单元",options:[{"label":"平铺花纹图"},{"label":"可拼接单元"},{"label":"平铺 + 单元"}]},
    ],
  },
  {
    id:"s3", title:"还原强度", hint:"会自动去掉商品外形、褶皱与阴影；褶皱越少、拍摄越正，还原越准。",
    fields:[
      {id:"alloverextract-f2",kind:"pills",label:"还原强度",required:true,defaultValue:"标准修复",options:[{"label":"忠实还原"},{"label":"标准修复"},{"label":"高清重绘"}]},
    ],
  },
  {
    id:"s4", title:"补充描述",
    fields:[
      {id:"alloverextract-f3",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：接缝处的花纹按左右对称补全、去掉领口的 logo、底色统一成米白",maxLength:500,aiWrite:"完整保留重复单元，底色按原面料色调校正，去除褶皱与阴影。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"},"totalHint":"=0 张商品图 × 每套 2 张（平铺 + 单元） × 1 套 = 共 2 张"},
  },
  "material-bond": {
    slug:"material-bond",
    title:"素材粘合",
    help:"上传商品图、图案素材，再可选一张贴合参考图；AI 按商品的透视、弧度与材质把图案贴上去。右侧案例可「做同款」一键带入",
    uploads:[
    {"id":"u1","label":"上传商品图","required":true,"max":5,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-product-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-1.webp"},{"name":"pod-product-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-2.webp"},{"name":"pod-product-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-3.webp"},{"name":"pod-product-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-4.webp"},{"name":"pod-product-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-5.webp"},{"name":"pod-product-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-6.png"}]},
    {"id":"u2","label":"上传贴合素材图","required":true,"max":4,"tips":[],"samples":[],"visibleWhen":{"field":"贴合模式","values":["图案贴合","图案 + 文字"]},"section":"贴合模式"},
    {"id":"u3","label":"上传贴合参考图","required":false,"max":1,"tips":[],"samples":[],"section":"素材处理方式"},
    {"id":"u4","label":"字体参考图","required":false,"max":1,"tips":[],"samples":[],"visibleWhen":{"field":"贴合模式","values":["文字贴合","图案 + 文字"]},"section":"文字内容"}
    ],
    sections:[
  {
    id:"s1", title:"贴合模式", hint:"图案贴合：只贴素材图；文字贴合：只贴文字；图案 + 文字：两者一起贴到商品上。",
    fields:[
      {id:"materialbond-f0",kind:"tabs",label:"贴合模式",defaultValue:"图案 + 文字",options:[{"label":"图案贴合"},{"label":"文字贴合"},{"label":"图案 + 文字"}]},
    ],
  },
  {
    id:"s2", title:"素材处理方式", hint:"智能判断：自动识别素材是否带背景；只取主体：抠出主体图案、去掉背景；整图保留：整张素材原样贴合。",
    fields:[
      {id:"materialbond-f1",kind:"pills",label:"素材处理方式",defaultValue:"整图保留",visibleWhen:{"field":"贴合模式","values":["图案贴合","图案 + 文字"]},options:[{"label":"智能判断"},{"label":"只取主体"},{"label":"整图保留"}]},
    ],
  },
  {
    id:"s3", title:"文字内容", required:true, hint:"要贴到商品上的文字，会逐字照写，最多 60 字。",
    fields:[
      {id:"materialbond-f2",kind:"text",label:"文字内容",required:true,defaultValue:"",placeholder:"请输入要贴合到商品上的文字",visibleWhen:{"field":"贴合模式","values":["文字贴合","图案 + 文字"]}},
    ],
  },
  {
    id:"s4", title:"贴合位置",
    fields:[
      {id:"materialbond-f3",kind:"pills",label:"贴合位置",defaultValue:"智能放置",options:[{"label":"智能放置"},{"label":"正中居中"},{"label":"胸前 / 正面"},{"label":"满印铺满"},{"label":"角落点缀"}]},
    ],
  },
  {
    id:"s5", title:"贴合方式",
    fields:[
      {id:"materialbond-f4",kind:"pills",label:"贴合方式",defaultValue:"随形贴合",options:[{"label":"随形贴合"},{"label":"平面直贴"}]},
    ],
  },
  {
    id:"s6", title:"补充描述",
    fields:[
      {id:"materialbond-f5",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：图案只印胸前不要印袖子、文字字号再小一点、避开拉链位置",maxLength:500,aiWrite:"图案放胸前正中，宽约 18cm；印刷质感自然贴合面料纹理，颜色与原图案一致。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
    flow:[{"step":1,"label":"上传商品图"},{"step":2,"label":"上传素材图"},{"step":3,"label":"上传参考图（选填）"}],
  },
  "seamless-pattern": {
    slug:"seamless-pattern",
    title:"四方连续图",
    help:"上传一枚图案或印花，选择排列方式与疏密，一键生成可无限拼接、无接缝的四方连续图，直接用于面料 / 满印生产",
    uploads:[
    {"id":"u1","label":"上传图案 / 印花","required":true,"max":5,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-motif-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-1.webp"},{"name":"pod-motif-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-2.webp"},{"name":"pod-motif-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-3.webp"},{"name":"pod-motif-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-4.webp"},{"name":"pod-motif-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-5.webp"},{"name":"pod-motif-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"排列方式",
    fields:[
      {id:"seamlesspattern-f0",kind:"cards",label:"排列方式",defaultValue:"直排（方形循环）",options:[{"label":"直排（方形循环）","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/seamless/grid.webp"},{"label":"半错位（1/2 跳接）","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/seamless/half-drop.webp"},{"label":"砖砌错位","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/seamless/brick.webp"},{"label":"镜像对称","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/seamless/mirror.webp"},{"label":"随机满地","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/seamless/scatter.webp"},{"label":"密铺满印","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/seamless/dense.webp"},{"label":"菱形交错","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/seamless/diamond.webp"},{"label":"旋转交替","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/seamless/quarter-turn.webp"}]},
    ],
  },
  {
    id:"s2", title:"花型大小",
    fields:[
      {id:"seamlesspattern-f1",kind:"pills",label:"花型大小",required:true,defaultValue:"中花型",options:[{"label":"小花型"},{"label":"中花型"},{"label":"大花型"}]},
    ],
  },
  {
    id:"s3", title:"疏密程度",
    fields:[
      {id:"seamlesspattern-f2",kind:"pills",label:"疏密程度",required:true,defaultValue:"适中",options:[{"label":"稀疏"},{"label":"适中"},{"label":"密集"}]},
    ],
  },
  {
    id:"s4", title:"底布颜色",
    fields:[
      {id:"seamlesspattern-f3",kind:"pills",label:"底布颜色",required:true,defaultValue:"沿用原图",options:[{"label":"沿用原图"},{"label":"白底"},{"label":"米白底"},{"label":"黑底"},{"label":"藏青底"},{"label":"浅彩底"},{"label":"透明底"}]},
    ],
  },
  {
    id:"s5", title:"补充描述", hint:"四条边会自动对齐，可直接用于面料 / 满印生产。",
    fields:[
      {id:"seamlesspattern-f4",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：底色改成米白、只保留花朵、加一点小圆点点缀",maxLength:500,aiWrite:"四条边自动对齐，单元之间间距均匀，适合满印印花面料生产。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "print-design": {
    slug:"print-design",
    title:"AI 印花设计",
    help:"不用上传任何图，描述题材与风格（也可选灵感题材），一键生成可商用的原创印花设计稿，支持指定承印品类与配色",
    uploads:[

    ],
    sections:[
  {
    id:"s1", title:"设计描述", required:true, hint:"输出的是印花设计稿本身（干净底），不是商品效果图；要看上身效果请用「印花效果图」。",
    fields:[
      {id:"printdesign-f0",kind:"textarea",label:"设计描述",required:true,defaultValue:"",placeholder:"描述你想要的印花：题材、氛围、构图、颜色\n示例：\"一只戴墨镜的柴犬冲浪，复古夏日海报感，橙蓝撞色，圆形徽章构图\"",maxLength:800,aiWrite:"一只戴墨镜的柴犬冲浪，复古夏日海报感，橙蓝撞色，圆形徽章构图，干净底色。",aiWriteNeedsUpload:false},
    ],
  },
  {
    id:"s2", title:"灵感题材",
    fields:[
      {id:"printdesign-f1",kind:"cards",label:"灵感题材",options:[{"label":"动物图腾","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/design/animal.webp"},{"label":"花卉植物","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/design/floral.webp"},{"label":"复古徽章","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/design/retro.webp"},{"label":"抽象几何","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/design/geometry.webp"},{"label":"可爱卡通","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/design/kawaii.webp"},{"label":"街头潮流","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/design/street.webp"},{"label":"节日主题","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/design/holiday.webp"},{"label":"自然户外","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/design/nature.webp"}]},
    ],
  },
  {
    id:"s3", title:"配色倾向",
    fields:[
      {id:"printdesign-f2",kind:"pills",label:"配色倾向",required:true,defaultValue:"智能配色",options:[{"label":"智能配色"},{"label":"高饱和"},{"label":"低饱和"},{"label":"马卡龙"},{"label":"单色"},{"label":"暗色系"}]},
    ],
  },
  {
    id:"s4", title:"版面形式",
    fields:[
      {id:"printdesign-f3",kind:"pills",label:"版面形式",required:true,defaultValue:"智能版面",options:[{"label":"智能版面"},{"label":"正中大图"},{"label":"口袋位小图"},{"label":"背后满幅"},{"label":"满印铺满"},{"label":"横幅长条"},{"label":"圆形徽章"}]},
    ],
  },
  {
    id:"s5", title:"印花工艺", hint:"选对工艺，AI 才会按该工艺的限制出稿：丝印限 4 色不出渐变、刺绣只用实色块、刻字膜要闭合轮廓。",
    fields:[
      {id:"printdesign-f4",kind:"pills",label:"印花工艺",required:true,defaultValue:"不限工艺",options:[{"label":"不限工艺"},{"label":"丝网印刷"},{"label":"DTG 直喷"},{"label":"DTF 热转印"},{"label":"刺绣"},{"label":"热升华"},{"label":"刻字膜"}]},
    ],
  },
  {
    id:"s6", title:"承印品类", hint:"选了品类，构图会按该品类的可印区域来安排。",
    fields:[
      {id:"printdesign-f5",kind:"cards",label:"承印品类",options:[{"label":"T恤","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/tshirt.webp"},{"label":"卫衣","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/hoodie.webp"},{"label":"马克杯","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/mug.webp"},{"label":"抱枕","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/pillow.webp"},{"label":"帆布袋","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/tote.webp"},{"label":"手机壳","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/phonecase.webp"},{"label":"装饰画","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/poster.webp"},{"label":"挂钟","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/wallclock.webp"},{"label":"铁皮画","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/metalsign.webp"},{"label":"毛毯","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/blanket.webp"},{"label":"鼠标垫","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/mousepad.webp"},{"label":"袜子","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/socks.webp"}]},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "skin-design": {
    slug:"skin-design",
    title:"产品皮肤设计",
    help:"上传空白产品图，用主题风格库或上传参考模板提取元素（含 AI 帮写），AI 为产品批量原创多套完美贴合的高清产品效果图，一次最多可出 20+ 套各不相同的主题风格",
    uploads:[
    {"id":"u1","label":"上传商品图","required":true,"max":4,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-product-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-1.webp"},{"name":"pod-product-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-2.webp"},{"name":"pod-product-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-3.webp"},{"name":"pod-product-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-4.webp"},{"name":"pod-product-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-5.webp"},{"name":"pod-product-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-6.png"}]},
    {"id":"u-tpl","label":"上传参考模板图","required":true,"max":2,"tips":["上传一张参考皮肤 / 模板图，AI 会提取其元素与风格再重构（不照抄）"],"samples":[],"description":"上传参考皮肤 / 模板图，AI 会提取其元素与风格再重构（不照抄）","visibleWhen":{"field":"创作来源","values":["按参考模板图"]},"section":"创作来源"}
    ],
    sections:[
  {
    id:"s1", title:"创作来源", hint:"按主题风格库：勾选多个主题，每个主题出一套；按参考模板图：上传参考皮肤，提取元素与风格再重构。",
    fields:[
      {id:"skindesign-f0",kind:"tiles",label:"创作来源",required:true,defaultValue:"按主题风格库",options:[{"label":"按主题风格库"},{"label":"按参考模板图"}]},
    ],
  },
  {
    id:"s2", title:"主题风格库", hint:"勾选几个主题就出几套；配合下方「AI 自动铺」可一次铺出更多不同主题",
    fields:[
      {id:"skindesign-f1",kind:"cards",label:"主题风格库",multiple:true,countUnit:"个",visibleWhen:{"field":"创作来源","values":["按主题风格库"]},options:[{"label":"可爱萌宠","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/phone-case-kawaii.webp"},{"label":"卡通动漫","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/phone-case-anime.webp"},{"label":"清新花卉","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/tote-floral.webp"},{"label":"国潮东方","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/phone-case-guochao.webp"},{"label":"极简 ins","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/notebook-ins.webp"},{"label":"赛博科技","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/phone-case-cyber.webp"},{"label":"复古港风","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/mug-retro.webp"},{"label":"节日氛围","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/mug-festival.webp"},{"label":"星座占星","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/card-holder-zodiac.webp"},{"label":"美食甜品","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/mug-foodie.webp"},{"label":"二次元","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/phone-case-anime.webp"},{"label":"运动潮流","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/tote-sport.webp"},{"label":"校园学生","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/notebook-campus.webp"},{"label":"商务简约","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/notebook-business.webp"},{"label":"治愈系","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/bottle-healing.webp"},{"label":"暗黑酷炫","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/bottle-dark.webp"},{"label":"手绘涂鸦","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/tote-graffiti.webp"},{"label":"波普艺术","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/skincase/phone-case-popart.webp"}]},
    ],
  },
  {
    id:"skindesign-extract-sec", title:"参考提取维度", hint:"勾选要从参考模板中提取的维度，AI 只借鉴风格元素，不照抄内容。", visibleWhen:{"field":"创作来源","values":["按参考模板图"]},
    fields:[
      {id:"skindesign-extract",kind:"pills",label:"参考提取维度",multiple:true,defaultValue:["配色","主体元素","版式排布","画风","文字风格"],options:[{"label":"配色"},{"label":"主体元素"},{"label":"版式排布"},{"label":"画风"},{"label":"文字风格"}]},
    ],
  },
  {
    id:"s3", title:"AI 自动铺不同主题", hint:"让 AI 额外原创 N 个互不相同的主题 · 本次约生成 1 张",
    fields:[
      {id:"skindesign-f2",kind:"stepper",label:"AI 自动铺不同主题",hint:"让 AI 额外原创 N 个互不相同的主题 · 本次约生成 1 张（基于主题风格库）",defaultValue:0,min:0,max:30,quick:[5,10,20],hintTemplate:"让 AI 额外原创 {value} 个互不相同的主题 · 本次约生成 {value}+ 套"},
    ],
  },
  {
    id:"s4", title:"主题创意描述",
    fields:[
      {id:"skindesign-f3",kind:"textarea",label:"主题创意描述",defaultValue:"",placeholder:"描述你想要的皮肤主题 / 风格 / 元素（可留空，点「AI 帮写」让 AI 根据产品与人群生成创意）",maxLength:1000,aiWrite:"围绕「猫咪与咖啡」主题：可爱手绘插画风格，暖棕与奶油白配色，主视觉在中间，四周点缀小图案，留白舒适。"},
    ],
  },
  {
    id:"s5", title:"正反面",
    fields:[
      {id:"skindesign-f4",kind:"pills",label:"正反面",required:true,defaultValue:"正反两面",options:[{"label":"仅正面"},{"label":"正反两面"}]},
    ],
  },
  {
    id:"s6", title:"结构保护",
    fields:[
      {id:"skindesign-f5",kind:"switch",label:"保护功能结构",desc:"自动避开展示窗 / 挂绳孔 / 按键孔等，不被图案覆盖",defaultValue:true},
    ],
  },
  {
    id:"s7", title:"人群 / 场景定向",
    fields:[
      {id:"skindesign-f6",kind:"pills",label:"人群 / 场景定向",defaultValue:"不限",options:[{"label":"不限"},{"label":"学生党"},{"label":"职场通勤"},{"label":"母婴亲子"},{"label":"情侣"},{"label":"儿童"},{"label":"宠物爱好者"},{"label":"二次元 / 游戏"},{"label":"商务送礼"},{"label":"节庆送礼"}]},
    ],
  },
  {
    id:"s8", title:"配色偏好",
    fields:[
      {id:"skindesign-f7",kind:"pills",label:"配色偏好",defaultValue:"智能配色",options:[{"label":"智能配色"},{"label":"明亮鲜活"},{"label":"马卡龙"},{"label":"莫兰迪"},{"label":"黑白灰"},{"label":"高饱和"},{"label":"柔和粉彩"}]},
    ],
  },
  {
    id:"s9", title:"元素密度",
    fields:[
      {id:"skindesign-f8",kind:"pills",label:"元素密度",defaultValue:"主视觉 + 点缀",options:[{"label":"满版铺满"},{"label":"主视觉 + 点缀"},{"label":"疏朗留白"}]},
    ],
  },
  {
    id:"s10", title:"文字",
    fields:[
      {id:"skindesign-f9",kind:"switch",label:"皮肤上出现文字",desc:"允许皮肤设计中出现文字（如学生证 / 品牌名）",defaultValue:false},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"3:4"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "fulfillment-art": {
    slug:"fulfillment-art",
    title:"履约制图",
    help:"上传印花设计稿，选成品尺寸、出血与工艺，一键输出可交付工厂或平台履约的平面生产图",
    uploads:[
    {"id":"u1","label":"上传印花设计稿","required":true,"max":5,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-artwork-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-1.webp"},{"name":"pod-artwork-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-2.webp"},{"name":"pod-artwork-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-3.webp"},{"name":"pod-artwork-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-4.webp"},{"name":"pod-artwork-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-5.webp"},{"name":"pod-artwork-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"专项品类",
    fields:[
      {id:"fulfillmentart-f0",kind:"pills",label:"专项品类",required:true,defaultValue:"通用",options:[{"label":"通用"},{"label":"T恤"},{"label":"马克杯"},{"label":"保温杯"},{"label":"圆形亚克力"},{"label":"圆形桌布"},{"label":"挂钟"}]},
    ],
  },
  {
    id:"s2", title:"成品尺寸", hint:"按原图 / 标准纸张 / 英寸规格出图；自定义尺寸填写宽高（mm）。",
    fields:[
      {id:"fulfillmentart-f1",kind:"pills",label:"成品尺寸",required:true,defaultValue:"按原图",options:[{"label":"按原图"},{"label":"A4（210×297）"},{"label":"DTG A3"},{"label":"12×16 in"},{"label":"自定义尺寸"}]},
      {id:"fulfillment-w",kind:"text",label:"成品宽（mm）",required:true,defaultValue:"",placeholder:"宽（mm）",visibleWhen:{"field":"成品尺寸","values":["自定义尺寸"]}},
      {id:"fulfillment-h",kind:"text",label:"成品高（mm）",required:true,defaultValue:"",placeholder:"高（mm）",visibleWhen:{"field":"成品尺寸","values":["自定义尺寸"]}},
    ],
  },
  {
    id:"s3", title:"出血",
    fields:[
      {id:"fulfillmentart-f2",kind:"pills",label:"出血",required:true,defaultValue:"3 mm 出血",options:[{"label":"不出血"},{"label":"3 mm 出血"},{"label":"5 mm 出血"}]},
    ],
  },
  {
    id:"s4", title:"印花工艺", hint:"输出平面生产稿，可直接给工厂或平台履约。",
    fields:[
      {id:"fulfillmentart-f3",kind:"pills",label:"印花工艺",required:true,defaultValue:"不限工艺",options:[{"label":"不限工艺"},{"label":"丝网印刷"},{"label":"DTG 直喷"},{"label":"DTF 热转印"},{"label":"刺绣"},{"label":"热升华"},{"label":"刻字膜"}]},
    ],
  },
  {
    id:"s5", title:"补充描述",
    fields:[
      {id:"fulfillmentart-f4",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：四周加裁切线、中心留 8mm 避开挂孔",maxLength:500,aiWrite:"图案居中，四周留 3mm 安全边距，输出平面生产稿，颜色按原设计稿。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "image-variant": {
    slug:"image-variant",
    title:"图裂变",
    help:"上传热卖印花图，选择裂变方向（配色 / 版式 / 元素 / 姿态 / 季节 / 风格），一键裂变出整组风格统一又互不雷同的新款图，快速铺款",
    uploads:[
    {"id":"u1","label":"上传热卖图","required":true,"max":1,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-hot-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/hot-1.webp"},{"name":"pod-hot-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/hot-2.webp"},{"name":"pod-hot-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/hot-3.webp"},{"name":"pod-hot-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/hot-4.webp"},{"name":"pod-hot-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/hot-5.webp"},{"name":"pod-hot-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/hot-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"裂变对象", hint:"仅裂变图案：只出干净图稿，不生成商品样机。图案+商品：允许连同商品效果一起变。",
    fields:[
      {id:"imagevariant-f0",kind:"pills",label:"裂变对象",required:true,defaultValue:"仅裂变图案",options:[{"label":"仅裂变图案"},{"label":"图案+商品"}]},
    ],
  },
  {
    id:"s2", title:"裂变方向", required:true,
    fields:[
      {id:"imagevariant-f1",kind:"cards",label:"裂变方向",required:true,maxSelect:8,options:[{"label":"配色裂变","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/variant/color.webp"},{"label":"版式裂变","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/variant/layout.webp"},{"label":"元素裂变","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/variant/element.webp"},{"label":"姿态裂变","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/variant/pose.webp"},{"label":"节令裂变","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/variant/season.webp"},{"label":"复古裂变","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/variant/retro.webp"},{"label":"单色裂变","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/variant/mono.webp"},{"label":"霓虹裂变","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/variant/neon.webp"}]},
    ],
  },
  {
    id:"s3", title:"裂变幅度", hint:"铺同系列款用「微调」，试新方向用「大改」。",
    fields:[
      {id:"imagevariant-f2",kind:"pills",label:"裂变幅度",options:[{"label":"微调"},{"label":"中等"},{"label":"大改"}]},
    ],
  },
  {
    id:"s4", title:"保持不变", hint:"锁住这些，裂变再多也还是同一个 IP。",
    fields:[
      {id:"imagevariant-f3",kind:"pills",label:"保持不变",multiple:true,defaultValue:["主体形象","绘画风格"],options:[{"label":"主体形象"},{"label":"绘画风格"},{"label":"主色调"},{"label":"画面文字"}]},
    ],
  },
  {
    id:"s5", title:"专项品类", hint:"曲面、圆形商品选对应品类，裁切与提取会按可印区域展开。通用不改变现有行为。",
    fields:[
      {id:"imagevariant-f4",kind:"pills",label:"专项品类",defaultValue:"通用",options:[{"label":"通用"},{"label":"T恤"},{"label":"马克杯"},{"label":"保温杯"},{"label":"圆形亚克力"},{"label":"圆形桌布"},{"label":"挂钟"}]},
    ],
  },
  {
    id:"s6", title:"补充要求",
    fields:[
      {id:"imagevariant-f5",kind:"textarea",label:"补充要求",defaultValue:"",placeholder:"如：适合男装、避免粉色系、保留画面里的英文标语",maxLength:500,aiWrite:"适合男装；避免粉色系；保留画面里的英文标语；构图简洁。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"每个裂变方向生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "style-transfer": {
    slug:"style-transfer",
    title:"风格转绘",
    help:"上传印花图，选一种或多种目标画风（水彩 / 刺绣 / 线稿 / 浮世绘等），一键把同一图案转绘成另一种画风",
    uploads:[
    {"id":"u1","label":"上传印花图","required":true,"max":1,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-motif-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-1.webp"},{"name":"pod-motif-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-2.webp"},{"name":"pod-motif-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-3.webp"},{"name":"pod-motif-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-4.webp"},{"name":"pod-motif-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-5.webp"},{"name":"pod-motif-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/motif-6.png"}]},
    {"id":"u-style-ref","label":"画风参考图","required":false,"max":2,"tips":["上传参考图和 / 或描述画风，二者至少填一项；参考图只借鉴画法，不会把内容带入结果。"],"samples":[],"description":"上传参考图和 / 或描述画风，二者至少填一项；参考图只借鉴画法，不会把内容带入结果。","visibleWhen":{"field":"画风来源","values":["自定义画风"]},"section":"目标画风"}
    ],
    sections:[
  {
    id:"s1", title:"目标画风", required:true,
    fields:[
      {id:"styletransfer-f0",kind:"tabs",label:"画风来源",defaultValue:"内置画风",options:[{"label":"内置画风"},{"label":"自定义画风"}]},
      {id:"styletransfer-f1",kind:"cards",label:"目标画风",required:true,multiple:true,maxSelect:12,visibleWhen:{"field":"画风来源","values":["内置画风"]},options:[{"label":"水彩","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/watercolor.webp"},{"label":"刺绣","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/embroidery.webp"},{"label":"线稿","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/lineart.webp"},{"label":"扁平矢量","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/flat.webp"},{"label":"像素风","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/pixel.webp"},{"label":"浮世绘","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/ukiyoe.webp"},{"label":"黏土","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/clay.webp"},{"label":"涂鸦","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/graffiti.webp"},{"label":"剪纸","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/papercut.webp"},{"label":"油画","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/oil.webp"},{"label":"日系动漫","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/anime.webp"},{"label":"国风水墨","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/style/chinese.webp"}]},
    ],
  },
  {
    id:"s2", title:"保真强度",
    fields:[
      {id:"styletransfer-desc",kind:"textarea",label:"画风描述",defaultValue:"",placeholder:"描述目标画风，例如：水彩晕染、低饱和莫兰迪色调、纸张纹理",maxLength:300,visibleWhen:{"field":"画风来源","values":["自定义画风"]},aiWrite:"水彩晕染画法，低饱和莫兰迪色调，保留手绘纸张纹理与轻微笔触感。"},
      {id:"styletransfer-f2",kind:"pills",label:"保真强度",defaultValue:"严格保形",options:[{"label":"严格保形"},{"label":"标准"},{"label":"大胆重绘"}]},
    ],
  },
  {
    id:"s3", title:"补充描述",
    fields:[
      {id:"styletransfer-f3",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：线条再粗一点、背景留白、保持原有配色",maxLength:500,aiWrite:"保留原图案构图与轮廓；颜色柔和一点；线条边缘清晰。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"每种画风生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "local-replace": {
    slug:"local-replace",
    title:"局部替换",
    help:"上传印花图，用文字圈定要替换的局部（某个元素 / 文字 / 配色 / 背景），只改这一处，其余画面保持完全一致",
    uploads:[
    {"id":"u1","label":"上传印花图","required":true,"max":1,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-artwork-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-1.webp"},{"name":"pod-artwork-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-2.webp"},{"name":"pod-artwork-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-3.webp"},{"name":"pod-artwork-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-4.webp"},{"name":"pod-artwork-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-5.webp"},{"name":"pod-artwork-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-6.png"}]},
    {"id":"u2","label":"替换参考图","required":false,"max":1,"tips":[],"samples":[]}
    ],
    sections:[
  {
    id:"s1", title:"替换类型",
    fields:[
      {id:"localreplace-f0",kind:"pills",label:"替换类型",defaultValue:"图案元素",options:[{"label":"图案元素"},{"label":"画面文字"},{"label":"局部配色"},{"label":"背景底纹"}]},
    ],
  },
  {
    id:"s2", title:"涂选要替换的区域涂选或文字描述，二选一", required:true, hint:"在图上把要替换掉的部分涂出来，比文字描述准得多；涂过的红色区域会被替换，其余画面逐像素保持不变。也可以不涂、改用下面的文字描述。",
    fields:[
      {id:"localreplace-f1",kind:"mask",label:"涂选要替换的区域",required:false},
    ],
  },
  {
    id:"s3", title:"替换哪里",
    fields:[
      {id:"localreplace-f2",kind:"textarea",label:"替换哪里",defaultValue:"",placeholder:"如：小兔子身上的棕色连体衣 / 画面右下角的英文小字",maxLength:300,aiWrite:"替换图案中右侧的那朵红色花朵；其余部分保持原样。"},
    ],
  },
  {
    id:"s4", title:"换成什么", required:true,
    fields:[
      {id:"localreplace-f3",kind:"textarea",label:"换成什么",required:true,defaultValue:"",placeholder:"如：换成红色冬装外套和围巾 / 文字改为 HAPPY DAY",maxLength:300,aiWrite:"换成一朵白色小雏菊，花心浅黄，水彩手绘质感，与周围图案风格一致。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
    requireOneOf:{"labels":["涂选要替换的区域","替换哪里"],"message":"请涂选要替换的区域，或填写「替换哪里」"},
  },
  "print-mockup": {
    slug:"print-mockup",
    title:"印花效果图",
    help:"上传印花设计稿，勾选承印品类（T恤 / 卫衣 / 马克杯 / 抱枕 / 帆布袋 / 手机壳 / 挂钟 / 铁皮画 等），一键批量出实拍级商品效果图",
    uploads:[
    {"id":"u1","label":"上传印花设计稿","required":true,"max":1,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-artwork-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-1.webp"},{"name":"pod-artwork-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-2.webp"},{"name":"pod-artwork-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-3.webp"},{"name":"pod-artwork-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-4.webp"},{"name":"pod-artwork-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-5.webp"},{"name":"pod-artwork-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/artwork-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"承印品类", required:true,
    fields:[
      {id:"printmockup-f0",kind:"cards",label:"承印品类",required:true,multiple:true,maxSelect:12,defaultValue:["T恤","马克杯","抱枕"],options:[{"label":"T恤","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/tshirt.webp"},{"label":"卫衣","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/hoodie.webp"},{"label":"马克杯","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/mug.webp"},{"label":"抱枕","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/pillow.webp"},{"label":"帆布袋","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/tote.webp"},{"label":"手机壳","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/phonecase.webp"},{"label":"装饰画","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/poster.webp"},{"label":"挂钟","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/wallclock.webp"},{"label":"铁皮画","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/metalsign.webp"},{"label":"毛毯","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/blanket.webp"},{"label":"鼠标垫","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/mousepad.webp"},{"label":"袜子","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/mockup/socks.webp"}]},
    ],
  },
  {
    id:"s2", title:"商品底色", required:true, hint:"品类 × 底色 = 出图单元，当前共 3 个单元（每单元再按下方张数出图）。",
    fields:[
      {id:"printmockup-f1",kind:"swatches",label:"商品底色",required:true,multiple:true,maxSelect:8,defaultValue:["白色"],options:[{"label":"白色","color":"#ffffff"},{"label":"黑色","color":"#111111"},{"label":"麻灰","color":"#9e9e9e"},{"label":"藏青","color":"#1f2d4a"},{"label":"燕麦","color":"#e8dcc5"},{"label":"军绿","color":"#4b5d3a"},{"label":"酒红","color":"#6b1f2a"},{"label":"藕粉","color":"#dcb3b0"}]},
    ],
  },
  {
    id:"s3", title:"印花工艺",
    fields:[
      {id:"printmockup-f2",kind:"pills",label:"印花工艺",defaultValue:"不限工艺",options:[{"label":"不限工艺"},{"label":"丝网印刷"},{"label":"DTG 直喷"},{"label":"DTF 热转印"},{"label":"刺绣"},{"label":"热升华"},{"label":"刻字膜"}]},
    ],
  },
  {
    id:"s4", title:"拍摄形式",
    fields:[
      {id:"printmockup-f3",kind:"pills",label:"拍摄形式",defaultValue:"纯色棚拍",options:[{"label":"纯色棚拍"},{"label":"生活场景"},{"label":"模特上身"},{"label":"平铺俯拍"}]},
    ],
  },
  {
    id:"s5", title:"拍摄角度", hint:"不选则由 AI 按商品品类挑合适的角度；鼠标移到选项上可看示例图",
    fields:[
      {id:"printmockup-f4",kind:"pills",label:"拍摄角度",defaultValue:"智能选择",options:[{"label":"智能选择"},{"label":"正面"},{"label":"侧面45度"},{"label":"正侧面"},{"label":"背面"},{"label":"平视正视"},{"label":"俯视30度"},{"label":"俯视45度"},{"label":"仰视30度"},{"label":"仰视45度"},{"label":"细节特写"}]},
    ],
  },
  {
    id:"s6", title:"补充描述", hint:"一个品类算一个出图单元，总张数 = 品类数 × 每个品类张数。",
    fields:[
      {id:"printmockup-f5",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：T恤用黑色、印花放在胸前正中、背景浅灰",maxLength:500,aiWrite:"T恤用黑色、印花放在胸前正中、背景浅灰；突出印花细节与面料质感。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"每个品类生成张数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"},"totalHint":"=1 张设计稿 × 3 个出图单元 × 每个 1 张 = 共 3 张"},
  },
  "smart-cutout": {
    slug:"smart-cutout",
    title:"智能抠图",
    help:"智能识别图像边缘，完美处理发丝、半透明、复杂镂空等极高难度区域；专为印花抠图而生，专项应对直喷 / 烫画等工艺的抠图差异，输出透明底 PNG",
    uploads:[
    {"id":"u1","label":"上传待抠图片","required":true,"max":5,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-cutout-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/cutout-1.webp"},{"name":"pod-cutout-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/cutout-2.webp"},{"name":"pod-cutout-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/cutout-3.webp"},{"name":"pod-cutout-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/cutout-4.webp"},{"name":"pod-cutout-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/cutout-5.webp"},{"name":"pod-cutout-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/cutout-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"抠图模式",
    fields:[
      {id:"smartcutout-f0",kind:"tiles",label:"抠图模式",required:true,defaultValue:"通用自动",options:[{"label":"通用自动","desc":"一键识别主体，适合大多数图"},{"label":"印花抠图","desc":"纺织印花 / 镂空图案专用"},{"label":"发丝精修","desc":"发丝、半透明、复杂边缘"},{"label":"商品抠图","desc":"硬边商品，边缘干净利落"}]},
    ],
  },
  {
    id:"s2", title:"边缘处理",
    fields:[
      {id:"smartcutout-f1",kind:"pills",label:"边缘处理",required:true,defaultValue:"不增强",options:[{"label":"不增强"},{"label":"轻微"},{"label":"强"}]},
    ],
  },
  {
    id:"s3", title:"补充描述",
    fields:[
      {id:"smartcutout-f2",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：保留主体投影、把画面里的手一并抠掉、边缘再收紧一点",maxLength:500,aiWrite:"保留发丝与蕾丝边缘细节；去掉背景阴影；输出透明底 PNG。"},
      {id:"smartcutout-x50",kind:"pills",label:"输出底色",allowDeselect:true,hint:"输出尺寸随原图，不区分 1K / 2K / 4K；支持批量上传。",defaultValue:"透明底 PNG",options:[{"label":"透明底 PNG"}]},
    ],
  }
    ],
    outputs:{"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"}},
    submitCredit:"3 点数",
  },
  "product-main": {
    slug:"product-main",
    title:"商品主图",
    help:"上传一张主图模板（版式来源）与你的商品图，AI 保持模板的版式、背景与排布，把商品换成你的，一键生成高转化商品主图",
    uploads:[
    {"id":"u1","label":"上传商品图","required":true,"max":3,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-product-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-1.webp"},{"name":"pod-product-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-2.webp"},{"name":"pod-product-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-3.webp"},{"name":"pod-product-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-4.webp"},{"name":"pod-product-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-5.webp"},{"name":"pod-product-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-6.png"}]},
    {"id":"u-product-main-tpl","label":"上传模板图","required":true,"max":1,"tips":["上传一张你认可的成品图当版式来源，仅 1 张；商品仍取上方那张共享上传卡。","模板图只提供版式与背景，不会被当成你的商品；商品来自上方那张上传卡。"],"samples":[],"description":"上传一张你认可的成品图当版式来源，仅 1 张","visibleWhen":{"field":"模板来源","values":["自行上传"]},"section":"上传模板图"}
    ],
    sections:[
  {
    id:"s1", title:"上传模板图", required:true, hint:"官方版式只提供构图与背景，不会被当成你的商品；再点一次可取消选择。",
    fields:[
      {id:"productmain-f0",kind:"tabs",label:"模板来源",required:true,defaultValue:"官方模板",options:[{"label":"官方模板"},{"label":"自行上传"}]},
      {id:"product-main-cat",kind:"pills",label:"模板分类",defaultValue:"全部",visibleWhen:{"field":"模板来源","values":["官方模板"]},options:[{"label":"全部"},{"label":"宫格"},{"label":"单品"},{"label":"分栏"},{"label":"细节"},{"label":"场景"},{"label":"调性"}]},
      {id:"productmain-f1",kind:"cards",label:"选择模板",visibleWhen:{"field":"模板来源","values":["官方模板"]},filterBy:"模板分类",options:[{"label":"四宫格","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/grid4.webp","group":"宫格"},{"label":"六宫格","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/grid6.webp","group":"宫格"},{"label":"居中主体","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/hero-center.webp","group":"单品"},{"label":"展台居中","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/hero-podium.webp","group":"单品"},{"label":"左右分栏","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/split-lr.webp","group":"分栏"},{"label":"斜切分割","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/split-diag.webp","group":"分栏"},{"label":"三段竖排","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/stack3.webp","group":"分栏"},{"label":"双栏细节","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/detail2.webp","group":"细节"},{"label":"生活场景","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/scene-life.webp","group":"场景"},{"label":"平铺俯拍","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/scene-flat.webp","group":"场景"},{"label":"深色高级","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/contrast.webp","group":"调性"},{"label":"浅彩清新","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/pastel.webp","group":"调性"}]},
    ],
  },
  {
    id:"s2", title:"保持模板的", hint:"勾选的部分会 1:1 沿用模板，其余交给 AI 按你的商品重排。",
    fields:[
      {id:"productmain-f2",kind:"pills",label:"保持模板的",multiple:true,defaultValue:["版式排布","背景底色","光影氛围"],options:[{"label":"版式排布"},{"label":"背景底色"},{"label":"光影氛围"},{"label":"文字排版"},{"label":"装饰元素"}]},
    ],
  },
  {
    id:"s3", title:"拍摄角度", hint:"不选则由 AI 按商品品类挑合适的角度；鼠标移到选项上可看示例图",
    fields:[
      {id:"productmain-f3",kind:"pills",label:"拍摄角度",defaultValue:"智能选择",options:[{"label":"智能选择"},{"label":"正面"},{"label":"侧面45度"},{"label":"正侧面"},{"label":"背面"},{"label":"平视正视"},{"label":"俯视30度"},{"label":"俯视45度"},{"label":"俯视"},{"label":"正面俯视"},{"label":"仰视30度"},{"label":"仰视45度"},{"label":"平铺俯拍"},{"label":"细节特写"}]},
    ],
  },
  {
    id:"s4", title:"文案信息",
    fields:[
      {id:"productmain-f4",kind:"text",label:"商品名称",defaultValue:"",placeholder:"请输入商品名称"},
      {id:"productmain-f5",kind:"text",label:"图片文案",defaultValue:"",placeholder:"请输入要出现在图上的文案"},
      {id:"productmain-f6",kind:"select",label:"语种",defaultValue:"简体中文",choices:["简体中文","繁体中文","英语","德语","西班牙语","日语","法语","葡萄牙语","阿拉伯语","韩语","俄语","马来语","泰语","意大利语","越南语","印尼语","波兰语","土耳其语","荷兰语"]},
    ],
  },
  {
    id:"s5", title:"补充描述",
    fields:[
      {id:"productmain-f7",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：商品放大一点占满画面中部、模板右上角的促销角标去掉、背景改成浅灰",maxLength:500,aiWrite:"保持模板的构图与光影；商品主体自然融入；文案排版清晰、不遮挡商品。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "targeted-replace": {
    slug:"targeted-replace",
    title:"定向替换图",
    help:"上传成品模板图与商品图，指定要替换的那一块（第几格 / 哪个位置），只替换该处的商品，模板的版式、文字与其余画面保持不变",
    uploads:[
    {"id":"u1","label":"上传商品图","required":true,"max":3,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-product-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-1.webp"},{"name":"pod-product-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-2.webp"},{"name":"pod-product-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-3.webp"},{"name":"pod-product-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-4.webp"},{"name":"pod-product-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-5.webp"},{"name":"pod-product-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/product-6.png"}]},
    {"id":"u-targeted-replace-tpl","label":"上传模板图","required":true,"max":1,"tips":["上传一张你认可的成品图当版式来源，仅 1 张；商品仍取上方那张共享上传卡。","模板图只提供版式与背景，不会被当成你的商品；商品来自上方那张上传卡。"],"samples":[],"description":"上传一张你认可的成品图当版式来源，仅 1 张","visibleWhen":{"field":"模板来源","values":["自行上传"]},"section":"上传模板图"}
    ],
    sections:[
  {
    id:"s1", title:"上传模板图", required:true, hint:"官方版式只提供构图与背景，不会被当成你的商品；再点一次可取消选择。",
    fields:[
      {id:"targetedreplace-f0",kind:"tabs",label:"模板来源",required:true,defaultValue:"官方模板",options:[{"label":"官方模板"},{"label":"自行上传"}]},
      {id:"targeted-replace-cat",kind:"pills",label:"模板分类",defaultValue:"全部",visibleWhen:{"field":"模板来源","values":["官方模板"]},options:[{"label":"全部"},{"label":"宫格"},{"label":"单品"},{"label":"分栏"},{"label":"细节"},{"label":"场景"},{"label":"调性"}]},
      {id:"targetedreplace-f1",kind:"cards",label:"选择模板",visibleWhen:{"field":"模板来源","values":["官方模板"]},filterBy:"模板分类",options:[{"label":"四宫格","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/grid4.webp","group":"宫格"},{"label":"六宫格","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/grid6.webp","group":"宫格"},{"label":"居中主体","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/hero-center.webp","group":"单品"},{"label":"展台居中","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/hero-podium.webp","group":"单品"},{"label":"左右分栏","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/split-lr.webp","group":"分栏"},{"label":"斜切分割","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/split-diag.webp","group":"分栏"},{"label":"三段竖排","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/stack3.webp","group":"分栏"},{"label":"双栏细节","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/detail2.webp","group":"细节"},{"label":"生活场景","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/scene-life.webp","group":"场景"},{"label":"平铺俯拍","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/scene-flat.webp","group":"场景"},{"label":"深色高级","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/contrast.webp","group":"调性"},{"label":"浅彩清新","image":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/tpl/pastel.webp","group":"调性"}]},
    ],
  },
  {
    id:"s2", title:"替换位置", hint:"选「智能识别」由 AI 找出最该换的那一处；位置不好描述时用「文字描述」写清楚。",
    fields:[
      {id:"targetedreplace-f2",kind:"pills",label:"替换位置",required:true,defaultValue:"智能识别",options:[{"label":"智能识别"},{"label":"第 1 处"},{"label":"第 2 处"},{"label":"第 3 处"},{"label":"第 4 处"},{"label":"文字描述"}]},
    ],
  },
  {
    id:"s3", title:"文案信息",
    fields:[
      {id:"targetedreplace-f3",kind:"text",label:"商品名称",defaultValue:"",placeholder:"请输入商品名称"},
      {id:"targetedreplace-f4",kind:"text",label:"图片文案",defaultValue:"",placeholder:"请输入要出现在图上的文案"},
    ],
  },
  {
    id:"s4", title:"补充描述",
    fields:[
      {id:"targetedreplace-f5",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：替换后的商品角度跟原格保持一致、投影方向不变、不要动旁边那格的文字",maxLength:500,aiWrite:"保持模板的构图与光影；商品主体自然融入；文案排版清晰、不遮挡商品。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "product-size": {
    slug:"product-size",
    title:"商品尺寸图",
    help:"上传商品图并填写长 / 宽 / 高（至少一项），一键生成带标注线与尺寸数字的规范商品尺寸图，支持多语种与多单位",
    uploads:[
    {"id":"u1","label":"上传你的商品素材图","required":true,"max":3,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-material-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-1.webp"},{"name":"pod-material-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-2.webp"},{"name":"pod-material-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-3.webp"},{"name":"pod-material-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-4.webp"},{"name":"pod-material-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-5.webp"},{"name":"pod-material-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"商品名称",
    fields:[
      {id:"productsize-f0",kind:"text",label:"商品名称",defaultValue:"",placeholder:"请输入商品名称"},
    ],
  },
  {
    id:"s2", title:"尺寸", required:true, hint:"至少填写长 / 宽 / 高其中一项；只填数字即可，单位按上方选择自动附加。", requireOneOf:["productsize-f2","productsize-f3","productsize-f4"],
    fields:[
      {id:"productsize-f1",kind:"pills",label:"尺寸",required:true,defaultValue:"cm",options:[{"label":"cm"},{"label":"mm"},{"label":"m"},{"label":"英寸"}]},
      {id:"productsize-f2",kind:"text",label:"长",defaultValue:"",placeholder:"长"},
      {id:"productsize-f3",kind:"text",label:"宽",defaultValue:"",placeholder:"宽"},
      {id:"productsize-f4",kind:"text",label:"高",defaultValue:"",placeholder:"高"},
    ],
  },
  {
    id:"s3", title:"标注风格",
    fields:[
      {id:"productsize-f5",kind:"pills",label:"标注风格",required:true,defaultValue:"技术标注",options:[{"label":"技术标注"},{"label":"简洁箭头"},{"label":"参照物对比"}]},
    ],
  },
  {
    id:"s4", title:"语种",
    fields:[
      {id:"productsize-f6",kind:"select",label:"语种",defaultValue:"简体中文",choices:["简体中文","繁体中文","英语","德语","西班牙语","日语","法语","葡萄牙语","阿拉伯语","韩语","俄语","马来语","泰语","意大利语","越南语","印尼语","波兰语","土耳其语","荷兰语"]},
    ],
  },
  {
    id:"s5", title:"补充描述",
    fields:[
      {id:"productsize-f7",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：标注线画在商品外侧不要压住产品、单位跟数字之间留空格、再加一条对角线尺寸",maxLength:500,aiWrite:"标注线画在商品外侧不要压住产品；单位跟数字之间留空格；再加一条对角线尺寸。"},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "scene-image": {
    slug:"scene-image",
    title:"场景图",
    help:"上传商品素材图（支持多角度），填写卖点，一键生成多款贴合卖点的场景图；可控制是否出现人物与文字，支持多语种",
    uploads:[
    {"id":"u1","label":"上传你的商品素材图","required":true,"max":3,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[{"name":"pod-material-1","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-1.webp"},{"name":"pod-material-2","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-2.webp"},{"name":"pod-material-3","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-3.webp"},{"name":"pod-material-4","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-4.webp"},{"name":"pod-material-5","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-5.webp"},{"name":"pod-material-6","url":"https://img-oss.kkfapiao.com/pdftools/design/assets/pod/sample/material-6.png"}]}
    ],
    sections:[
  {
    id:"s1", title:"商品名称",
    fields:[
      {id:"sceneimage-f0",kind:"text",label:"商品名称",defaultValue:"",placeholder:"请输入商品名称"},
    ],
  },
  {
    id:"s2", title:"商品卖点信息",
    fields:[
      {id:"sceneimage-f1",kind:"textarea",label:"商品卖点信息",defaultValue:"",placeholder:"请输入商品卖点，AI 将根据卖点生成更贴合的场景图",maxLength:1000,aiWrite:"产品名称：便携保温杯；核心卖点：316 不锈钢内胆、24 小时保温、容量 500ml；适用人群：通勤上班族；期望场景：木质桌面与清晨窗边。"},
    ],
  },
  {
    id:"s3", title:"场景倾向",
    fields:[
      {id:"sceneimage-f2",kind:"pills",label:"场景倾向",required:true,defaultValue:"智能匹配",options:[{"label":"智能匹配"},{"label":"室内家居"},{"label":"户外自然"},{"label":"城市街拍"},{"label":"咖啡店"},{"label":"办公桌面"},{"label":"纯色棚拍"},{"label":"节日氛围"}]},
    ],
  },
  {
    id:"s4", title:"拍摄角度", hint:"不选则由 AI 按商品品类挑合适的角度；鼠标移到选项上可看示例图",
    fields:[
      {id:"sceneimage-f3",kind:"pills",label:"拍摄角度",defaultValue:"智能选择",options:[{"label":"智能选择"},{"label":"正面"},{"label":"侧面45度"},{"label":"正侧面"},{"label":"背面"},{"label":"平视正视"},{"label":"俯视30度"},{"label":"俯视45度"},{"label":"俯视"},{"label":"正面俯视"},{"label":"仰视30度"},{"label":"仰视45度"},{"label":"细节特写"}]},
    ],
  },
  {
    id:"s5", title:"画面元素",
    fields:[
      {id:"sceneimage-f4",kind:"switch",label:"人物展示",desc:"允许场景图中出现人物",defaultValue:false},
      {id:"sceneimage-f5",kind:"switch",label:"文字展示",desc:"允许场景图中出现文字",defaultValue:false},
    ],
  },
  {
    id:"s6", title:"语种",
    fields:[
      {id:"sceneimage-f6",kind:"select",label:"语种",defaultValue:"简体中文",choices:["简体中文","繁体中文","英语","德语","西班牙语","日语","法语","葡萄牙语","阿拉伯语","韩语","俄语","马来语","泰语","意大利语","越南语","印尼语","波兰语","土耳其语","荷兰语"]},
    ],
  }
    ],
    outputs:{"ratio":{"options":["1:1","2:3","3:2","3:4","4:3","4:5","5:4","9:16","16:9","1:2","2:1","21:9"],"defaultValue":"1:1"},"count":{"label":"生成套数","options":["1","2","3","4","5","6","8"],"defaultValue":"1"},"model":{"options":["模型2.0","模型2.5"],"defaultValue":"模型2.0"},"resolution":{"options":["1K","2K","4K"],"defaultValue":"1K"}},
  },
  "pod-title": {
    slug:"pod-title",
    title:"POD 标题提取",
    help:"上传印花或商品图，选 Temu / Amazon / Etsy / TikTok Shop，可填禁用词、必含词与长尾词，一次出多条可直接复制的标题",
    uploads:[
    {"id":"u1","label":"上传热卖图","required":true,"max":6,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[]}
    ],
    sections:[
  {
    id:"s1", title:"目标平台", required:true,
    fields:[
      {id:"podtitle-f0",kind:"tabs",label:"目标平台",defaultValue:"Temu",options:[{"label":"Temu"},{"label":"Amazon"},{"label":"Etsy"},{"label":"TikTok Shop"}]},
    ],
  },
  {
    id:"s2", title:"标题关键词",
    fields:[
      {id:"podtitle-f1",kind:"text",label:"禁用词",defaultValue:"",placeholder:"标题里不要出现的词，逗号分隔"},
      {id:"podtitle-f2",kind:"text",label:"必含词",defaultValue:"",placeholder:"每条标题都要带上的词"},
      {id:"podtitle-f3",kind:"text",label:"长尾词",defaultValue:"",placeholder:"希望覆盖的搜索长尾"},
      {id:"podtitle-f4",kind:"text",label:"补充描述",defaultValue:"",placeholder:"如：面向欧美男装、突出夏季"},
    ],
  }
    ],
    outputs:{"count":{"label":"生成条数","options":["4","6","8","10","12","16","20"],"defaultValue":"8"}},
    actionLabel:"生成标题",
    submitCredit:"1 点数",
  },
  "print-ip-check": {
    slug:"print-ip-check",
    title:"印花侵权检测",
    help:"上传印花稿，勾选要查的维度（视觉雷同 / 品牌标识 / 影视动漫 IP），AI 给出高 / 中 / 低风险分级与修改建议。不做北美版权库检索，结论仅供参考",
    uploads:[
    {"id":"u1","label":"上传印花图","required":true,"max":1,"tips":["请上传清晰且能够尽量展示商品全貌的图片","建议上传多角度商品图，以获得更理想的结果","jpg、png、webp 格式，不支持上传 gif","图片分辨率小于 4096×4096，大小不超过 10MB","支持 JPG / PNG / WebP，单张 ≤10MB、≤36MP"],"samples":[]}
    ],
    sections:[
  {
    id:"s1", title:"检测维度", hint:"可多选。本功能不做版权库检索，结论仅供参考。",
    fields:[
      {id:"printipcheck-f1",kind:"pills",label:"检测维度",required:false,multiple:true,defaultValue:["视觉雷同","品牌标识","影视动漫 IP"],options:[{"label":"视觉雷同"},{"label":"品牌标识"},{"label":"影视动漫 IP"}]},
      {id:"printipcheck-f0",kind:"textarea",label:"补充描述",defaultValue:"",placeholder:"如：这是原创插画 / 角色参考了某部动画请重点看 IP",maxLength:300},
    ],
  }
    ],
    outputs:{},
    actionLabel:"开始检测",
    submitCredit:"8 点数",
  },
};
