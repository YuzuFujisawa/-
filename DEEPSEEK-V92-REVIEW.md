# V9.2 独立静态审查

作者：DeepSeek 接力账号（第一轮任务 2）
审查基线：`origin/integration/v9-handoff` @ `0f2e812dc02ee8b6267a09ac4f098851a1d0d43b`
审查对象：`dj054/app.js`(1520 行)、`dj054/print-qa-ui.js`、`dj054/print-wall.js`、`dj054/print-stl.js`、`dj054/print-intersection.js`、`dj054/print-qa-panel.html`、`layout.html.in`
本轮性质：**静态审查 + 局部几何实测**。未跑整头 STL 矩阵、未做切片、未做实物或佩戴验证、未改任何源码。
严重度：高＝可能导出错误或不可复现结论；中＝结论不完整或潜在缺陷；低＝表述/一致性风险。

---

## 1. 已确认问题

### F1（中）预检报告的 settings 不完整，无法据报告复现出件
- 位置：`dj054/print-qa-ui.js:17` 与 `:94`。
- 现象：`reportFor()` 写出的 `settings` 只有 `{insertBack, shellTarget, samplesPerPart}`；而 `:94` 调用 `headBuild(K,s,()=>{},$('printQA-smooth').checked,$('printQA-nose').checked,$('printQA-chin').checked,$('printQA-insert').checked)` 共传入 **4 个**开关。`smooth`、`nose`、`chin` 三个开关状态没有写进报告。
- 触发：任何一次「生成并质检 STL」后点「保存质检报告 JSON」。
- 证据：`reportFor` 的 `settings` 对象字面量只有 3 个键；`build04` 的调用点传入 4 个实参。
- 影响：报告自称 `format:'Mogusha STL Print Preflight'` 且 `notice` 说明只做几何检查，但缺少 3 个开关后**无法从报告复现出件**。V9.2 报告里「启用补厚后插入件 2.62354 / 2.64736 mm」这类结论正是靠开关状态区分的。
- 建议：把 4 个开关全部写入 `settings`（`smooth/nose/chin/insertBack`），并保留 `reportFor` 的 `version` 递增。
- 复现：打开打印面板 → 生成 → 保存报告 → 检查 JSON 的 `settings` 键集合。

### F2（中）口腔背面补厚的 `dy` 没有显式下限，理论上可把背面顶点拉向佩戴侧
- 位置：`dj054/app.js:179`（`const dy=Math.min(limit,rear-y,target-y);`），调用点 `app.js:228`。
- 现象：`dy` 由 `target-y` 决定，而 `target` 来自「前壁顶点 + 2.67 mm 球包络」。若某个背面顶点在投影上离前壁很近（例如靠近中心轴），`target-y` 可能为负，`v[i+1]+=dy` 就会把该点**向前**移动（减薄），而不是补厚。
- 触发条件：背面顶点与前壁顶点在 (X, Z) 投影上距离小于 2.67 mm 且前壁 y 加包络半径小于该点当前 y。薄口型或极端嘴型下更接近。
- 证据（实测，本次运行）：微张 / 平牙大张嘴 / 双虎牙三例，补厚前后 `minY` 与 `maxY` 完全不变（如平牙 −105.024 / −82.419 前后一致），说明本次**未**触发负位移。因此这是**潜在健壮性问题，不是已确认缺陷**。
- 建议：加 `if(dy<=0)continue;` 或 `dy=Math.max(0,Math.min(...))`，并记录被跳过的顶点数，避免将来换嘴型/口型后静默减薄。
- 复现：对 `adhesiveSet(s,false,false,false,false)` 与 `…,true)` 的 `bowl.v` 逐顶点比较 Y，统计 `v1<v0` 的点数（当前为 0）。

### F3（中）口腔插入件的薄区在界面报告中无法定位
- 位置：`dj054/print-wall.js:6-7`（`regionCounter` 对 `part!=='front'&&part!=='back'` 直接 `return null`）与 `dj054/print-qa-ui.js:41`（`loops:key==="front"?loops:undefined`）。
- 现象：`insert` 件没有分区统计，报告只给整体 `median/p05/belowTarget/minimumSample`。
- 影响：V9.2 的 P0 结论（插入件近对向最低 2.17366 mm）无法在界面报告里看到**位置分布**，只能回看 Blender 侧脚本输出；接力方难以只凭网页判定是否修好。
- 建议：给 `insert` 增加分区（前壁/背面/侧壁/倒角），或至少在 `thinSamples` 里按 Y 分层计数。
- 复现：生成任一「大张嘴」件，观察报告里 `口腔` 卡片没有「分区复核」行（`print-qa-ui.js:64` 的 `w.regions` 条件不成立）。

### F4（中）斜面实际净距小于名义间隙，且导出流程没有对该净距做断言
- 位置：`dj054/app.js:1421-1422`（`seam(-.24)` / `seam(.24)`，即在 X 向各偏移 0.24 mm）。
- 现象：名义间隙是 X 向 0.48 mm，但接合面在上部是**斜面**，实测法向最近距离只有 `0.35264 mm`（V9.2-P2.md 记录，位于上方斜接合面）。代码没有任何检查确认实际净距。
- 影响：0.48 mm 与 0.353 mm 是两个不同的量；后续切片/装配公差讨论若引用 0.48 会高估间隙。目前文档已单列该数值，但**代码层没有护栏**。
- 建议：在 `headBuild` 的三件装配检查阶段（`app.js:1468`）增加一项「接合面实际最近距离」记录，并在低于记录值时给出警告（阈值需用户确认，不自行设默认值）。
- 复现：见 V9.2-P2.md 的接合面复测；本轮未重跑。

### F5（中）单件质检 60 s 超时对真机存在现实风险
- 位置：`dj054/print-qa-ui.js:38`（`setTimeout(...60000)`）、`:32`（worker 传入 `selfCheck:true`，未传 `pairLimit`）、`dj054/print-intersection.js:4`（`limit=20000000` 默认）。
- 现象：单件 = 8000 点壁厚抽样 + 非相邻面自交筛查（最多 2000 万叶对），且前脸实测 16.4–17 万三角面。
- 影响：超时后界面显示「设备检测超时，未生成可信结果」，用户拿不到结论。当前只有 Node 模拟记录，**没有真机数据**。
- 建议：把真机耗时列为首要验收项；必要时在手机端降低 `samples`（并同步记录到报告 `settings`），或分件独立超时。
- 复现：真机打开打印面板生成一次，记录耗时；对照 Node 侧耗时。

### F6（低）`nearTarget`「数值临界」的容差实际是 1e-6 mm 量级
- 位置：`dj054/print-wall.js:49`（`eps=diag*1e-9…`）、`:110`（`comparisonTolerance=eps*8`）、`:122`。
- 现象：`nearTarget` 只统计 |distance−3| ≤ eps*8（约 3e-7 mm），而界面文案写「数值临界 N 点」（`print-qa-ui.js:62`）。
- 影响：用户会以为是「接近 3 mm 的读数」，实际是「几乎正好 3.000000 mm」的读数，几乎不会出现。
- 建议：改文案为「恰好等于目标」，或把容差改成有意义的带宽（例如 0.05 mm）并写清。
- 复现：查看任一报告的 `nearTarget`（通常为 0）。

### F7（低）版本标识三处不一致
- 位置：`dj054/print-qa-ui.js:17`（`version:9, build:'9.2'`）、`dj054/print-stl.js:138`（`version:'1.1'`）、`dj054/app.js:260`（STL 头 `'DJ05.4 | A mount | test model | mm'`）。
- 影响：同一份出件上同时存在 `9.2`、`1.1`、`DJ05.4` 三种版本口径，归档和比对时容易误读。
- 建议：STL 头写入当前版本与出件日期；工具版本与报告版本分别声明用途（工具版本不必跟随产品版本）。
- 复现：导出 STL 看前 80 字节头；对比报告 JSON 的 `version`。

### F8（低）两套「退化面」判据相差 10 倍
- 位置：`dj054/app.js:256`（`areaMin` 是叉积长度平方，判据 `>1e-16`，等价面积 >1e-8 mm²）与 `dj054/print-stl.js:4`（`SMALL_AREA=1e-9` mm²）。
- 影响：应用侧审计严 10 倍，STL 侧只把 <1e-9 记为 `nearDegenerate` 提示。同一网格在两处可能一个「通过」一个「报警」，容易被误读为矛盾结论。
- 建议：在文档中明确两者用途（应用侧是**导出硬门**，STL 侧是**信息标记**），不要互相引用数值。
- 复现：`rg -n 'areaMin>1e-16' dj054/app.js` 与 `rg -n 'SMALL_AREA' dj054/print-stl.js`。

---

## 2. 假设与未触发项（需进一步验证，本轮不下结论）

### H1 `weldEye92` 的精确 float32 匹配可能静默不生效
- 位置：`dj054/app.js:1284-1301`，关键条件 `:1295` `outline.some(([x,t])=>Math.fround(x)===Math.abs(v[k*3])&&Math.fround(t)===-v[k*3+2])`。
- 假设：只有投影点**恰好等于**轮廓点的 float32 表示时才进入修复；若布尔产生的短边端点与轮廓相差 1 个 ULP，修复不触发，`audit` 仍抛「退化面异常」。
- 已知支持：V9.2 报告记录修复后自交候选 2→0、面数 −2，说明**至少**在眼型 6 + 极端脸型这 3 组上精确匹配成立。
- 未验证：其他眼型/间距/口型组合下是否仍精确匹配；是否会出现「短边存在但修复不触发」的报错样本。
- 建议：加一条诊断——当 `audit` 因退化面失败且找到的短边不满足 `:1295` 的精确匹配时，在错误信息里注明「短边未与轮廓精确对齐」，便于区分两类失败。这属于**增强可诊断性**，不是放宽判据。

### H2 `portGap` 的 3 mm 阈值与实际净距差距大，且对脸型滑块不敏感
- 位置：`dj054/app.js:917-918`（`portFlare=0.65`，`portGap = gap2D(shape(s).pts, portOffset(sightLoop(s),0.65))`）、`:1427`（`if(portGap(s).mm<3)throw`）。
- 实测（本轮运行，6 眼型 × 3 档脸型 0/−100/+100，共 18 组）：
  - 含扩口投影净距范围 **10.2348–15.3173 mm**（眼型 2 最小 10.2348，眼型 4 最大 15.3173）；
  - 三档脸型的数值**完全相同**（例：眼型 2 三档都是 10.2348）。
- 结论：对默认六眼型而言，3 mm 门槛**从不触发**；它只在视窗参数取极端值时起护栏作用。另外该净距是**二维轮廓距离**，与 3D 壳体净空无关，且不随四个脸型滑块变化（因为 `shape()` 只在 `app.js:50` 的 `limit` 里用到 `face[0]/face[1]`，而默认状态下 `dx/dy` 夹在 0，不生效）。
- 建议：界面文案已写「投影净距」（正确）；建议补一句「与脸型滑块无关，只反映正面投影」。
- 未验证：视窗参数取极端（如中心距 50、开口高度 12）时净距是否真的会跌破 3 mm。本轮未穷举。

### H3 `see4` 被覆盖的耦合风险
- 位置：`dj054/print-qa-ui.js:77` `const originalSee4=see4;see4=function(){reset();return originalSee4()}`。
- 假设：这依赖「app.js 内部始终按名字调用 `see4`」。当前确实如此（`$('fullBuild').onclick`、视窗滑块回调都按名调用），因此正常。
- 未验证：若将来 app.js 内部提前缓存函数引用（例如 `const open=see4`），覆盖会失效且不报错。建议改为在 app.js 提供显式钩子，而不是事后重写函数。

### H4 颈口「无有效对向读数」的含义需区分
- 位置：`dj054/edge-sections92.py` 的统计口径（V9.2-P2.md 表格「颈口后半圈 / 12 截面 / 无有效对向读数」）。
- 假设：这表示该区域的截面射线**无法形成近对向配对**（几何上切面侧向），而不是「该处薄」。两者在报告里目前用同一行呈现。
- 建议：报告中把「未覆盖/无法配对」与「低于目标」分成两类计数，避免把盲区读成「安全」。

---

## 3. 本轮实际复现的正面结论（可与 V9.2 报告互相对照）

以下均为本轮实跑（Node 22.23.5，本机），非引用报告数字：

| 项目 | 本轮实测 | V9.2 报告 | 结论 |
|---|---|---|---|
| 微张插入件补厚最大位移 | `0.60000 mm`，`limited=143`，`moved=7163` | `0.60000 mm`，「143 个顶点触发位移或后界限制」 | **一致** |
| 平牙大张嘴插入件补厚最大位移 | `0.59278 mm`，`limited=0`，`moved=3507` | `0.59278 mm` | **一致** |
| 双虎牙插入件补厚最大位移 | `0.59278 mm`，`moved=3507` | `0.59278 mm` | **一致** |
| 胶面（深度 ≤5.51 mm）顶点位移数 | 三例均 `0` | 「保持前侧胶面、外轮廓」 | **一致** |
| 被移动顶点的深度分布 | `7.92–14.65 mm`（微张）、`7.92–18.19 mm`（平牙/双虎牙） | 未给出 | 新增证据：位移只发生在背面侧壁倒角及其之后 |
| `maxY` / `minY` 边界 | 三例补厚前后完全不变 | 「保持…最大 Y 边界」 | **一致** |
| B 型轮廓 + 0.65 扩口自交 | 8 组极端参数下 `selfBase=0, selfFlare=0`，面积符号一致 | 「布尔阶段保持两个独立通孔」 | **一致**（二维层面） |
| `portTool` 合成等厚壳（3.15 mm） | 4 组极端参数均生成 483 点 / 962 面，`depthMin=depthMax=3.15` | 未给出 | 新增证据：轮廓+扩口在这些参数下能构造闭合刀具 |
| 内核无减面接口 | WASM 在 `585bc7f` 与 `0f2e812` 哈希一致；`Manifold.prototype` 无 simplify 类方法 | 未提及 | 供 V10 使用（见 `DEEPSEEK-V10-RESEARCH.md`） |

---

## 4. 复现方法

```bash
# 1) 静态核对：视窗轮廓、扩口、净距、插入件补厚（无需 Manifold 内核，约 1 分钟）
node /tmp/v92-probe.mjs            # 脚本由本次审查生成，内容见本节末说明

# 2) 内核接口与字节一致性
python3 - <<'PY'
import subprocess,hashlib,re
def wasm(rev):
    s=subprocess.run(['git','show',rev+':DJ054.html'],capture_output=True,text=True).stdout
    m=re.search(r'<script id="studio-wasm"[^>]*>([\s\S]*?)</script>',s)
    return hashlib.sha256(m.group(1).encode()).hexdigest()[:16], len(m.group(1))
print(wasm('585bc7f'), wasm('HEAD'))
PY

# 3) 源码定位
rg -n 'const dy=Math.min(limit,rear-y,target-y)' dj054/app.js
rg -n 'settings:{insertBack' dj054/print-qa-ui.js
rg -n 'headBuild(K,s,()=>{}' dj054/print-qa-ui.js
rg -n 'regionCounter|SMALL_AREA|nearTarget' dj054/print-wall.js dj054/print-stl.js
rg -n 'seam(-.24)|portGap(s).mm<3|Math.fround(x)===' dj054/app.js
```

`/tmp/v92-probe.mjs` 的做法（本轮为临时脚本，未提交仓库，因为任务限制只写 4 个 md 文件）：按行号切片取 `app.js` 的 4 段纯逻辑（模型数据解码、形状与口腔几何、牙排配方、视窗轮廓），注入 `THREE` 与 `zlib` 版 `fflate`，不加载 WASM 内核，因此不触发布尔；再对 `sightLoop/portOffset/portGap/adhesiveSet/insertBack92` 做循环与统计。

---

## 5. 优先级建议

1. **F1**（报告 settings）——改动最小、直接影响可复现性，建议立刻修。
2. **F3 + F5**（插入件分区、真机耗时）——两者共同决定 V9.2 的 P0/P4 能否验收。
3. **F4**（接合面净距护栏）——影响装配公差讨论的口径。
4. **F2 + H1**（负位移下限、精确匹配可诊断性）——健壮性，风险低但应记录。
5. **F6/F7/F8/H2/H3/H4**——文案与一致性，建议与 `DEEPSEEK-DOC-REVIEW.md` 一并处理。

## 6. 剩余风险（本轮未覆盖）

- 未运行整头布尔矩阵（18 组视窗 / 15 项出件）、未跑 Blender 侧脚本、未做切片与实物验证。
- 未验证真机 Safari/WebGL/Worker 行为，也未验证 60 s 超时在真机上的实际表现。
- 未验证插入件补厚后的**佩戴净空**变化（报告称局部净空减少，本轮未测量）。
- 本文件的严重度与建议均基于静态阅读与局部实测；凡标注「假设/未触发」的条目，不应作为已确认缺陷对外引用。
