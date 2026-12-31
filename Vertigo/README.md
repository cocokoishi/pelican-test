# VERTIGO · 逆空

一只鹈鹕，一辆公路自行车，一条绕回原点的空中轨道。

这是本仓库中的独立作品。实时场景使用 Three.js 和 WebGL 2。制作工程与离线成片放在同一目录，构建时把模型、着色器和声音嵌入 HTML。

## 开发

在本目录运行 `npm ci` 安装依赖，`npm test` 检查轨道几何。Node.js 22 用于构建和测试。

- `src/ride` 定义路线、轨道标架和动作。
- `tools/sculpt` 存放角色和车辆的建模脚本。

Three.js 的授权见 [THREE-LICENSE.txt](THREE-LICENSE.txt)，meshoptimizer 的授权见 [MESH-LICENSE.md](MESH-LICENSE.md)。
