# Mogusha-Studio · V9.1 跨账号接力

2026-12-18（北京时间） · 检查点 06 · 独立试验版。正式 main 基线 e85afdf2e6548c4d4fb762ccba2ef8fdb695a672。未部署 Pages，未授权合并 main。

轻量 UI 增量已准备：[V9.2 接力任务与 UI 验证](V9.2-HANDOFF.md)。先读此文档规划下一轮。

## 换账号后从这里继续

1. 确认另一边已停止写入。先运行 `git fetch origin integration/v9-handoff` 和 `git log -1 --oneline FETCH_HEAD`，核对远端最新提交。新环境可用 `git clone --single-branch -b integration/v9-handoff https://github.com/YuzuFujisawa/Mogusha-Studio.git`。保留已有工作区的未提交内容，禁止强推。
2. 阅读 [设计约束](DESIGN-SPEC.md)、[待办](TASKS.md)、[未解决问题](BUGS.md) 和 [实测报告](TEST-REPORT.md)。每完成一个小阶段或工作约 10–15 分钟，先到者即保存并回读远端。未验证内容标明 WIP。不要上传私有母模、参考 STL、凭据或大型试验文件。
3. 运行 `python dj054/build.py`，仅生成 [V9.1-Preview.html](V9.1-Preview.html)。SHA256 为 `7914a081bcfdf4dd6576727d71eeb703a24809ef76563f086ae2566ae80f87ec`。保留 DJ054.html、V8-Preview.html 和 V9-Preview.html。V9.1 与 V9 共用独立草稿键 `mogusha:v9-preview:1`，同源时会共用存档。切换试验版本前可先导出 JSON。正式版与 V8.2 草稿隔离。
4. 打印面板默认启用下巴和口腔台阶补厚，只影响整壳 STL。关闭该选项且保留 V9 其余默认设置可对照旧版。实际网格见 [V9.1-Section.png](V9.1-Section.png)。未确认全壳达到 3 mm，未完成手机、切片、试印及真人佩戴验收。

## 已保存进度

- 01 e043d40 交接文档和 V7/V8.2 恢复补丁，02 8c44ce2 整合源码，03 6fd0ae5 真实 V9 测试与预览。无需重放旧补丁。
- 04 c299253 下巴补厚和台阶加宽，05 3b9fe9e 微张嘴退化面修复、Blender 孔缘与剖面脚本，06 本次独立网页、实测图和结果。
- 下一项优先验证口腔插入件及嘴缘局部截面，再核对颈口、通风孔边缘和内衬净空。保持牙列、配合面、视窗与外形，勿直接扩大整个插入件。
