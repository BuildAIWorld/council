# Council 开发约定

## 本地共享文档

从本仓根向上一级进入 `../docs/`，先读 `../docs/README.md`。本机标准布局为 `build-ai-world/council` 与 `build-ai-world/docs` 同级。路径均相对于仓库根，不相对于当前子目录。

遇到 https://github.com/BuildAIWorld/docs 链接，只读对应的本机文档。去掉 /blob/main/、/tree/main/ 或 /raw/main/，将余下路径接到 ../docs/，目录取 README.md，锚点定位标题。不得越出文档根。例如 /blob/main/development/council/README.md 对应 ../docs/development/council/README.md。固定版本用 git -C ../docs show <版本>:<相对路径>。缺失时说明缺失项并询问，不自动访问 GitHub、拉取、切换分支或复制文档进本仓。

## 开发流程

1. 在联合工作区遵守上级 AGENTS.md。先读本仓 README、目标路径各级说明、工作树和暂存区差异。检查本仓与共享文档的 Git 状态，保护其他会话改动。
2. 从 ../docs/ 读取 requirements/functional/governance/project-console.md、requirements/technical/project-console.md、development/council/README.md 和 planning/boards/council/README.md。列明改动范围、依据和验证方式。新增或变更功能先对齐文档并取得用户确认，新增项目目录单独询问具体路径，除非用户明确豁免。
3. 公众议事厅与项目议事厅共用一个静态站。不得引入游戏后端依赖、链上实现、手工交易编码或私钥。浏览器只使用 blockchain 仓的公开接口。工程 README 仅维护实际职责、技术规范与使用方式。
4. 完成后按改动范围运行测试、构建与 git diff --check，更新共享文档中的看板、迭代、变更和 verification/council/ 验收证据。不得把预期功能写成已验收。仅按用户要求选择性提交、推送或部署，不处理其他仓的无关变更。

## 合约更新顺序

按[发布顺序](../docs/requirements/technical/README.md#合约与客户端发布顺序)执行。先更新 docs 并经用户确认，再改 blockchain 合约，测试通过后部署到目标链并在 GitHub 发布对应版本。两项完成后才改 SDK，测试通过后按下文 GitHub Actions 流程发布。npm 回读通过后，受影响的 Web、Council 和 world-node 分别锁版、适配接口或语义变化并回归。上一步未通过不得提前进入下一步。签名、部署、推送和发布须有明确授权。

受影响时先升级已发布的 SDK 和锁文件，再按公开业务协议差异调整调用、交互和测试。兼容时只升级依赖并复验查询、岗位预览、签名与回执。使用包导出的类型和能力，禁止复制类型、读取兄弟仓 dist 或按 ABI 推断权限。保留普通站与演练隔离。

每条链只维护一个版本化 SDK 包。Web 使用 /game，Council 使用 /council，world-node 使用 /node。三个业务入口与 Vara 的 `/networks` 构建入口按同一版本发布，各消费仓独立锁定、升级与验收，仅历史检出按原清单重建。

按 [Vara 地址簿](../docs/development/blockchain/deployments.md) 只选择网络，不维护合约清单或摘要。本地只运行一套 DEV。只有本地治理构建使用 `/networks` 的 `directCondition`，与 Web 共用同一世界。URL 仅供核对，治理权限以 SDK 核验的当前快照为准。

## 业务 SDK 与素材发布顺序

遵循[同仓分发规则](../docs/requirements/technical/resource-packs.md#业务-sdk-分发)。packages 只管理 protocol、game-core 等公共基础库。blockchain/<链> 与 assets 各自维护实现及对外 SDK，分别锁定内容或合约版本、SDK 版本与兼容范围。禁止向基础库或应用搬运业务实现。

素材需求或格式变更先更新 docs 并确认。制作后校验授权、规范和摘要，预览最终字节、验收并发布版本化内容，保留可回退版本。兼容的动态纯数据只切换已审核清单，禁止执行投稿代码。内置模型、纹理代码或接口变化再更新 assets SDK，禁止将私人原件和组织投稿打入 npm。

两类 SDK 均须独立构建、测试、审包并在空项目验证安装及类型。经授权由 GitHub Actions 发布到 npm，回读通过后受影响应用才能分别锁定版本、适配并回归。禁止新增兄弟源码、dist 或本地归档依赖。候选包只用于隔离验证，旧应用在迁移前保留原锁。发布、部署与推送单独授权。

Web、Council 和官网从 npm 精确锁定 @myaiworld/assets，提交对应锁文件。升级前核验正式归档摘要和独立安装，应用 CI 不检出素材仓制包。当前 world-node 与 Web 对齐 npm 版本，仅历史 game.json 检出保留旧包重建路径。

## npm 自动发布

按 [OPS-0020](../docs/development/devops/README.md#ops-0020) 执行。上游通过受保护标签（`vara-sdk-vX.Y.Z`、`assets-sdk-vX.Y.Z`）触发 GitHub Actions 的 `publish.yml`，使用 npm Trusted Publishing（OIDC）。普通推送、PR 和只读演练不会发包。本仓只消费正式包。

升级前确认对应版本的 `verify` 已通过，核对 npm 精确版本、SHA-512 和独立安装。回读未通过时保留旧锁，禁止改用本地归档或兄弟仓源码。更新 `package.json` 和 `package-lock.json`，按公开接口变化适配，运行 `npm ci --ignore-scripts` 和 `npm run check`。复验治理构建、查询与权限隔离。推送 main 会触发 Pages 部署，须先确认推送和部署授权。
