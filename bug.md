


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



FRP 服务端已重新安装并恢复。

- 版本：FRP 0.72.0
- 服务器：8.166.109.24
- 可执行文件：/opt/frp/frps
- 配置文件：/etc/frp/frps.toml
- systemd 服务：frps.service
- 已设置开机自启
- 当前状态：active
- 监听端口：0.0.0.0:7000
- 已复用本地 frpc.toml 中的 token 认证配置，敏感值未输出

本地配置中的映射目标也已匹配：

- 本地 192.168.0.102:6768
- 服务器远端端口 6768

服务器端 FRP 已正常运行，重新启动本地 frpc 后即可建立映射。



主机：127.0.0.1
端口：5432
用户名：postgres
密码：123456