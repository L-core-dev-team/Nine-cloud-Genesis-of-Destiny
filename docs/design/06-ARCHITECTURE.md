# 06 · 架构与数据契约

## 权威划分

独立仓库是协作边界，不是微服务决策。F0 核查主仓 packages/contracts、content、domain、API、web、事件存储、版本锁、权限、WorldView、SceneSpec 和当前文学适配，再决定模块位置。首期使用独立沙盒宿主；不得假设候选分支接口已经上线。优先复用主仓已验证的权威回合与事务，不重建世界引擎。

```mermaid
flowchart TD
  UI[收藏与交互] --> API[认证和请求校验]
  API --> L[收藏权益与发放账本]
  API --> A[激活协调器]
  L --> A
  A --> W[宿主权威规则与事件链]
  W --> V[可见状态投影]
  V --> N[文学表达]
  V --> S[视觉与声音]
  W --> M[纪念归档]
```

## 逻辑契约（候选，不是已存在的 API）

| 实体 | 必需字段和约束 |
|---|---|
| FateDefinition | id、version、kind、title、rarity、canonRefs、eligibilityRuleId、activationRuleId、effectIds；定义不可变，升级新版本 |
| FateResonance | id/version、requiredDefinitionRefs、conditionRuleId、visibilityRuleId、eventTemplateId、repetitionPolicy；无任意代码执行 |
| FatePool | id/version、candidateRefs、integerWeights、eligibilityPolicy、publicationDigest；有效池快照在发放前冻结 |
| FateReceipt | receiptId、ownerId、requestId、poolRef、resultRefs、grantedAt、snapshotDigest；唯一幂等键及所有者 |
| FateCollection | ownerId、instanceId、definitionRef、receiptId、status、artSeedVersion；实例与定义区分 |
| FateActivation | activationId、ownerId、saveId、instanceIds、resonanceRef、expectedRevision、idempotencyKey、status、eventId；宿主结算后回填 |
| FateMemory | ownerId、saveId、eventRefs、visibilityPolicy、artVersion、textRef；仅引用实际历史 |

示例见 [fixtures](../../examples/fate-fixture.json)。示例中的所有 ID 均为虚构沙盒命名空间，不对应生产实体。JSON 示例不构成实现或最终 schema。

## 请求及一致性

获取：认证 → 查领取资格 → 固定有效池 → 服务端采样 → 同一事务登记领取资格消耗、结果及权益 → 回包；重试以 owner + requestId 取原回执，内容不一致拒绝。回包失败不撤销已提交权益。显示概率快照须与实际采样相符。

激活：检查账号、存档、实例、期望修订、版本、可见性、权威条件 → 生成允许的行动意图 → 宿主原子提交/幂等事件 → 记录状态与事件引用。若宿主与收藏账本不能同事务，采用经过验证的 outbox/状态机与可恢复收据，不用双写假装原子。未确认状态不可再次扣除或发放；重启后查询原键并调和。不得在文学或图形接口发放权益。所有错误有稳定码，不泄漏隐藏事实。

## 威胁模型与负例

| 威胁 | 验收负例 |
|---|---|
| 伪造客户端抽取或价格 | 修改请求的结果、权重、账号、价格必须拒绝/忽略 |
| 并发重复请求 | 同键 N 次只产生一个回执；同键异参失败 |
| 跨账号/存档 | 不能读取或启用他人收藏；跨分支历史与记忆隔离 |
| 隐藏事实泄漏 | 无权卡、错误信息、概率差异、日志和模型上下文均检查 |
| LLM 注入 | 自由文本要求改概率、凭据、越权发放、修改规则均无效 |
| 数据损坏和迁移 | 老档可读、备份恢复、版本锁、回滚及审计可复现 |
| 供应商故障 | 超时/空文本不改变结算；恢复按原事件与原键 |
| 资产及社区内容 | 文件大小、格式、来源、权限、恶意内容和提示注入验证 |
| 随机套利 | 重放、刷新、并发、切档、艺术重绘不重新抽取 |

## 安全与运维

权限最小化；所有密钥和私有日志在环境外；公开证据用合成数据和脱敏输出。记录必要业务日志、成本和错误；不公开个人信息/秘密内容。独立数据库、功能开关默认关闭、迁移先在隔离副本演练，生产权限和操作另授权。删除与导出策略须区分个人内容、必要审计数据及法定保存要求；不可擅自永久保留玩家正文。
