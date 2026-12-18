# V9.1 实测报告 · 2026-12-18

本轮源码为 3b9fe9e，独立构建及交接见 [HANDOFF.md](HANDOFF.md)。所有 STL 由仓库公开数据和实际整壳导出路径生成。没有导入私人参考。环境为 Node、Python、Blender 4.3.2，UI 使用模拟 DOM/GPU，未实测手机帧率。

![默认整壳实际 STL 与下巴截线](V9.1-Section.png)

## 结果

- 6 眼型 × 50/60/80 mm 共 18 组，另跑 15 项导出回归。所有运行均无阻断，非相邻面自交候选和零件两两求交体积均为 0，均有壁厚告警。8 项启动、集成、UI、网格、质检、质检面板、下载和端到端测试通过。
- 真实默认前/后壳为 164764 / 124748 三角面。单件 8000 次面面积加权抽样，默认前脸低于 3 mm 的接受读数从 V9 的 244/7754 降至 37/7743，后壳仍为 60/7811。极限前脸 592/7744 → 84/7754，平牙张嘴 260/7715 → 45/7711。这些是抽样数，不等于缺陷数。网格变化会改变采样位置。
- 默认前脸分区低读数为眼眶 6/154，视窗 8/74，鼻下口周 0/451，其余 23/7064。后壳为通风 10/578，颈口 50/191，其余 0/7042。上述低读数均未达到近对向条件。
- 眉部 B 型切孔与投影沿用同一轮廓。眼型 1 的三种间距、左右共 191142 条正面射线无不符。孔缘外 1.65–5 mm 的 14434 个邻域读数最低 3.14923 mm。旧椭圆迁移、B 型保留、范围及重复迁移测试通过。

## 下巴补厚前后

V9 固定 Y 向偏移在下巴转折处损失法向厚度。V9.1 在内壁补偿法向分量，限制位移并在边界渐退。张嘴整壳安装槽外圈设计宽从 1.90 调到 3.25 mm，内圈和配合面参数保留。独立口腔试片仍用旧外圈。下表取 |X| < 57、Y < −57、−150 < Z < −88 mm 内的实际 STL 三角面重心，沿反法向找首交，入射方向与对面法向点积 ≥ 0.95。每格为该区最低读数和低于 3 mm 的数量。

| 样例 | V9 | V9.1 | 内壁最大位移 / Y 分量 |
|---|---|---|---|
| 默认 | 1.05700 mm，3652/18318 | 3.04642 mm，0/18367 | 2.447 / 0.852 mm |
| 四项脸型 −100 | 0.32933 mm，13294/23398 | 3.05093 mm，0/23808 | 3.056 / 0.880 mm |
| 平牙大张嘴 | 1.05700 mm，3732/21457 | 3.02486 mm，0/21312 | 2.447 / 0.852 mm |

- 正面首交默认 55477、极限 48423、平牙 51402 对的深度差均为零，命中状态相同。仰视默认和极限未变，平牙 31045 对中 5 处差值超过 0.001 mm，最大 1.929 mm。额外在 X ±31、Y −139 至 −80 mm 用 0.2 mm 步长取前脸和插入件最近交点，仰视 46974 对有 12 处差值超过 0.001 mm，最大 2.030 mm。正面同 X 范围、Z −139 至 −80 mm 的 92056 对无超过 0.001 mm 的差异。均无命中状态变化。
- 平牙与极限鼻下局部对照 V9，分别 56420、35399 读数，最低 3.01302、3.04006 mm。旧鼻部脚本输出的版本标签固定，按传入目录顺序解读。
- 关闭下巴补厚，默认、极限、平牙三组共 7 件 STL 与 V9 完全一致。开启后这三组后壳以及微张、平牙、双虎牙插入件分别与原件逐字节一致。微张嘴前脸布尔运算产生一条 0.000001754 mm 极短边。只在安装槽基部满足边长、邻域拓扑和法线条件时合并，重跑网格审计，得到 174414 面前脸和 59136 面插入件。没有放宽退化面判据。
- Blender 逐面检查按 0.5 ≤ 点积 < 0.95 单列斜向读数。默认后壳颈口 1291、通风 547 条斜向短读数，无近对向短读数。平牙下脸仍有 136 条斜向短读数。插入件有近对向薄区，见 [BUGS.md](BUGS.md)。射线不覆盖全部连续曲面，锐边和未命中区域仍须复核。

## 复测命令

在仓库根目录执行，输出放到临时目录。Blender 图中的金线为 V9，绿线为 V9.1。截面来自 X = 43.8 mm 的三角面与平面交线。

```bash
set -e
python dj054/build.py
for t in startup-check integration-check ui-check mesh-check print-qa-test print-qa-ui-test download-check print-e2e-test; do
  PREVIEW_HTML=V9.1-Preview.html node dj054/$t.mjs
done
old=$(mktemp -d)
new=$(mktemp -d)
for d in 50 60 80; do
  for i in 0 1 2 3 4 5; do QA_PARTS="$new" node dj054/viewport-check.mjs "$d" "$i"; done
done
for args in '60 0' '60 0 extreme' '60 4 flat'; do
  QA_V9=1 QA_PARTS="$old" node dj054/viewport-check.mjs $args
  QA_PARTS="$new" node dj054/viewport-check.mjs $args
  name=$(echo "$args" | tr ' ' '-')
  blender -b --python-exit-code 1 -P dj054/chin-verify.py -- "$old/$name-front.stl" "$new/$name-front.stl"
done
QA_PARTS="$new" node dj054/closed-check.mjs 1 2 3 4 5 6 open smile fangs flat original extreme raw v4 custom
blender -b --python-exit-code 1 -P dj054/viewport-verify.py -- "$new"
blender -b --python-exit-code 1 -P dj054/v9-nose-verify.py -- "$old" "$new"
blender -b --python-exit-code 1 -P dj054/rim-verify.py -- "$new"/{60-0-front,60-0-back,60-0-extreme-front,60-4-flat-front,open-front,open-insert,flat-insert,fangs-insert}.stl
blender -b --python-exit-code 1 -P dj054/v91-render.py -- "$new" "$old"
```

## 早期测试基线（V9 开工前）
- main e85afdf：V8.2 独立网页，用户手机验收六项通过（B 型外观、60 mm 默认、50–80 调节、眼型独立、斜侧观察、刷新保留）。
- V8.2 默认真实导出前脸 164764 三角面、后壳 124748；报告非相邻面交叠候选 0、前后壳求交体积 0；仍有壁厚警告。
- V8.2 50/60/80 mm 的左右开口，Blender 各 31857 正面射线判定与轮廓一致（总计 191142 条）。非孔缘邻域最低约 3.149 mm。
- V7 补丁包含鼻下补厚第二轮、按区域壁厚诊断、相关 UI 和回归测试。尚未在 V8.2 基线重跑。
- 以上为历史结果，不视为 V9 结果。下一阶段记录实际命令、面数、检测结果及不通过原因。

## V9 检查点 03：真实网格结果
- 构建 `python dj054/build.py`；V9-Preview.html SHA256 11996fc3e96abb9e117e5efea9e0502cd9663f803015c6201869fde3abf3c517。布局原始模型 D 数据 SHA256 51bc6ce2de62c741f450c7963e36803806ba1457ef140511541ee79b58f54364，与 main 完全一致。
- `node dj054/viewport-check.mjs <50|60|80> <0..5>` 全部 18 组无阻断、交叠候选 0、实体干涉体积 0，均保留壁厚警告。指定 QA_PARTS 为已存在的本地目录可产生真实 STL 和轮廓 JSON。
- 60 mm 默认前/后壳 164764/124748 三角面，分别与 V8.2 二进制 STL 完全一致；平牙大张嘴前/后/口腔 172320/124748/96252，后壳与口腔与 V8.2 完全一致。
- `node dj054/viewport-check.mjs 60 0 extreme`、`node dj054/viewport-check.mjs 60 4 flat`、`node dj054/closed-check.mjs fangs open` 全通过拓扑、交叠、装配筛查。极限脸型前/后 167570/123688，后壳与 V8.2 字节一致；双虎牙口腔 96238，普通微张口腔 59136。没有阻断；壁厚告警仍在。
- 开孔前 V7 二次补厚：平牙大张嘴 1899 点，第一轮 117 个 <3 mm，最低 2.733 mm；第二轮 0，最低 3.014 mm，内壁位移上限 0.90 mm。极端脸型 2303 点，23 降为 0；2.927 → 3.045 mm。
- `blender -b -t 4 -P dj054/viewport-verify.py -- <STL目录>`：实际 50/60/80 组左右各 31857 正面射线，累计 191142 完全一致；选定孔缘外 1.65–5 mm 邻域合计 14434 读数，最低 3.14923 mm。不是孔缘或全局最小。
- `blender -b -t 4 -P dj054/v9-nose-verify.py -- <V8.2-STL目录> <V9-STL目录>`：对比真实平牙张嘴，鼻下 635 个内向面重心网格 57785 读数低于 3 mm 的从 1385 变为 0，最低 2.88867 → 3.01302 mm。鼻口正面首交深度 95593 对射线与 V8.2 完全一致，其余未命中状态无差异。极端脸型 35399 读数选定范围两版均无 <3 mm，3.03999 → 3.04006；107958 对外表射线深度完全一致。
- `blender -b -P dj054/v9-render.py -- <STL目录>`：实际 V9 STL 正面、斜侧及眉部放大和 X=30 mm 剖面生成 V9-Viewport.png。渲染观察未发现新增外形凹陷、异常孔形；局部放大边框是裁剪，不是零件真实边界。
- Node startup-check、integration-check、print-qa-test、print-qa-ui-test、download-check、print-e2e-test、mesh-check、ui-check 均通过。ui-check 初次失败仅因旧断言未考虑 V9 独立存档变换，已使用精确预期变换后复测通过。
- 全壳仍有真实/斜向短读数，尤其口周/眼窗/颈口及接合区，见 BUGS.md；真实打印和手机/佩戴验收尚未做。仅试件候选。
