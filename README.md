# 九霄 · 万象生 | Nine-cloud: Genesis of Destiny

> 天地无定数，一念生万象。

九霄第三研发线（`JX-FATE-01`）：命运涌现系统（Emergent Destiny System, EDS）。设计目标是将随机发现、收藏、因果共鸣、人物人生、修炼构筑、世界事件和玩家创造连接为同一个可演化的游戏循环。抽取的不是既定结果，而是可以进入真实世界的可能性。

**设计基线 V1.0 保留；当前工程入口为 PROJECT TRANSCENDENCE R05 的可运行提供器候选，未合并、未部署。** 完整 EDS、真人玩法验证、正式 Canon 扩展及商业化准入仍未完成。

## 当前运行入口 · R05

从 [packages/runtime-r05/README.md](packages/runtime-r05/README.md) 接续实际实现。该零依赖 ESM 模块提供 `projectExperience`、`prepareActivation` 和 `matchReceipt`，由主仓 `transcendence/r05-unified-runtime` 候选的 `apps/api/src/services/experience-providers.ts` 校验固定源码摘要后调用。

真实整合路径是：主仓认证后的 `GET /api/games/:saveId/experience` 公共快照 → 万象生机会与经历投影 → 原 `/api/turns` 类型化行动或 `/api/games/:saveId/turns` 文字行动 → 同一权威事务、CAS、事件与回执 → 下一份公共 experience 以及映界视觉方案。万象生保留原行动载荷和请求编号，不持有第二套世界或奖励账本。

本仓 16 项组件测试已本地通过；独立 PostgreSQL/HTTP 的三仓旅程与主界面核验由主仓 R05 报告分层记录。CI 只运行本模块的 Node 24 组件测试，新增 workflow 的远端执行结果以 GitHub Actions 为准。[组件 CI](.github/workflows/runtime-r05.yml) 不等同浏览器、文学效果、玩法原创性或生产验收。

旧 [STATUS](docs/execution/STATUS.md)、[F0 接任任务书](docs/execution/F0-KICKOFF.md) 中「IMPLEMENTATION_NOT_STARTED」「F0 尚未启动」描述的是 2026-12-01 建仓与设计交接阶段，不是本候选运行模块的当前状态。第 5 轮追加授权已允许隔离分支中的跨仓研发；生产、费用、许可证及两位共同创作者权益的边界继续有效。完整设计的其余模块并未因这个接入切片自动实现。

| 项目 | 说明 |
|---|---|
| 主仓 | [Nine-cloud](https://github.com/L-core-dev-team/Nine-cloud) |
| 正式产品 | [九霄](https://play.jiuxiaogame.cn/) |
| 动态视觉研发 | [Nine-cloud-Yingjie（映界）](https://github.com/L-core-dev-team/Nine-cloud-Yingjie) |
| 组织 | L-core-dev-team |
| 九霄人类作者 | 刘佑林（LYL-Z）、宋俊豪（quakhiak34568-lang） |
| 万象生创意发起与初始建仓 | 刘佑林（LYL-Z） |
| 万象生独立研发负责人 | 宋俊豪（quakhiak34568-lang），ChatGPT 为主力协作工具 |
| 文档协作 | ChatGPT；后续贡献者按实际提交记录署名 |
| 许可证 | 未裁决。公开可读不等于授予开放源码许可；不得擅自引入第三方代码或资产。 |

## 接任入口

**[研发负责人接任与启动指令](docs/execution/HANDOFF.md)** 保留原 F0–F3 的分工和交接记录；宋俊豪为万象生研发负责人。[原型对照协议](docs/execution/PLAYTEST-PROTOCOL.md) 是可修订的预研验收模板。R05 跨仓工程从上方运行入口接续，真人玩法与文学对照仍需单独取得证据。

## 唯一设计入口

[FINAL.md](docs/design/FINAL.md) 是 V1.0 整合设计；其他专题分解其要求。[原执行台账](docs/execution/STATUS.md) 和 [原接任任务书](docs/execution/F0-KICKOFF.md) 保留设计建仓阶段的事实；R05 可运行范围与限制以 [运行模块说明](packages/runtime-r05/README.md) 为入口。历史创意和证据保持原样，不把设计愿景写成已经运行的能力。

| 阅读顺序 | 内容 |
|---|---|
| 1 | [融合总方案](docs/design/FINAL.md) |
| 2 | [内容、机制与玩法](docs/design/01-GAMEPLAY.md) |
| 3 | [共鸣与数学模型](docs/design/02-MATHEMATICS.md) |
| 4 | [人物、文学、世界与创造](docs/design/03-NARRATIVE.md) |
| 5 | [艺术、交互与渲染](docs/design/04-ART-UX.md) |
| 6 | [经济、公平与商业化](docs/design/05-ECONOMY.md) |
| 7 | [架构、契约与威胁模型](docs/design/06-ARCHITECTURE.md) |
| 8 | [研究依据与开源候选](docs/research/SOURCES.md) |
| 9 | [实施路线与验收](docs/execution/ROADMAP.md) |
| 10 | [接任任务书](docs/execution/F0-KICKOFF.md) 与 [状态](docs/execution/STATUS.md) |

## 五层循环

```mermaid
flowchart LR
  A[观天：发现] --> B[藏象：收藏]
  B --> C[参缘：共鸣]
  C --> D[入世：行动]
  D --> E[造化：创造与传承]
  E --> B
  D --> A
```

九霄世界规则决定事实；万象生提供机会与合法行动；文学与视觉呈现已授权的事实。AI 不直接发放权益、不决定概率账本、不替玩家行动。

## 本仓库边界

独立研发仓，不自动等同独立服务或部署。建仓阶段的「初期不修改主仓或映界」限制已由第 5 轮跨仓候选授权更新；实际改动仍使用隔离分支。仓库不包含私有对话、录像、未获授权的美术原件、密钥或真实玩家数据。无真实付费随机抽取、现金回兑或交易市场。技术栈与艺术路线开放；涉及支出、生产变更、正式 Canon 与许可证另行批准。

## 本地核验

Node 24 组件核验，无需安装第三方依赖：

```sh
node --test packages/runtime-r05/test/*.test.mjs
```

`python3 scripts/verify_design.py` 检查本仓本地 Markdown 链接、目录与示例契约的基本完整性。`python3 scripts/probe_observation_equivalence.py` 复现 R01 单次机会 ID 的有限枚举；其 `TV = 0` 不是实际产品的通用非干涉证明。这两项检查不能代替 runtime、法规或游戏效果验证。
