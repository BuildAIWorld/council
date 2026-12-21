# 世界议事厅 · Council

此目录是独立静态站的工程根。当前仅有目录说明，无可执行应用、服务端或部署产物。

## 职责边界

- 公众议事厅与项目议事厅共用一个界面工程。页面负责公开展示、操作预览、用户确认及结果反馈。
- 只通过 [blockchain](https://github.com/BuildAIWorld/blockchain/blob/main/README.md) 公开的浏览器 SDK 查询和请求签名。登录状态不能授予岗位权限。
- 本目录不存放合约、ABI、链适配、原生财务工具、节点脚本或私钥。游戏界面归 [web](../web/README.md)。
