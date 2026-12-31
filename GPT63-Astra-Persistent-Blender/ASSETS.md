# 场景与素材

## 原创内容

鹈鹕和自行车由本目录的 Blender 脚本建模。`assets/aviator.wing` 包含静止网格、表面编号、顶点遮蔽、绑定权重和三种精度的索引。颈部、躯干和羽翼上的细羽在浏览器里根据曲面法线生成。所有关节与布料飘带均由 JavaScript 驱动。

造型观察参考了 [Jiří Bohdal 的白鹈鹕侧面](https://www.naturephoto-cz.com/fullsize/birds/great-white-pelican-78746.jpg)、[慕尼黑海拉布伦动物园的喙部近照](https://www.hellabrunn.de/fileadmin/_processed_/2/1/csm_pelikan-hellabrunn-tierpark-welt-der-voegel_7656202a94.jpg) 和 [康奈尔鸟类学实验室的美洲白鹈鹕照片](https://cdn.download.ams.birds.cornell.edu/api/v2/asset/553537011/1200)。这些照片仅用于观察形态，未嵌入成品。

`tools/weather/clouds.cpp` 按体积分布计算散射，输出用于近景和云瀑的八组透明云图。`src/world` 里的建筑、仪器、鸟群、海豚和飞行器以代码建模。

## 天空与反射

以下三幅高动态范围全景来自 Poly Haven，按 [CC0 许可](https://polyhaven.com/license) 使用。Greg Zaal 拍摄，Jarod Guest 参与天空处理。`tools/optics/skylight.mjs` 从 4K HDR 辐射数据中保留上半球并转为对数编码的 WebP。运行时按太阳方位和高度采样，同时用于天空与材质反射。

- [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) 用于晴天。
- [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) 用于落日。
- [Qwantani Night (Pure Sky)](https://polyhaven.com/a/qwantani_night_puresky) 用于夜空。

## 声音、程序与字体

Sound 为本片生成了原创器乐配乐《The Last Thermal》、风声与一组独立音效。音效截取、增益和循环处理见 `tools/foley.py`。全部播放素材均已放入 HTML。

Three.js 和 meshoptimizer 均使用 MIT 许可。数字和英文标志使用 Barlow Condensed，中文为 Noto Sans CJK SC 的子集。相关许可文件在本目录中。
