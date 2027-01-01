# VERTIGO · 逆空

一只白鹈鹕骑着暗红色公路车，从海崖一路俯冲到浪尖。路上有两个断桥、一次垂直回环和一段完整的轴向翻滚。

下载 [index.html](index.html) 后用支持 WebGL 2 的浏览器打开。模型、云层、声音和字体都在文件里。请开启硬件加速。GitHub 的文件预览页无法直接运行作品。

如果浏览器无法启动 WebGL 2，页面会显示六张沿途静帧。点击左右按钮，或用方向键和数字键 1 至 6 浏览。HTML 内没有预渲染影片。

## 骑行

自动出发，按住空格或画面加速。底部进度条可以拖动，点击左下角地名可以选段。路线全长约 5.74 公里，首尾相连。含俯冲、垂直回环和翻滚，按 **M** 可固定地平线并减速。

| 操作 | 键盘 | 鼠标或触屏 |
| --- | --- | --- |
| 加速 | 空格或 ↑ | 按住画面或加速键 |
| 减速 | ↓ | 选择减弱动效 |
| 切换镜头 | C | 录像机图标 |
| 车把视角和返回 | V | 录像机图标循环到第四个机位 |
| 环视、缩放 | | 拖动、滚轮或双指 |
| 选段 | 1 至 6 | 地名或底部进度条 |
| 暂停和恢复 | P 或 Esc | 暂停键 |
| 声音 | A | 声波图标 |
| 车铃 | B | 轻点画面 |
| 减弱动效 | M | 设置里开启 |
| 局部特写 | Z | 暂停后点击「近看细节」或两边的箭头 |
| 照片 | K | 暂停时的相机图标或设置里保存 |
| 纯画面 | H | 设置里隐藏，轻点恢复 |
| 全屏 | F | 全屏图标 |
| 从头骑 | R | 设置里重来 |

声音默认关闭。首次点击声波图标即可听到配乐、风声和机械声，在设置中可以单独关闭配乐。

按 **Z** 暂停并进入特写。可依次查看鹈鹕、长喙与喉囊、眼睛、覆羽、翼尖与车铃、车灯、脚蹼、传动和机械表。特写中也能环视、缩放和拖动进度条。按 **K** 导出不带界面的 PNG，最长边可达 3840 像素。按 **P** 继续骑行。

## 制作

在本目录运行 `npm ci`、`npm run build` 生成离线 HTML。运行 `npm test` 检查轨道、鸟类骨骼、取景边界和网格。开发环境为 Node.js 22。用 `node tools/control-check.mjs` 在桌面与触控模式下做离线浏览器测试。通过环境变量 `CHROME_BIN` 指定 Chromium 的位置。

- `npm run sculpt -- --samples 16` 用 Blender 4.0.2 生成网格和环境遮蔽，然后用 meshoptimizer 打包。已包含导出的模型，前端开发无需安装 Blender。
- 发布版使用 `tools/sculpt/embree.sh --samples 256` 对每个顶点采样 256 次。需要 Embree 4 开发库和支持 OpenMP 的 C++ 编译器。
- `node tools/cinema/plates.mjs` 用 Chromium 拍摄六段骑行画面，再用 FFmpeg 转成 WebP。更新静帧后重新运行 `npm run build`。
- `node tools/stage.mjs` 在工作台背景下检查角色。从 `node tools/shots.mjs '[0,182,936]'` 可以得到沿轨道指定米数处的实景截图。
- `FIELD=1 node tools/stage.mjs` 在海岸光照下测试鹈鹕的姿态和材质。
- `tools/geology/fjord.sh` 生成海岛地形，`node tools/geology/ledges.mjs` 为扫描岩面选择适合的坡度。需要 g++、OpenMP、FFmpeg、curl 和 libwebp 开发库。
- `node tools/geology/survey.mjs` 和 `node tools/geology/survey.mjs --reef` 压缩近岸崖壁与礁石。重建会按需下载原始 CC0 数据。
- `tools/subset.sh` 用本机 Noto Sans CJK SC 粗体生成用到的中文字形，需要 uv、fonttools 和 brotli。

## 素材

高动态范围全景由 Poly Haven 提供，用于光照和反射。详见[画面与声音素材清单](ASSETS.md)。

鹈鹕和自行车由本目录的 Blender 脚本建模。眼周、喉囊和覆羽的色彩图由内置 ImageGen 制作，[完整生成提示与素材文件见此](MATERIALS.md)。岩岸、天空和部分表面来自 Poly Haven，地形使用公开高程数据。声轨《The Last Thermal》与拟音由 Sound 生成。

Three.js 和 meshoptimizer 采用 MIT 许可，见 [THREE-LICENSE.txt](THREE-LICENSE.txt) 和 [MESH-LICENSE.md](MESH-LICENSE.md)。Barlow Condensed 和 Noto Sans CJK 的子集使用 SIL Open Font License，见 [BARLOW-LICENSE.txt](BARLOW-LICENSE.txt) 和 [NOTO-LICENSE.txt](NOTO-LICENSE.txt)。

## 离线逐帧渲染

`tools/cinema/plan.mjs` 记录独立短片的取景与剪辑。每帧运行五个骑行模拟步，画面由网页中的同一套场景绘制。以下命令固定一份渲染页面和镜头数据，先试拍每个镜头的中间帧，再从中断处继续完整拍摄。

```sh
W=1280 H=720 node tools/cinema/snapshot.mjs .work/picture
node tools/cinema/render.mjs .work/picture proofs
node tools/cinema/render.mjs .work/picture
```

可以把最后一个参数换成镜头名、帧号或范围，例如 `migration 10 40-120:4`。需要在无显卡的 Linux 机器上重建时，可为渲染命令设置 `ANGLE=gles LIBGL_ALWAYS_SOFTWARE=true LP_NUM_THREADS=2`。生成工具会检查当前快照的内容，以及已完成帧的尺寸和文件尾。更改画面后使用新目录。
