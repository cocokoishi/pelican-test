# VERTIGO · 逆空

一只鹈鹕，一辆公路自行车，一条绕回原点的空中轨道。

这是本仓库中的独立作品。实时场景使用 Three.js 和 WebGL 2。制作工程与离线成片放在同一目录，构建时把模型、着色器和声音嵌入 HTML。


## 离线试骑

直接下载并打开 [index.html](index.html)。请用支持 WebGL 2 的浏览器，建议开启硬件加速。打开即骑行，按住空格或画面加速。按 C 切镜，P 暂停，M 减弱动效，1 到 6 可跳到各段开头。轨道全长约 5.74 公里，首尾相连。

## 开发

在本目录运行 `npm ci` 安装依赖，`npm run build` 生成离线 HTML，`npm test` 检查轨道几何。Node.js 22 用于构建和测试。

- `src/ride` 定义路线、轨道标架和动作。
- `tools/sculpt` 存放角色和车辆的建模脚本。

Three.js 的授权见 [THREE-LICENSE.txt](THREE-LICENSE.txt)，meshoptimizer 的授权见 [MESH-LICENSE.md](MESH-LICENSE.md)。

## 角色工作台

`npm run sculpt -- --samples 16` 通过 Blender 4.0.2 生成网格和环境遮蔽，再用 meshoptimizer 打包。已包含导出的模型。只开发浏览器部分时无需安装 Blender。

`node tools/stage.mjs` 用 Chromium 离线检查两个角度的角色。若浏览器不在 `/usr/bin/chromium`，通过环境变量 `CHROME_BIN` 指定路径。
