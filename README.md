# 世界议事厅 · Council

My AI World 的独立静态站工程，包含公众议事厅和项目议事厅。当前仅有工程约定，无应用入口、安装步骤、构建或部署产物。

## 工程边界

- 两厅共用一个浏览器工程。页面负责公开展示、操作预览、用户确认和结果反馈。只读浏览无需登录，钱包登录不能授予岗位权限。
- 使用 [blockchain](https://github.com/BuildAIWorld/blockchain/blob/main/README.md) 提供的浏览器 SDK 直连公开 RPC。合约、ABI、钱包适配、签名载荷、原生财务工具与节点脚本由链仓独立维护。
- 禁止将私钥、助记词、DEV 签名脚本或访问令牌放入静态产物。不得依赖游戏前端、游戏后台、个人节点或私有数据库。

## 本地工作区

可单独克隆本仓，或在父工程根运行 `node scripts/checkout.mjs --with-council` 联合检出。进入 `council/` 后独立管理 Git，先用 `git status -sb` 确认分支与工作区。

[开发约定](AGENTS.md) · [共享文档](https://github.com/BuildAIWorld/docs/blob/main/development/council/README.md) · [许可](LICENSE)
