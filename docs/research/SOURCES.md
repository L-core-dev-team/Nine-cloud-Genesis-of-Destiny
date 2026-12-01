# 研究来源与开源候选台账

基线：2026-12-01 的两轮概念研究。下列链接供 F0 逐一复核，未完成逐行审计、依赖树、许可证和版本固定。公开仓不包含用户录像、原截图、私有对话或第三方素材。若来源不可达或与原先描述不符，标记 UNVERIFIED 并找替代，不得补造证据。

## Wordpack 观察

公开演示入口：https://wordpack-cards-gv0naimskon.qoder.zone 。网页读取未成功；依据作者提供录像的抽样观察，约 16 秒，展示密封卡包、拖动拆包、彩纸与卡片揭晓、五张词卡、学习状态和拼写校验、冷却与音效控制。此前高清帧解读还提示确定性卡面、逐词权重和语义共鸣；这些文本需 F0 复核，未确认源仓库。可借鉴的循环：发现→收藏→关联→运用→状态变化。不能从学习应用直接推断付费抽卡有效性。

## 开源研究清单（均为候选，非依赖批准）

| 仓库 | 研究对象 | F0 核验重点 |
|---|---|---|
| [BetterTyped/react-cards-opening](https://github.com/BetterTyped/react-cards-opening) | 开卡核心、揭晓与动画 | 核心/视觉模块、GSAP 条款、客户端随机、触屏 |
| [samoyedscript/card-pack-animations](https://github.com/samoyedscript/card-pack-animations) | 包装撕裂、Three.js、回退 | 许可、键盘、触屏、减弱动态 |
| [Luango/openpack](https://github.com/Luango/openpack) | 3D 卡包、展陈 | 许可、素材权利、性能 |
| [simeydotme/pokemon-cards-css](https://github.com/simeydotme/pokemon-cards-css) | 虹彩、全息材质 | GPL 条款与第三方图片；只研究原理，暂不移植 |
| [vitorwtavares/pokebooster-sim](https://github.com/vitorwtavares/pokebooster-sim) | 手势、卡片检查 | 许可、原画、触摸可达性 |
| [NielRei/gacha-simulator](https://github.com/NielRei/gacha-simulator) | 概率模拟 | 样本、随机性、许可 |
| [deivid01/GachaSystem](https://github.com/deivid01/GachaSystem) | 抽取原型 | 权威服务与前端分离 |
| [holimm/loot-spin](https://github.com/holimm/loot-spin) | 动画定位 | 可跳过、许可，不采用近失设计 |
| [Derylfabiensyah/TCG-cards](https://github.com/Derylfabiensyah/TCG-cards) | 卡包收藏 | 许可、数据及图片 |
| [Similur/Gacha-Game-Simulator](https://github.com/Similur/Gacha-Game-Simulator) | 离线模拟 | 实际算法、许可证 |
| [storylet-studio/storylets](https://github.com/storylet-studio/storylets) | 条件故事与运行时 | 类型、可见性、编译与许可 |
| [ShiJbey/Anansi](https://github.com/ShiJbey/Anansi) | 社会模拟 | 关系、状态及接口 |
| [joonspk-research/generative_agents](https://github.com/joonspk-research/generative_agents) | 记忆、反思、计划 | 运行成本、数据隔离、许可 |
| [inkle/ink](https://github.com/inkle/ink) / [inkjs](https://github.com/y-lohse/inkjs) | 互动叙事 | 条件故事、宿主集成、许可 |
| [graphology/graphology](https://github.com/graphology/graphology) | 图结构 | 超图表达、性能、许可 |
| [galaxykate/tracery](https://github.com/galaxykate/tracery) | 程序文法 | 语法、生成边界、许可 |
| [boardgameio/boardgame.io](https://github.com/boardgameio/boardgame.io) | 事件、状态、回合 | 回放与随机性、宿主兼容 |
| [braedonsaunders/parlour](https://github.com/braedonsaunders/parlour) | 卡牌引擎 | 确定性、成熟度、许可 |
| [dubzzz/fast-check](https://github.com/dubzzz/fast-check) | 属性与状态机测试 | 版本、测试策略、许可 |

每个候选需记录 URL、获取日期、commit SHA、LICENSE 原文路径、依赖许可、素材权利、维护状态、可复现实验、采用/拒绝原因。无许可证不是默认允许复制。开源组件与第三方 IP 分开。优先采用经过审核的局部能力，不整仓 fork 替代九霄世界引擎。

## 产品与学术参考

- [Fallen London](https://www.fallenlondon.com/)：条件故事单元与机会牌。
- [Wildermyth](https://wildermyth.com/)：人物事件、历史与遗产。
- [Reigns](https://www.reignsgame.com/)：低操作门槛与长期后果。
- [Hades](https://www.supergiantgames.com/games/hades/) 与 [Slay the Spire](https://www.megacrit.com/)：选择与构筑，非数值稀有度照搬。
- Park, Joon Sung, et al. “Generative Agents: Interactive Simulacra of Human Behavior.” *Proceedings of UIST 2023*, 2023. [DOI](https://doi.org/10.1145/3586183.3606763). 研究观察、记忆、反思与规划；不证明低成本长期修仙叙事一定可靠。
- 随机奖励、概率披露、消费行为研究需在 F0 建立正式 MLA 文献表；此前对话涉及 2020、2024、2026 年研究，但本包不补造未能核对的题名与 DOI。将原始论文与推断分开，关注关联与因果证据的差异。

## 主仓研究入口

[Claude VISION 最终方案](https://github.com/L-core-dev-team/Nine-cloud/tree/main/docs/design/JX-VISION-02/final)、[R1/R2 #127](https://github.com/L-core-dev-team/Nine-cloud/pull/127)、[R2-A+ #143](https://github.com/L-core-dev-team/Nine-cloud/pull/143)、[文学 V2 #129](https://github.com/L-core-dev-team/Nine-cloud/pull/129)、[文学 L4 #137](https://github.com/L-core-dev-team/Nine-cloud/pull/137)、[L4d #142](https://github.com/L-core-dev-team/Nine-cloud/pull/142)、[映界](https://github.com/L-core-dev-team/Nine-cloud-Yingjie)。F0 重新抓取真实状态；不承诺这些分支公开可读或已合入。
