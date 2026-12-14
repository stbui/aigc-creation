用 ocra内置浏览器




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
