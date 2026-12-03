# R05 · 同一权威世界的公开行动与经历投影

状态：**候选实现 / 非生产能力**。本目录基于 Genesis `375e1b1e6ac4f71a3ee966f4060702bd29c69e6e` 新建；第 5 轮用户已明确授权隔离分支中的跨仓实现，替代旧 F0–F3「暂不跨线」日程限制。生产、费用、许可证、正式 Canon 与共同创作者权益的原边界保留。旧设计和 R01 有限模型均未修改。

## 实际职责

这是零第三方依赖的 ESM 模块，可由 Node 与浏览器加载。它只消费主仓通过认证后的 `/api/games/:saveId/experience` 公共快照：五元身份、revision、公开 view/SceneSpec、公开 playerSave、公共 actions、公共 story。权威规则、认证、数据库、随机数、事件、奖励与幂等事务都在主仓。模块没有网络或存储副作用。

`projectExperience(core, expectedIdentity?)` 保留原行动 ID、文本以及已有 `move`、`acquire_item`、`quest` 类型化载荷。仅从公开 playerSave 提取 actorId，不复制存档。当前只支持已实现的 root 分支；身份、修订、回执事件和历史上界矛盾会拒绝投影。相同公共输入产生相同投影；这个输入包含已授权 actions，**不能据此证明宿主从秘密世界生成 actions 的过程安全**。

`prepareActivation(projection, opportunityId, uuid)` 返回不可变的 `{route, request, identity, actorId, sourceRevision, idempotencyKey, actionId, opportunityId, text, ...}`。调用方应在发送前保存这个完整对象。类型化行动原样进入 `POST /api/turns`；其它行动沿用 `POST /api/games/:saveId/turns` 的自由文字路径。真实源码核查和主仓 PostgreSQL 实验发现：拾取、任务、部分返回行动没有对应的已签文字模板，因此不能把所有机会都改成自由文字，也没有为修接线而修改冻结规则。

发生结果不明时，重发**原 route、原 request、原 key**，或先查询既有 receipts 接口。不要用刷新后的机会重建请求或提升 expectedRevision。`matchReceipt(activation, receipt)` 在不需要当前机会列表的前提下核对原请求的公开保存/规则/分支/修订/键；`null` 返回 `unknown`，不表示没有提交。服务器仍负责请求指纹校验，客户端匹配不授予执行权，也不能独立证明回执对应的文字或 Canon。

## 经历与响应预算

经历是 accepted 公共回执的只读派生。`legal_failure` 明确显示为一次已结算尝试；旧版回执没有 outcome 时标 `unspecified-legacy`，不补写成功。完整正文与完整回执只由 story 持有；经历通过 turnId、revision 和事件引用追溯，允许后来在同一修订补入原始正文。

- 每条 `textPreview` 最多 80 个 Unicode code points，`textTruncated` 明示截断；绝不把预览作为完整正文。
- 只考虑当前页中最新 12 条经历；事件引用最多 8 条，`omittedEventCount` 明示未复制部分。
- `memoryWindow`、`opportunityWindow` 的 `pageCount/omittedCount/hasMore` **仅描述收到的这一页/这一批**；不是全历史总数。`nextBefore` 是原 story 更早页游标。
- 投影整体最多 24,000 UTF-8 字节。超预算的行动整条省略，绝不截短可执行文本；可用完整动作仍留在 core.actions。超长标题是有标记的呈现截断。
- stable ID 需要与顶层 identity 联合使用。更换账号、存档或分支时，宿主必须丢弃旧请求和图像的展示权；模块不持有会话状态。

## 实测与限制

```sh
node --test packages/runtime-r05/test/*.test.mjs
python3 scripts/probe_observation_equivalence.py
python3 scripts/verify_design.py
sha256sum packages/runtime-r05/index.mjs
```

本模块 16 项 Node 契约单测通过：身份/修订混用、未知/已知否定、原请求恢复、拒绝与澄清、迟到正文、合法失败、旧回执、未来/重复/错规则历史、900 KB 级输入预算、类型化载荷及数量边界。这些是合成公共契约输入的组件证据，不冒充 PostgreSQL 或浏览器实验。独立代理的真实认证 HTTP/PostgreSQL 红绿对照与三仓旅程由主仓本轮报告保存，不把组件测试重复计为独立验收。

本轮没有随机池、收藏权益、共鸣账本、世界分支、原创玩法或文学优越性证明。R01 的 `TV = 1/3` 与 `TV = 0` 仍只适用于其单次机会 ID 的有限枚举；没有外推为通用非干涉证明。
