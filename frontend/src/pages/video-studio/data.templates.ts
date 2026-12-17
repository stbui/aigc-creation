/**
 * 参考页预制视频模板与主体静态数据（25 条模板 + 12 个主体，来自参考页抓取）。
 */

export interface VideoTemplate {
  id: string;
  title: string;
  model: string;
  duration: string;
  ratio: string;
  badge: string;
  prompt: string;
  categories: string[];
  cover: string;
  /** 参考页预览视频直链（本地封面作为 poster） */
  video: string;
  /** 输入素材图（@图1..N，本地化；封面抓取不完整时由组件补资源位） */
  assets: string[];
  /** 参考页卡片展示的输入素材总数 */
  assetCount: number;
  refMode: string;
}

export const VIDEO_TEMPLATES: readonly VideoTemplate[] = [
  {
    "id": "v-tpl-1",
    "title": "蓝色花卉桑蚕丝旗袍",
    "model": "全能多图参考 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "3 素材",
    "prompt": "@图2 是分镜故事板，根据分镜故事板生成对应的广告大片，分镜之间衔接要自然，不要转场，故事板 @图2 是参考，严格按照提示词来生成，生成过程中不要改变产品，模特严格按照故事板 @图1 模特的形象，要有旁白，要有舒缓的音乐",
    "categories": [
      "全能多图",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-01.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1788408841578_40d40feb/0/0138db7f5e84162ed01cf2f2ffe785d8c3fff343e8662658539c79c90d610305.mp4",
    "assets": ["/video-studio/templates/assets/vt-01-01.webp","/video-studio/templates/assets/vt-01-02.webp","/video-studio/templates/assets/vt-01-03.webp"],
    "assetCount": 3,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-2",
    "title": "花园草帽 · 商业广告",
    "model": "全能多图参考 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "4 素材",
    "prompt": "@图4 是产品多视图，@图1 是分镜故事板，根据分镜故事板生成对应的短视频，分镜之间衔接自然，故事板是参考，严格按照故事板提示词来生成，生成过程中不能改变产品，@图2 是场景图，@图3 是模特，要有旁白，音乐要舒缓",
    "categories": [
      "全能多图",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-02.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1788149330674_be2ea6bd/0/d4caa73aa18931ef27426d335388fc0e427b7202e55303d5cbf039d63abdbc1b.mp4",
    "assets": ["/video-studio/templates/assets/vt-02-01.webp","/video-studio/templates/assets/vt-02-02.webp","/video-studio/templates/assets/vt-02-03.webp"],
    "assetCount": 4,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-3",
    "title": "黑色简约男装 · 分镜带货",
    "model": "全能多图参考 · Seedance 2.5",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "3 素材",
    "prompt": "@图1 是分镜故事板，@图3 是产品多视图，根据分镜故事板生成对应的短视频，分镜之间要衔接自然，不要有转场特效，故事板严格按照前 5 屏画面连续生成，生成过程中要保持产品版型与面料纹理一致，配有舒缓旁白与音乐",
    "categories": [
      "全能多图",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-03.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1788774464744_5a983faa/0/9675f61376a19b434cbc4687530a983a9f19f00a2cc77405cf60c9c5a9d28dc2.mp4",
    "assets": ["/video-studio/templates/assets/vt-03-01.webp","/video-studio/templates/assets/vt-03-02.webp","/video-studio/templates/assets/vt-03-03.webp"],
    "assetCount": 3,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-4",
    "title": "深蓝色针织开衫",
    "model": "全能多图参考 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "3 素材",
    "prompt": "@图1 是分镜故事板，@图3 是产品白底图，根据分镜故事板生成对应的短视频，分镜之间衔接要自然，不要转场特效，参考 @图2 柔和棚拍光线，生成过程中严格保持开衫纽扣、针织纹理与版型不变",
    "categories": [
      "全能多图",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-04.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1788861510199_ff50186d/0/5979179aaf822029bf6623b8a5e7d0db995f7587fb8f4eeb75c293735a248763.mp4",
    "assets": ["/video-studio/templates/assets/vt-04-01.webp","/video-studio/templates/assets/vt-04-02.webp","/video-studio/templates/assets/vt-04-03.webp"],
    "assetCount": 3,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-5",
    "title": "蓝色编织数据线 · 3C带货",
    "model": "全能多图参考 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "2 素材",
    "prompt": "@图1 是分镜故事板，@图2 是产品多视图，根据分镜故事板生成对应的短视频，分镜之间要衔接自然，不要有转场特效，突出蓝色编织线身与金属端子细节，生成过程中保持产品结构完全一致，搭配舒缓轻音乐",
    "categories": [
      "全能多图",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-05.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1788776966063_09073d92/0/830d0d472e8aadb11bc236cbd35f8571582ce1f81b3f4bb4613e27eebf3e12e7.mp4",
    "assets": ["/video-studio/templates/assets/vt-05-01.webp","/video-studio/templates/assets/vt-05-02.webp"],
    "assetCount": 2,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-6",
    "title": "大红袍茶礼 · 国风广告",
    "model": "全能多图参考 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "2 素材",
    "prompt": "@图2 是产品白底三视图，@图1 是分镜故事板，根据分镜故事板生成对应的产品广告，分镜之间衔接自然，不要用转场特效，严格按照分镜节奏呈现茶罐烫金细节，模特按故事板男生形象呈现，配有温和旁白",
    "categories": [
      "全能多图",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-06.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1787890261312_131f4939/0/dfcd5b35806fe3c43f979846f7c0580e106e813b3cdb9938daeaa4729031966b.mp4",
    "assets": ["/video-studio/templates/assets/vt-06-01.webp","/video-studio/templates/assets/vt-06-02.webp"],
    "assetCount": 2,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-7",
    "title": "浅银蓝色镶钻高跟鞋",
    "model": "全能多图参考 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "2 素材",
    "prompt": "@图2 是产品白底图，@图1 是故事板，根据故事板生成对应的奢侈品鞋履广告，分镜之间衔接自然，不要生硬转场特效，重点展示 @图2 水钻高跟斜光折射与细跟优雅线条，生成过程中不改变鞋型",
    "categories": [
      "全能多图",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-07.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1788429764362_a5244449/0/160146c44f6a7ba7708131f49554ab9dc7c3e15a2ed81a58fc09ed2da21b8d21.mp4",
    "assets": ["/video-studio/templates/assets/vt-07-01.webp","/video-studio/templates/assets/vt-07-02.webp"],
    "assetCount": 2,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-8",
    "title": "雨夜霓虹电车",
    "model": "首帧生视频 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "16:9",
    "badge": "首帧图",
    "prompt": "0–2 秒车门开始关闭，女孩向前急走两步并举手；2–4 秒她清楚喊“等一下！”；4–5 秒她停下喘气，车门在合拢前暂停。声音：同期中文对白、雨声、脚步、车门提示音。",
    "categories": [
      "首帧动画",
      "动漫科幻"
    ],
    "cover": "/video-studio/templates/vt-08.webp",
    "video": "https://aifantas.com/course-assets/demo-cases/anime-video-lab/11-neon-tram-5s.mp4",
    "assets": ["/video-studio/templates/assets/vt-08-01.webp"],
    "assetCount": 1,
    "refMode": "first-last"
  },
  {
    "id": "v-tpl-9",
    "title": "雪原神社 · 白狐现身",
    "model": "首尾帧过渡 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "16:9",
    "badge": "首尾帧",
    "prompt": "0–1 秒门内撞响，男人与白狐同时抬头；1–3 秒男人上前抬手，白狐贴腿跟进；3–5 秒木门打开、蓝色狐灵显现并准确落到尾帧。声音：踩雪、撞门、木门与远铃。",
    "categories": [
      "首尾帧",
      "动漫科幻"
    ],
    "cover": "/video-studio/templates/vt-09.webp",
    "video": "https://aifantas.com/course-assets/demo-cases/anime-video-lab/13-snow-shrine-5s.mp4",
    "assets": ["/video-studio/templates/assets/vt-09-01.webp","/video-studio/templates/assets/vt-09-02.webp"],
    "assetCount": 1,
    "refMode": "first-last"
  },
  {
    "id": "v-tpl-10",
    "title": "海边限时配送",
    "model": "视频参考运镜 · Seedance 2.0 Mini",
    "duration": "15s",
    "ratio": "16:9",
    "badge": "视频参考",
    "prompt": "@视频1 只参考移动—急停—重新加速的节奏；@图1 锁定少年、自行车、送货箱、无人机和海岸。0–5 秒快速骑行，5–8 秒无人机报警并急刹，8–11 秒说“还有三分钟！”，11–15 秒重新加速。声音含同期对白、链条、急刹和旋翼。",
    "categories": [
      "视频参考",
      "动漫科幻"
    ],
    "cover": "/video-studio/templates/vt-10.webp",
    "video": "https://aifantas.com/course-assets/demo-cases/anime-video-lab/14-seaside-courier-15s.mp4",
    "assets": ["/video-studio/templates/assets/vt-10-01.webp"],
    "assetCount": 1,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-11",
    "title": "玉桥双雄对峙",
    "model": "全能多图参考 · Seedance 2.0",
    "duration": "15s",
    "ratio": "16:9",
    "badge": "3 素材",
    "prompt": "@图1 锁定超低机位玉桥冲突构图；@图2 锁定猴王毛发与黑金长棍；@图3 锁定神将甲胄与旗枪。0–2 秒神将喝止“止步！”；2–4 秒猴王回“试试！”并起棍；4–10 秒两回合攻防格挡；13–15 秒双方分开收势。",
    "categories": [
      "全能多图",
      "动漫科幻"
    ],
    "cover": "/video-studio/templates/vt-11.webp",
    "video": "https://aifantas.com/course-assets/demo-cases/myth-video-lab/21-jade-duel-15s.mp4",
    "assets": ["/video-studio/templates/assets/vt-11-01.webp","/video-studio/templates/assets/vt-11-02.webp","/video-studio/templates/assets/vt-11-03.webp"],
    "assetCount": 3,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-12",
    "title": "鲲化鹏 · 形态转场",
    "model": "首尾帧过渡 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "16:9",
    "badge": "首尾帧",
    "prompt": "严格从 @图1 巨鲲出海过渡到 @图2 大鹏展翼；主体方向和金色侧光连续，水面抬升成双翼轮廓，最终落到尾帧。声音：海浪、低频鲸鸣、展翼风压。",
    "categories": [
      "首尾帧",
      "动漫科幻"
    ],
    "cover": "/video-studio/templates/vt-12.webp",
    "video": "https://aifantas.com/course-assets/demo-cases/myth-video-lab/24-kunpeng-5s.mp4",
    "assets": ["/video-studio/templates/assets/vt-12-01.webp","/video-studio/templates/assets/vt-12-02.webp"],
    "assetCount": 1,
    "refMode": "first-last"
  },
  {
    "id": "v-tpl-13",
    "title": "咖啡馆重逢 · 双人对白",
    "model": "全能多图参考 · Seedance 2.0",
    "duration": "15s",
    "ratio": "16:9",
    "badge": "2 素材",
    "prompt": "@图1 锁定咖啡馆双人中景构图，@图2 锁定女主面容与服饰。0–4 秒男人把旧照片推到桌中央并说“你还是来了”；4–9 秒女人低头看照片再抬眼回答“我只想听真相”；9–15 秒男人移开目光呼气。声音：同期中文对白与雨天底噪。",
    "categories": [
      "全能多图",
      "真人短剧"
    ],
    "cover": "/video-studio/templates/vt-13.webp",
    "video": "https://aifantas.com/course-assets/demo-cases/live-action-drama-lab/25-cafe-reunion-15s.mp4",
    "assets": ["/video-studio/templates/assets/vt-13-01.webp","/video-studio/templates/assets/vt-13-02.webp"],
    "assetCount": 2,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-14",
    "title": "雨夜公交站告别",
    "model": "首尾帧过渡 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "16:9",
    "badge": "首尾帧",
    "prompt": "0–1 秒远处车灯照亮两人，男人回头；1–3 秒公交车停靠开门，男人快步上车；3–5 秒车门关闭，女人追半步停住放低雨伞并准确落到尾帧。声音：雨声、刹车气压、车门提示音。",
    "categories": [
      "首尾帧",
      "真人短剧"
    ],
    "cover": "/video-studio/templates/vt-14.webp",
    "video": "https://aifantas.com/course-assets/demo-cases/live-action-drama-lab/28-bus-goodbye-5s.mp4",
    "assets": ["/video-studio/templates/assets/vt-14-01.webp","/video-studio/templates/assets/vt-14-02.webp"],
    "assetCount": 1,
    "refMode": "first-last"
  },
  {
    "id": "v-tpl-15",
    "title": "酒店走廊谜案",
    "model": "视频参考运镜 · Seedance 2.0 Mini",
    "duration": "15s",
    "ratio": "16:9",
    "badge": "视频参考",
    "prompt": "@视频1 只参考缓慢靠近—停顿—回头的运镜节奏；@图1 锁定侦探、大衣、房卡与酒店走廊。侦探靠近门锁发现房卡异常，回头看向空走廊，低声说“有人来过。”声音：低语、脚步、门锁提示音与悬疑氛围。",
    "categories": [
      "视频参考",
      "真人短剧"
    ],
    "cover": "/video-studio/templates/vt-15.webp",
    "video": "https://aifantas.com/course-assets/demo-cases/live-action-drama-lab/29-hotel-mystery-15s.mp4",
    "assets": ["/video-studio/templates/assets/vt-15-01.webp"],
    "assetCount": 1,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-16",
    "title": "登上镜面王座",
    "model": "首尾帧过渡 · Seedance 2.0",
    "duration": "15s",
    "ratio": "16:9",
    "badge": "首尾帧",
    "prompt": "严格从 @图1 过渡到 @图2。0–5 秒朝圣者登上三层台阶，5–10 秒转身坐下，10–15 秒王座镜面由银色缓慢变为纯钴蓝并准确落到尾帧。声音：脚步回声、布料、金属轻响与低频合唱。",
    "categories": [
      "首尾帧",
      "动漫科幻"
    ],
    "cover": "/video-studio/templates/vt-16.webp",
    "video": "https://aifantas.com/course-assets/demo-cases/chrome-cosmos-lab/35-mirror-throne-15s.mp4",
    "assets": ["/video-studio/templates/assets/vt-16-01.webp","/video-studio/templates/assets/vt-16-02.webp"],
    "assetCount": 1,
    "refMode": "first-last"
  },
  {
    "id": "v-tpl-17",
    "title": "客厅茶会",
    "model": "全能多图参考 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "1 素材",
    "prompt": "固定镜头，手表轻微晃动 禁止人物出现，禁止画面模糊、禁止卡顿拖影、禁止闪烁跳帧，禁止过曝欠曝、禁止黑边水印、禁止杂乱背景、禁止色彩失真，禁止口型与台词不匹配、禁止道具穿帮、禁止镜头剧烈晃动，禁止恐怖、血腥、低俗元素，禁止画面杂乱无章、叙事断裂、背景穿帮",
    "categories": [
      "全能多图",
      "真人短剧"
    ],
    "cover": "/video-studio/templates/vt-17.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1788233586002_479f5017/0/f9dd3bde3da29c860d933d18b62853acbdf2f327b99b00abff5bd7ed7989113a.mp4",
    "assets": ["/video-studio/templates/assets/vt-17-01.webp"],
    "assetCount": 1,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-18",
    "title": "老式产房",
    "model": "全能多图参考 · Seedance 2.5",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "3 素材",
    "prompt": "画面： 第一人称婴儿视角。画面模糊、晃动，仰望建筑天花板上明亮的手术灯，光晕扩散。隐约可见戴着口罩和蓝色手术帽的医护人员轮廓在上方移动。一只戴着蓝色手套的手缓缓伸向镜头。 声音： 婴儿哭声渐起。背景音乐缓缓进入，悠扬的器乐曲，带有东方古典韵味。 画面： 视角逐渐聚焦，仰视一位年轻女性的脸。她满脸泪水，表情既痛苦又喜悦，嘴唇轻动。 母亲（轻声）： \"宝宝。\" 画面： 画面上浮现白色宋体标题—— 字幕： 《告别》",
    "categories": [
      "全能多图",
      "真人短剧"
    ],
    "cover": "/video-studio/templates/vt-18.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1787674611467_9d00c6a6/0/a05e8f248f1daf1eb196c6d53f827c6c2ddded757ba257636e757e0225788917.mp4",
    "assets": ["/video-studio/templates/assets/vt-18-01.webp","/video-studio/templates/assets/vt-18-02.webp","/video-studio/templates/assets/vt-18-03.webp"],
    "assetCount": 3,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-19",
    "title": "白色简约搭配",
    "model": "视频参考运镜 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "视频参考",
    "prompt": "参考已连接视频的动作节奏、身体姿态、镜头运动和时间顺序，生成一段新视频。保持参考视频的核心动作逻辑和运镜节奏，但画面主体、服装、场景和风格按当前提示词重新生成；动作自然连续，不要照搬原视频身份、背景或文字水印。模特是@图1",
    "categories": [
      "视频参考",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-19.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1787019306919_ddd3b14c/0/0801211e15d2051ccdf4035de73b70606c2f584ae602ad5fb3d42fd9aac87f24.mp4",
    "assets": ["/video-studio/templates/assets/vt-19-01.webp"],
    "assetCount": 1,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-20",
    "title": "角色正脸",
    "model": "视频参考运镜 · Seedance 2.0",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "视频参考",
    "prompt": "@图3 和 @图4 人物完美复刻 @视频2 的动作，运镜；保持 @图3 和 @图4 人物外观，样貌，衣服不变；背景是 @图1",
    "categories": [
      "视频参考",
      "真人短剧"
    ],
    "cover": "/video-studio/templates/vt-20.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1787716937495_8d439e35/0/bfc4a58605df1aaeedcdc00402108b30757486bc4c113c1864afaa5b0b27dde9.mp4",
    "assets": ["/video-studio/templates/assets/vt-20-01.webp","/video-studio/templates/assets/vt-20-02.webp"],
    "assetCount": 1,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-21",
    "title": "时尚女装搭配",
    "model": "视频参考运镜 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "视频参考",
    "prompt": "参考已连接视频的动作节奏、身体姿态、镜头运动和时间顺序，生成一段新视频。保持参考视频的核心动作逻辑和运镜节奏，但画面主体、服装、场景和风格按当前提示词重新生成；动作自然连续，不要照搬原视频身份、背景或文字水印。我要新的视频背景全程保持一致是原视频的背景，新的视频人物我要求是用我的 @图1 @图2 @视频3 @视频4 @图5 @图6 模特的人脸，整个视频要保持人脸一致 ，我不要出现参考原视频中的人脸，",
    "categories": [
      "视频参考",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-21.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1785831480828_ea58ae39/0/2092456deac5411fbde7bd18db7cea193db9884d41d7b6e32d2e2c0bca5f7384.mp4",
    "assets": ["/video-studio/templates/assets/vt-21-01.webp","/video-studio/templates/assets/vt-21-02.webp"],
    "assetCount": 1,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-22",
    "title": "印花牛仔裤",
    "model": "视频参考运镜 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "视频参考",
    "prompt": "参考已连接视频的动作节奏、身体姿态、镜头运动和时间顺序，生成一段新视频。保持参考视频的核心动作逻辑和运镜节奏，但画面主体、服装、场景和风格按当前提示词重新生成；动作自然连续，不要照搬原视频身份、背景或文字水印。 @图1 模特 ，生成过程中保持服饰不变，背景是参考视频的背景",
    "categories": [
      "视频参考",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-22.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1788848599945_b453e74a/0/2eb7c83bacfbad294793290665c71452d6839f4c46f90caf88f406dda7e1dabf.mp4",
    "assets": ["/video-studio/templates/assets/vt-22-01.webp"],
    "assetCount": 1,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-23",
    "title": "表情微光",
    "model": "全能多图参考 · Seedance 2.0",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "2 素材",
    "prompt": "8秒电影级写实视频，9:16竖屏。 - **场景：** @图2 - **构图：** 中近景，@图1 在画面中心偏左，男生只露出肩膀在画面前景，突出女生的表情 - **氛围：** 逆光、轻微的镜头光晕、空气中有细小的尘埃颗粒，伤感但温暖的色调 0-1.5s：中景， @图1 双手攥着行李箱拉杆站在男生面前，仰起头看他，身体微微前倾又停住，指节微微发白。 1.5-3s：缓慢推近到面部特写，@图1 眼睛里蓄满泪水，睫毛微微颤抖，嘴角努力挤出一个比哭还难看的笑，鼻尖泛红。 3-4.5s： @图1 嘴唇轻轻抿了一下又松开，像在忍住没说出口的告白。抬起一只手想碰对方又收回来，改成轻轻挥手，肩膀因压抑情绪微微抖动。 4.5-7s： @图1 开口说话，带着哽咽和鼻音，语速偏慢。\"不要想我……\"声音轻轻上扬带着逞强的笑意，\"你记得好好照顾自己\"声音突然放软变轻，尾音发颤。 7-8s： @图1 说完瞬间眼泪终于掉下来，顺着脸颊滑落。 @图1 低下头快速擦了一下眼睛，嘴角还挂着那个没收回的笑。 顶部漫射光加逆光轮廓，空气中有细小尘埃颗粒，伤感但温暖的暖色调，浅景深，4K 60帧，无字幕。",
    "categories": [
      "全能多图",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-23.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1787799436932_d296adad/0/ddba1b47c2a0d3f172ab495d22bb552af25ac6e6793a1735d5dd29c72c41c4cc.mp4",
    "assets": ["/video-studio/templates/assets/vt-23-01.webp","/video-studio/templates/assets/vt-23-02.webp"],
    "assetCount": 2,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-24",
    "title": "街头对峙",
    "model": "全能多图参考 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "1 素材",
    "prompt": "人物对着镜头念：欢迎大家进入小林的直播间，大家有问题可以一起讨论 人物声线:禁止青年音、少年音、清亮音19岁少女女声，清冷少女音，轻微机械感、低电子化声线，不是生硬机器人音，人声基底柔和，带一点点微弱电子颗粒质感，语速平稳克制，情绪冷静疏离，语速偏缓，咬字清晰，低音沉稳，没有甜腻感，略带未来赛博的空灵质感，情绪起伏很小，赏金猎人冷静理智的语调，自然真人质感，不要重度AI机械音。",
    "categories": [
      "全能多图",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-24.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1788596345170_0895c790/0/7fce552f13aec5e0a496fd5132544cc25dd4894d2c5046fefada045d6aacb651.mp4",
    "assets": ["/video-studio/templates/assets/vt-24-01.webp"],
    "assetCount": 1,
    "refMode": "multi-ref"
  },
  {
    "id": "v-tpl-25",
    "title": "大厦入口",
    "model": "全能多图参考 · Seedance 2.0 Mini",
    "duration": "5s",
    "ratio": "9:16",
    "badge": "4 素材",
    "prompt": "女主参考 @图2 @图3 ；场景参考 @图1 @图4 ； 镜头一 女主从大厦大门内走出来，来到 @图1 的画面中心线偏左的树荫底下。",
    "categories": [
      "全能多图",
      "电商带货"
    ],
    "cover": "/video-studio/templates/vt-25.webp",
    "video": "https://media.aifantas.com/generated/videos/vidjob_1788594420037_bcf6be05/0/bd94901385649b87298e0a10267ac0658c155e45a3dc1fd1864b3d8f8115f71f.mp4",
    "assets": ["/video-studio/templates/assets/vt-25-01.webp","/video-studio/templates/assets/vt-25-02.webp","/video-studio/templates/assets/vt-25-03.webp"],
    "assetCount": 4,
    "refMode": "multi-ref"
  }
];

export interface SubjectPreset {
  id: string;
  name: string;
  /** 主体类型：角色 / 场景 / 风格 / 细节 / 我的主体 */
  type: string;
  /** 主体风格描述 */
  desc: string;
  cover: string;
}

export const SUBJECT_PRESETS: readonly SubjectPreset[] = [
  {
    "id": "subject-1",
    "name": "胶片女主",
    "type": "角色",
    "desc": "胶片质感女主角人像，保持面部特征与自然肤色一致性",
    "cover": "/video-studio/subjects/subject-01.webp"
  },
  {
    "id": "subject-2",
    "name": "定妆角色",
    "type": "角色",
    "desc": "多角度服装与容貌严格保持一致的核心主体人物",
    "cover": "/video-studio/subjects/subject-02.webp"
  },
  {
    "id": "subject-3",
    "name": "黑白影调",
    "type": "角色",
    "desc": "高反差银盐黑白胶片人物，戏剧性侧逆光",
    "cover": "/video-studio/subjects/subject-03.webp"
  },
  {
    "id": "subject-4",
    "name": "列车女主",
    "type": "角色",
    "desc": "电影纪实车厢窗光旅人角色，保持面部与毛衣质感一致",
    "cover": "/video-studio/subjects/subject-04.webp"
  },
  {
    "id": "subject-5",
    "name": "奇幻萌狐",
    "type": "角色",
    "desc": "戴针织围巾与皮包的 3D 毛绒小狐狸主角，森系阳光光影",
    "cover": "/video-studio/subjects/subject-05.webp"
  },
  {
    "id": "subject-6",
    "name": "雨夜霓虹",
    "type": "场景",
    "desc": "赛博朋克雨夜湿地反光霓虹都市街道场景",
    "cover": "/video-studio/subjects/subject-06.webp"
  },
  {
    "id": "subject-7",
    "name": "东方水墨",
    "type": "风格",
    "desc": "宣纸留白水墨意境，流畅墨迹晕染运镜",
    "cover": "/video-studio/subjects/subject-07.webp"
  },
  {
    "id": "subject-8",
    "name": "厚涂油画",
    "type": "风格",
    "desc": "浓烈笔触厚涂油画光影，复古质感动画",
    "cover": "/video-studio/subjects/subject-08.webp"
  },
  {
    "id": "subject-9",
    "name": "北欧静室",
    "type": "场景",
    "desc": "北欧自然纱帘微风室内静物光影空间，原木与粗陶质感",
    "cover": "/video-studio/subjects/subject-09.webp"
  },
  {
    "id": "subject-10",
    "name": "日漫少女",
    "type": "角色",
    "desc": "天台盛夏积雨云日系动画少女，制服发丝随风飘动",
    "cover": "/video-studio/subjects/subject-10.webp"
  },
  {
    "id": "subject-11",
    "name": "港风霓虹",
    "type": "场景",
    "desc": "雨夜窗玻璃外霓虹街头剪影，迷离胶片色彩氛围",
    "cover": "/video-studio/subjects/subject-11.webp"
  },
  {
    "id": "subject-12",
    "name": "科幻头盔",
    "type": "细节",
    "desc": "高精度硬表面太空金属护目镜道具，真实冷光棚拍反光",
    "cover": "/video-studio/subjects/subject-12.webp"
  }
];
