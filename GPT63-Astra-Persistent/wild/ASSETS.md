# 写实版素材清单

## 天空照明

全景摄影来自 [Poly Haven](https://polyhaven.com/license)，采用 CC0 授权。摄影与处理人员为 Greg Zaal、Jarod Guest。每个链接可下载原始 HDRI。

| 天空 | HDRI 原图宽度 |
| --- | --- |
| [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06_puresky) | 8192 |
| [Qwantani Sunset](https://polyhaven.com/a/qwantani_sunset_puresky) | 8192 |
| [Table Mountain 2](https://polyhaven.com/a/table_mountain_2_puresky) | 4096 |
| [Aristea Wreck](https://polyhaven.com/a/aristea_wreck_puresky) | 4096 |
| [Kloofendal 38d Partly Cloudy](https://polyhaven.com/a/kloofendal_38d_partly_cloudy_puresky) | 4096 |
| [Qwantani Dawn](https://polyhaven.com/a/qwantani_dawn_puresky) | 4096 |
| [Qwantani Night](https://polyhaven.com/a/qwantani_night_puresky) | 4096 |

`tools/bake-sky.cpp` 提取天空半球，并把辐亮度编码成对数纹理。使用 C++17 和 libjpeg 编译，例如

```sh
g++ -std=c++17 -O3 wild/tools/bake-sky.cpp -ljpeg -o /tmp/bake-sky
/tmp/bake-sky kloppenheim_06_puresky_8k.hdr wild/assets/sky/kloppenheim_06_puresky.jpg
```

这些纹理用于天空和光照。直接用图片查看器查看时，画面对比度会偏低。着色器会在渲染时解码到线性空间。


## 大白鹈鹕的体态与羽毛

`animal/` 的鹈鹕由三维曲面、飞羽和单根护羽构成。头部和身体直接建模。喙、喉囊、皮肤与羽毛纹理由 `tools/integument.cpp` 生成，编译时链接 libwebp，运行目录为 `wild/assets/plumage/`。

造型参考了 [Jiří Bohdal 拍摄的大白鹈鹕头部](https://www.naturephoto-cz.com/great-white-pelican-photo-16898.html)、[Sigean 非洲野生动物保护区的颈部照片](https://www.reserveafricainesigean.fr/en/animals/great-white-pelican/) 和 [Sunil Singhal 拍摄的全身侧面](https://www.oiseaux.net/photos/singhal.sunil/pelican.blanc.1.html)。这些参考照片未嵌入作品。

## 皮革

车座、车把和邮包皮带使用 Rob Tuytel 制作的 [Brown Leather](https://polyhaven.com/a/brown_leather) 原始 1K 漫反射、法线和粗糙度贴图，采用 CC0 授权。车漆磨损、金属氧化、棉布纹路及邮路徽记由本项目生成。

帆布的法线来自 [Rough Linen](https://polyhaven.com/a/rough_linen)，摄影为 colormass，处理为 Rico Cilliers。纹理来自 Poly Haven，采用 CC0 授权。

## 海岸的实景扫描

下列三维网格与摄影纹理均由 [Poly Haven](https://polyhaven.com/license) 以 CC0 发布。近处使用保留表面细节的网格，远处有相同轮廓和纹理坐标的简化版本。植被也保留了扫描素材中的不同植株。

| 原始素材 | 贡献者 |
| --- | --- |
| [Coastal Cliff 01](https://polyhaven.com/a/coastal_cliff_01) | Rob Tuytel, Rico Cilliers |
| [Coast Land Rocks 02](https://polyhaven.com/a/coast_land_rocks_02) | Rob Tuytel, Rico Cilliers |
| [Coast Rocks 02](https://polyhaven.com/a/coast_rocks_02) | Rob Tuytel, Rico Cilliers |
| [Rock 09](https://polyhaven.com/a/rock_09) | Jenelle van Heerden |
| [Boulder 01](https://polyhaven.com/a/boulder_01) | Rico Cilliers |
| [Namaqualand Boulder 03](https://polyhaven.com/a/namaqualand_boulder_03) | Jenelle van Heerden, Dario Barresi |
| [Namaqualand Cliff 02](https://polyhaven.com/a/namaqualand_cliff_02) | Dario Barresi, Rico Cilliers |
| [Shrub 03](https://polyhaven.com/a/shrub_03) | Rico Cilliers |
| [Flower Gazania](https://polyhaven.com/a/flower_gazania) | James Ray Cock, Jenelle van Heerden |
| [Crystalline Iceplant](https://polyhaven.com/a/crystalline_iceplant) | James Ray Cock, Jenelle van Heerden |
| [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |
| [Worn Asphalt](https://polyhaven.com/a/worn_asphalt) | Amal Kumar |
| [Coast Sand 01](https://polyhaven.com/a/coast_sand_01) | Rob Tuytel |
| [Rock 01](https://polyhaven.com/a/rock_01) | Rob Tuytel |
| [Coast Land Rocks 01](https://polyhaven.com/a/coast_land_rocks_01) | Rob Tuytel, Rico Cilliers |
| [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) | Amal Kumar |
| [Grass Ground](https://polyhaven.com/a/grass_ground) | Charlotte Baglioni |

### 重新打包

常规构建和离线游玩使用仓库中已处理好的素材。要从 Poly Haven 的原文件重新生成资产，在本项目根目录运行下列命令。示例使用 1K glTF，沥青表面使用 2K 纹理。三维素材在 `scans/<id>/<id>.gltf`，贴图放在同级的 `textures` 子目录中。单独的地表贴图放在 `textures` 目录中。

```sh
FORCE=1 node wild/tools/bake-scans.mjs scans
g++ -std=c++17 -O3 wild/tools/bake-pbr.cpp -lwebp -ljpeg -o /tmp/bake-pbr
/tmp/bake-pbr textures/asphalt_02 2k wild/assets/land/asphalt_02
/tmp/bake-pbr scans/rock_09/textures/rock_09 1k wild/assets/geology/rock_09
/tmp/bake-pbr scans/shrub_03/textures/shrub_03 1k wild/assets/botany/shrub_03 textures/shrub_03_alpha_1k.jpg
```

`-c` 纹理保留原始漫反射和局部遮蔽。带透明边缘的植物另有 Alpha 遮罩。`-m` 纹理用红、绿通道存法线方向，蓝通道存粗糙度。模型以 [meshoptimizer](https://github.com/zeux/meshoptimizer) 压缩并逐个回读校验。解码器采用 MIT 授权。

## 海浪

`tools/swell.cpp` 从方向性波谱生成小尺度的海面高度和斜率。使用 C++17 和 libwebp 编译，在 `wild/assets/land` 中运行。大尺度波浪的相位和白浪在 `coast/ocean.js` 中实时计算。

## 印刷和声音

标题、路牌和仪表使用 Noto Sans CJK SC 的粗体与常规体。两套字体均为 [SIL Open Font License 1.1](FONT-LICENSE.txt) 子集，已经放入 `assets/type`。补充字符后，安装带 WOFF2 支持的 fonttools，在项目根目录运行 `node wild/tools/letterpress.mjs`。可用 `NOTO_DIR` 指定 TTC 文件所在的目录，用 `SUBSET` 指向 pyftsubset。

八段环境声、近距离掠过的风声、座头鲸落水声、列车经过的声音和七首器乐配乐均为本项目使用 Sound 生成的原创音频。声源为 48 kHz 立体声，打包为 MP3。环境声按途经地区交叉淡入。车铃、轮胎、链轮、风噪和着地的声音在浏览器中实时合成。对手靠近时，用两辆车的相对速度估计擦肩时刻，用横向位置决定声像。棘爪、刹车和飞羽的拟音也由实时动作驱动。翼尖上下拍动时，风声的强弱与肩关节转动的速度同步。

七首配乐《破浪》《铜色海岸》《山口》《夜航》《赤砂》《云上茶山》《冰川来风》每首 96 秒。按每分钟 160 拍安排换曲，使用 Web Audio 时钟对齐。曲间有 3 秒等功率交叉淡化。进入一个新地区时，下一次换曲优先播放当地主题。冲刺、展翼和落地会改变混音。`N` 可以单独开关配乐，`M` 控制全部声音。

`assets/mount` 中的开场图直接取自本项目 WebGL 场景，只用于准备模型和着色器时的过渡。运行时的骑手、自行车、道路、海面和腾空动作都由三维程序绘制。

## 林木和建筑表面

以下模型和材质由 [Poly Haven](https://polyhaven.com/license) 以 CC0 许可发布。

| 素材 | 作者 |
| --- | --- |
| [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) | Rob Tuytel、Rico Cilliers |
| [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) | Rob Tuytel、Rico Cilliers |
| [Island Tree 01](https://polyhaven.com/a/island_tree_01) | Rob Tuytel、Rico Cilliers |
| [Tree Small 02](https://polyhaven.com/a/tree_small_02) | Rico Cilliers |
| [White Plaster Rough 01](https://polyhaven.com/a/white_plaster_rough_01) | Rob Tuytel |
| [Medieval Blocks 03](https://polyhaven.com/a/medieval_blocks_03) | Rob Tuytel |
| [Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02) | Amal Kumar |
| [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) | Dimitrios Savva、Rico Cilliers |

树冠保留原始枝叶分布。打包工具先拆分每一簇相连的叶片，再对纹理坐标拟合曲面。冷杉使用独立针叶小枝。三种细节级别随树冠在画面中的大小切换。

原始树木使用 1K glTF；落叶树的 leaves_alpha 与冷杉的 twig_alpha 单独放在素材根目录。墙面、瓦片和木板各需要 1K 的 diff、nor_gl、arm。重新制作林木和建筑纹理时可运行

```sh
node wild/tools/bake-trees.mjs scans
bash wild/tools/bake-plants.sh scans /tmp/bake-pbr
/tmp/bake-pbr textures/medieval_blocks_03 2k wild/assets/masonry/medieval_blocks_03
```

## 赤砂半岛

天然拱门、风蚀柱和高台是本项目制作的三维地貌。作者工具在带状岩层上叠加裂隙和风化，挖出通道，用表面网格法提取等值面，并在每个顶点采样半球遮挡。模型保留三档细节，浏览器根据投影大小选择。片元着色器对不同岩面分别投射岩纹和凹凸细节。仙人掌的棱、刺座、分枝、花果和龙舌兰叶片由程序生成。

四个岩体的成品在 `assets/desert`。重新生成需要支持 C++17 的编译器。默认使用 g++，可用环境变量 `CXX` 指定另一个编译器。

```sh
npm run canyon
npm run canyon -- fin horn
```

第一条命令重建四个模型。第二条命令只重建两个可穿行的拱门。常规构建直接使用成品。

## 月面

月面的颜色和高程来自 [NASA Scientific Visualization Studio · CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/)。可视化制作 Ernie Wright (USRA)，科学顾问 Noah Petro (NASA/GSFC)。颜色来自 Lunar Reconnaissance Orbiter 的 LROC WAC 数据，高程来自 LOLA。两张 JPEG 原文件为 [lroc_color_2k.jpg](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_2k.jpg) 和 [ldem_3_8bit.jpg](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/ldem_3_8bit.jpg)。

游戏按视线与球面的交点取样，根据局部坡度、月相和光照方向绘制月面。视直径和月相切换按赛道画面调整。极光和星点由程序绘制。天文景象用于游戏表现。

## 峡湾冻土

积雪与浮冰表面的颗粒来自 Rob Tuytel 的 [Snow 02](https://polyhaven.com/a/snow_02)，使用 [Poly Haven CC0 许可](https://polyhaven.com/license)。打包时将 1K 的颜色、切线空间法线和粗糙度贴图合并为两张 WebP。海上漂移的五种冰体由本项目程序建模。
