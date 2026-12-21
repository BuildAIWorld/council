# Council 开发约定

## 本地共享文档

从本仓根向上一级进入 `../docs/`，先读 `../docs/README.md`。本机标准布局为 `build-ai-world/council` 与 `build-ai-world/docs` 同级。路径均相对于仓库根，不相对于当前子目录。

遇到 https://github.com/BuildAIWorld/docs 链接，只读对应的本机文档。去掉 /blob/main/、/tree/main/ 或 /raw/main/，将余下路径接到 ../docs/，目录取 README.md，锚点定位标题。不得越出文档根。例如 /blob/main/development/council/README.md 对应 ../docs/development/council/README.md。固定版本用 git -C ../docs show <版本>:<相对路径>。缺失时说明缺失项并询问，不自动访问 GitHub、拉取、切换分支或复制文档进本仓。

## 开发流程

1. 在联合工作区遵守上级 AGENTS.md。先读本仓 README、目标路径各级说明、工作树和暂存区差异。检查本仓与共享文档的 Git 状态，保护其他会话改动。
2. 从 ../docs/ 读取 requirements/functional/governance/project-console.md、requirements/technical/project-console.md、development/council/README.md 和 planning/boards/council/README.md。列明改动范围、依据和验证方式。新增或变更功能先对齐文档并取得用户确认，新增项目目录单独询问具体路径，除非用户明确豁免。
3. 公众议事厅与项目议事厅共用一个静态站。不得引入游戏后端依赖、链上实现、手工交易编码或私钥。浏览器只使用 blockchain 仓的公开接口。工程 README 仅维护实际职责、技术规范与使用方式。
4. 完成后按改动范围运行测试、构建与 git diff --check，更新共享文档中的看板、迭代、变更和 verification/council/ 验收证据。不得把预期功能写成已验收。仅按用户要求选择性提交、推送或部署，不处理其他仓的无关变更。
