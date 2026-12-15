用 ocra内置浏览器


https://github.com/10291124jcjc-dotcom/guiji-wedding-photo
https://github.com/freestylefly/awesome-gpt-image-2/blob/main/README.zh-CN.md
https://aifantas.com/ecommerce?tool=suite
https://picwish.cn/ai-design-create
https://picwish.cn/

file:///Users/bright/WorkBuddy/2026-11-14-09-24-11/ijihua-images/

https://fsx.quantv.com/dashboard

https://www.xiaohongshu.com/explore/6a1ff3840000000038022eeb?xsec_token=AB43BejByT5HKVOUZWHeHSeTgFGiSPKJFGBKLPecjRmt8=&xsec_source=pc_search&source=web_explore_feed
# 
https://nextshot.cn/image?tab=local_transfer

https://maolong.da-ai.cc/toolbox/image-generation
https://www.designkit.cn/agent-lib
https://www.pixpix.com/zh-CN/tools/product-set
https://www.pixpix.com/zh-CN/workbench
https://thai.quantv.com/image-creation


https://mp.weixin.qq.com/s/oH1ce7uivmn3pZQyLy9LAw

todo：

- agent
- 无限画布 open-ai-canvas

- 提示词稳定性
系统升级、数据备份、数据迁移



内容替换
探店视频
爆款复刻
数字人
模特服装展示

支持：android


API 定价目录
https://www.seeany.com/developer/pricing
https://www.seeany.com/tutorials
https://www.seeany.com/vip



- 服务器：root@8.166.109.24
- 代码目录：/root/aigc-creation
- 已从 956d2c2 快进到 63b2b0e
- 已执行：docker compose up -d --build
- 数据库迁移容器正常完成并退出
- Backend、Frontend、PostgreSQL、Redis 均为 healthy
- API 健康接口可访问，数据库与本地存储检查正常

当前有两个需要注意的问题：

1. API 状态为 degraded：image、text、video 三个模型通道均为 0 个可用线路。
2. https://431103.com 的 443 端口当前无法连接；服务器仅监听了 80 端口，且 / 返回 404。Caddy 目录存在但没有可用 Compose 配置，入口代理/HTTPS 尚未恢复。



postgres
主机：127.0.0.1
端口：5432
用户名：postgres
密码：123456


注释问题：
1.代码中注释只描述功能
2.注释按照规范编写
3.不要写没必要的注释
4.不要写建议，引导类的注释
5.注释不是文档




顶部独立浮动工具栏：工具选择、画笔大小
中央画布区域绝对铺满舞台，不再被工具栏挤压
底部独立浮动操作条：撤回、恢复、清空、缩放
底部快捷键提示与局部重绘保持一致

首屏改为真正的「功能示例」：用图文说明 SKU 批量套图的用途、适用场景和操作流程，不把示例图伪装成用户模板。
统一画布背景：SKU 编辑态的舞台背景与局部重绘使用同一套背景层级，避免外层卡片、中央舞台出现两种底色。


实拍转平铺

实拍转平铺
上传模特图 / 买家秀 / 街拍图，勾选要提取的单品（上衣 / 下装 / 鞋 / 包 / 配饰，也可自由点名），AI 拆成完整成衣，以平铺 / 挂拍 / 隐形人台呈现，还能一次排成 OOTD 拼版图


上传穿搭图：
- 上传图片
- 最多 3 张

注意：请上传同一款产品的不同角度 / 细节图，请勿混传不同类型产品，以免 AI 识别混乱
请上传清晰且能够尽量展示商品全貌的图片

推荐示例


要提取的单品：
- 上衣
- 下装
- 连衣裙
- 外套
- 鞋履
- 包袋
- 帽子
- 配饰
- 袜品
- 自定义

勾一件出一张。可再传 1-2 张同一套穿搭的其它角度，帮 AI 补全背面与被挡住的地方。

展示方式
- 平铺俯拍
- 衣架悬挂
- 隐形人台

朝向依据
- 以上传图为准
- 按提示词为准

上传图是背面，成图就出背面；是正面就出正面。不要把看不见的另一面脑补出来。

呈现效果
- 棚拍平光
- 立体质感
- 立体拍摄

棚拍平光更干净、适合上架；立体质感是正俯视、有厚度和落影的静物实拍；立体拍摄更像手机随手拍。移到小眼睛上看示例。

布光
- 沿用主图
- 柔光顺光
- 逆光
- 侧逆光
- 侧光
- 自然窗光
- 黄昏暖光
- 棚拍均匀光
- 硬光高对比
- 默认沿用呈现效果自带的光，衣服颜色跟着原图走。指定布光后会覆盖棚拍平光 / 立体质感 / 立体拍摄里的默认光线：侧光看织纹，柔光看颜色。不设景深、景别。


输出形式
- 逐件单图
每件单品单独一张，适合上架与 SKU

- 搭配拼版
所有单品排成一张 OOTD 平铺图

- 两者都要
逐件单图 + 一张拼版图


遮挡补全强度
- 轻度补全
- 标准补全
- 强力补全

被头发、手臂、包带压住的部分由 AI 补出来；挡得越多，档位调得越高。


输出底色
- 纯白底
- 浅灰底
- 米色底
- 原图色调

生成模型出不了透明底 PNG。需要透明底，请把成图再过一道「AI 抠图」。

必须保留
- 面料纹理
- 印花图案
- 褶皱垂坠
- 五金辅料
- 吊牌 Logo

补充描述

生成套数
- 每件单品生成 1 张

配图文案
只使用你填写的文案，留空则保持画面留白。



# 百变服饰图

上传服饰图，选择服饰类型，勾选生成样式（平铺 / 3D /挂拍等，可多选或自定义），一键出百变服饰图

## 服饰类型

- 上装
- 下装
- 连体衣
- 上+下装

## 生成样式

- **推荐样式**：系统内置样式仅供参考，最终效果以实际结果为准
- **自定义样式**：上传图片

## 补充描述

## 布光

- 沿用主图
- 柔光顺光
- 逆光
- 侧逆光
- 侧光
- 自然窗光
- 黄昏暖光
- 棚拍均匀光
- 硬光高对比

默认沿用主图光线，衣服颜色也跟着原图走。平铺、3D、挂拍和面料特写受布光影响大：侧光看织纹，柔光看颜色。不设景深、景别。
