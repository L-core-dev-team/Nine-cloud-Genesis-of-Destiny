# 九霄 · 万象生 | Nine-cloud: Genesis of Destiny

> 天地无定数，一念生万象。

九霄第三研发线（`JX-FATE-01`）：命运涌现系统（Emergent Destiny System, EDS）。将随机发现、收藏、因果共鸣、人物人生、修炼构筑、世界事件和玩家创造连接为同一个可演化的游戏循环。抽取的不是既定结果，而是可以进入真实世界的可能性。

**设计基线：V1.0 / 2026-12-01。状态：DESIGN_BASELINE_PUBLISHED / HANDOFF_READY / IMPLEMENTATION_NOT_STARTED。** 已确认建立独立公开研发仓库及采用融合方案作为设计起点；尚无运行产品、实际玩家验证、正式 Canon 扩展或商业化准入。此处不冒充 Claude 的原创方案，不代表现有九霄其他线路已经集成。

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

**[研发负责人接任与启动指令](docs/execution/HANDOFF.md)**：宋俊豪负责独立推进 F0–F3；[原型对照协议](docs/execution/PLAYTEST-PROTOCOL.md) 为可修订的预研验收模板。日常可逆研究自主推进，跨线、生产及商业化授权另行处理。

## 唯一设计入口

[FINAL.md](docs/design/FINAL.md) 是当前整合设计；其他设计文档分解其要求，[执行台账](docs/execution/STATUS.md) 记录实际进展，[接任任务书](docs/execution/F0-KICKOFF.md) 是下一轮入口。历史创意保留，不以历史文档覆盖现行决策。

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

独立研发仓，不自动等同独立服务或部署。初期不修改主仓、UI/文学候选、映界、生产数据库；不包含私有对话、录像、未获授权的美术原件、密钥或真实玩家数据。无真实付费随机抽取、现金回兑或交易市场。技术栈与艺术路线开放；涉及支出、生产变更、正式 Canon 与许可证另行批准。

## 本地核验

`python3 scripts/verify_design.py`：检查本仓本地 Markdown 链接、目录与示例契约的基本完整性；不代表功能测试、法规审核或游戏效果验证。
