# Mogusha-Studio · V9 账号接力
更新时间：2026-12-18（北京时间）。唯一接力分支：integration/v9-handoff。基线 main: e85afdf2e6548c4d4fb762ccba2ef8fdb695a672。
状态：检查点 01，启动记录（未完成 V9 整合，不是可打印版）。
- 先 fetch 并确认远端此分支最新 SHA，再阅读 HANDOFF、TASKS、BUGS、DESIGN-SPEC、TEST-REPORT。
- 仅一位 AI 在此分支写入；切换账号前先保存源码、测试命令、结果和待办。另一账号从远程分支继续，不从 main 重做。若远程 HEAD 改变，先检查提交，禁止 force push。
- 每完成一个小阶段或约 10–15 分钟（先到者）提交并验远程 SHA。未验证代码允许作为 WIP 独立提交，但明确标记；未经确认不得发布、合并 main 或更改 Pages。
- 不上传用户私人参考 STL、原始私人模型、凭据、大型试验 STL。提交前审查 diff 与文件清单。
- 已有 V8.2 网页在 main 的 V8-Preview.html；V8.2 源码尚待接力分支保存。V7 补厚补丁已取得，需保存可重现源码变更并整合。
- 当前下一项：恢复和验证 V8.2 源码，保留正式 DJ054.html 和 V8-Preview.html，随后应用 V7 鼻下壁厚二次修复及区域诊断，生成独立 V9-Preview.html。
- 远程提交后由 GitHub 提交记录给出实际检查点 SHA，勿把本地 SHA 当作云端确认。
本检查点附带 V82-source.patch（对基线的 V8.2 源码差异，git apply --check 已通过）以及 V7-source.patch（仅 dj054 源码差异，尚未整合）。两者均不含私人参考 STL；不得直接把 V7 整包覆盖 V8.2。接力时若源码仍是 main 基线，`git apply --check V82-source.patch && git apply V82-source.patch`，然后核对独立构建的 SHA256：812fddf181ceebab82a9a444f461ac3563cd3a7014e543899464e6c5c9d07eb7。后续检查点若已恢复源码，勿重复应用。
