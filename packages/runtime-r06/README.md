# R06 · 渡口交谈的历史见证

状态：**隔离候选实现；未合并、未部署**。基线为 `45d717be5d5be035d68f8518fd4f57bcc87aad3d`。旧 `runtime-r05` 的源码、声明、说明和测试均保持原样。

本零依赖 ESM 继续使用主仓认证后的公共 `/experience`，沿用 R05 的机会、类型化/自由文字行动、原请求重试、回执匹配与 24,000 UTF-8 字节预算。没有数据库、第二套世界状态、奖励、网络或存储副作用。版本为 `genesis-public-opportunities-r06-v1`。入口是独立源码，因为主仓校验入口摘要后从 data URL 执行，不能依赖未核验的相对导入。

## 一个窄的新增语义

当且仅当公共成功回执满足下列条件，经历标题与预览由那次交谈见证确定性生成：

- 身份精确为 `prologue-v1.3-transcendence-r06-candidate` / `prologue-canon-v1.1-candidate` / `sha256:04ace8867f5c52e70529a6c0f9a6eaaf647e8ab33dbcc095bd7c83e1f0b88395`，已实现的 `root` 分支。
- 明确的 current receipt，`accepted/success`；所有事件已经过原保存、规则、来源、唯一 ID 和相邻修订校验。
- 恰好一个相符的 `RULES` / `root` / 新规则 `talk.occurred` 事件，`npcId=npc_cenjiu`、`topicTag=obstacle_rockslide`。
- `payload.ferryWitness` 只有五个自有字段：`schemaVersion:1`、`locationId:'loc_luhuadu'`、严格字符串 `ferryState:'aground'|'clear'`、安全非负整数 `observedAtMinute`、`atRevision`。时刻须等于该回执 `clockMinute`，修订须等于该事件 `afterRevision`。

搁浅标题为「渡口交谈 · 当时仍搁浅」，预览为「第 {分钟} 分钟，岑九在芦花渡与你交谈时见到：渡船仍搁在浅处。此为那次交谈的见证。」脱浅标题为「渡口交谈 · 当时已脱浅」，相应预览只把「渡船仍搁在浅处」替换成「渡船已不再搁浅」。它没有宣称整个渡口可通行。

该预览 `textSource='deterministic'`，不是原模型正文；完整正文和回执保持原样。`source` 继续指向原保存、turnId、revision、前八个事件引用与明确的省略数，未扩展输出 schema。旧见证不会因当前状态、异地战斗、另一次交谈或同修订迟到正文改变。只有主仓已提交并公开的见证才有这种历史解读；本模块不能凭内部状态推断人物知道了什么。

没有合格见证时仍使用原普通经历和正文预览；无效见证不取得肯定见证标签。原回执结构/身份/修订违规仍由原契约直接拒绝。多个相符事件不按数组次序猜选一个事实。旧规则与旧格式回执不会被重新解释成 R06 见证。

## 实际组件核验

```sh
node --test --test-reporter=tap packages/runtime-r05/test/*.test.mjs
node --test --test-reporter=tap packages/runtime-r06/test/*.test.mjs
sha256sum packages/runtime-r06/index.mjs
```

原 R05 **16 项通过**；R06 **25 项通过**，其中 16 项是同一组旧行为的兼容回归，9 项为新增见证范围、相反历史、迟到正文、重载、禁止私有状态影响、错身份/时点/字段、严格类型、歧义回执、预算及入口独立加载测试。不存在把继承的测试重复计作独立反例的情况。旧入口的普通交谈和映界旧规则拒绝属于版本能力差异的负对照，不是把历史正确行为宣布为缺陷。

[实际命令、运行版本、输入摘要与原始日志](evidence/verification.json) 保留精确组件身份及原 R05 所有文件的逐字不变核对。这些输入是合成公共 wire fixtures；它们不能证明主仓生成见证正确、认证成立、NPC 真实同地或没有隐藏数据泄漏。真实主仓 PostgreSQL/HTTP/浏览器的候选验收由 R06 主报告单列。该目录没有新模型调用、图片、真人文学/玩法对照或生产验证；这些能力不因组件通过而成立。


## 2026-12-07 · Omega 实施后独立修订

审查起点 `13eb9edf9e0f63fdb7d03684c509975688b2185c`。以上 R06 记录保留其历史含义；本节补充 Omega 独立入口的实际修复。

`projectOmegaExperience` 原先允许 published + publication=null 的文字成为纪念预览，也未拒绝非法状态与任务组合。现按 PresentationEnvelopeV2 校验状态、任务、生成方式、策略、回执摘要和 publication ID/hash/protocol；未发布状态必须没有正文和 publication。原 `projectExperience` 与 R06 历史见证行为不变。

Omega 入口仅支持固定的 omega-ferry-dev-v1 渡口 tuple，继承主仓的已授权机会与回执。激活仍固定原请求且 requestNarrative=false；不负责规则结算、授权或供应商派发。摘要仅作身份格式与一致性检查，内容权威仍是经过认证的主仓。

新增回归 `omega-publication.test.mjs` 共 4 项，先在修复前运行并观察失败，再修改实现。完整 runtime-r06 测试现为 **29 项通过，0 跳过**，Node v24.22.3。入口 SHA-256：`429220ed9075c4fcb3bebcf2df5a3a2041adc2c70ccd23cf5674027ab39d2afd`。历史 evidence/verification.json 不改写成新结果。

主仓 `scripts/narrative-n3/omega-consumer-http-smoke.mjs` 已通过真实隔离 PostgreSQL 17.11 / 回环 HTTP 的三仓消费、重复激活、21 回合历史回读与删除世代检查；浏览器渲染另列，离线夹具不提供文学效果证据。没有新增真实模型调用、费用、main 合并或生产部署。
