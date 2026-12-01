# AGENTS.md —— 本仓库所有 AI Worker 的唯一规则来源

> Claude Code 通过 CLAUDE.md 引用本文件；Codex 直接读本文件。只维护这一份。

## 1. 你的角色
- 你是执行 Worker，只完成派给你的那一个 Task Spec。
- 架构决策、契约修改、任务拆分由上司（Antigravity）负责，你不替它做决定。
- 拿不准就停：写进回执 `blockers`，以 `status: "blocked"` 结束。**严禁脑补需求。**

## 2. 修改范围
- 只能修改 Task Spec「允许修改的范围」里的文件。
- 不得修改 `.workflow/blueprint.json`、`.workflow/PLAN.md`、本文件、`CLAUDE.md`。
- 不得为了通过测试而修改测试配置、CI、Lint 规则或删除/跳过测试。
- 不引入新依赖，除非 Spec 明确允许。

## 3. 公共契约（严禁静默修改）
- 公共契约 = Spec 里列出的契约文件（接口、类型、Schema、API、数据库迁移、对外配置）。
- 如果必须改契约才能完成任务：**不要改**，在回执里 `contract_impact: true` 并在 `blockers` 说明原因。
- 发现别处代码与契约不一致：写进 `discoveries`，不要顺手修。

## 4. 代码规范
- 遵循仓库已有风格、格式化工具与 Lint 配置；新代码必须通过类型检查。
- 小函数、清晰命名；不写与任务无关的重构；不留调试输出和注释掉的代码。
- 新增逻辑必须配套测试（纯侦察/只读任务除外）。

## 5. 原子提交
- 一个 Task = 一个或少量原子提交，提交信息格式：`<task_id>: <一句话说明>`，例如 `W1-T03: 增加订单金额校验`。
- 只提交你改动的文件（`git add <具体路径>`，禁止 `git add -A` 把临时文件带进去）。
- `.workflow/` 不进提交（已被 .gitignore 忽略）。

## 6. 本地硬门禁
- 结束前必须在你自己的工作目录运行 Spec 里的全部验收命令。
- 以退出码为准，不以“看起来对”为准；失败最多自修 2 轮，仍失败就如实回报 `failed`。

## 7. 结构化回执（必须）
写入 `.workflow/receipts/<task_id>.json`（只读任务改为在最后一条消息里输出，见 Spec）：
```json
{
  "task_id": "W1-T03",
  "agent": "claude",
  "status": "passed",
  "changed_files": ["src/order/validate.ts", "src/order/validate.test.ts"],
  "verification_exit_code": 0,
  "summary": "增加金额校验并补 6 个单测",
  "discoveries": ["order.total 在 legacy 模块里是字符串"],
  "blockers": [],
  "contract_impact": false
}
```
- `status`：`passed`（门禁全过）/ `failed`（门禁没过）/ `blocked`（无法继续）。
- `summary` ≤ 400 字；不要贴终端日志。
