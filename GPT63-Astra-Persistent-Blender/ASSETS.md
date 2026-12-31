# 场景与素材

## 原创内容

鹈鹕和自行车由本目录的 Blender 脚本建模。`assets/aviator.wing` 包含静止网格、表面编号、顶点遮蔽、绑定权重和三种精度的索引。颈部、躯干和羽翼上的细羽在浏览器里根据曲面法线生成。所有关节与布料飘带均由 JavaScript 驱动。

造型观察参考了 [Jiří Bohdal 的白鹈鹕侧面](https://www.naturephoto-cz.com/fullsize/birds/great-white-pelican-78746.jpg)、[慕尼黑海拉布伦动物园的喙部近照](https://www.hellabrunn.de/fileadmin/_processed_/2/1/csm_pelikan-hellabrunn-tierpark-welt-der-voegel_7656202a94.jpg)、[SA-Venues 的眼部近照](https://www.sa-venues.com/wildlife/birds_great_white_pelican.php)、[Animal Photos 的步态照片](https://www.animal.photos/bird9/pel-rosgw.htm) 和 [康奈尔鸟类学实验室的美洲白鹈鹕照片](https://cdn.download.ams.birds.cornell.edu/api/v2/asset/553537011/1200)。这些照片仅用于观察形态，未嵌入成品。

`tools/weather/clouds.cpp` 按体积分布计算散射，输出用于近景和云瀑的八组透明云图。`src/world` 里的建筑、仪器和鸟群以代码建模。

## 天空与反射

以下三幅高动态范围全景来自 Poly Haven，按 [CC0 许可](https://polyhaven.com/license) 使用。Greg Zaal 拍摄，Jarod Guest 参与天空处理。`tools/optics/skylight.mjs` 从 4K HDR 辐射数据中保留上半球并转为对数编码的 WebP。运行时按太阳方位和高度采样，同时用于天空与材质反射。

- [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) 用于晴天。
- [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) 用于落日。
- [Qwantani Night (Pure Sky)](https://polyhaven.com/a/qwantani_night_puresky) 用于夜空。

## 声音、程序与字体

Sound 为本片生成了原创器乐配乐《The Last Thermal》、风声与一组独立音效。音效截取、增益和循环处理见 `tools/foley.py`。全部播放素材均已放入 HTML。

Three.js 和 meshoptimizer 均使用 MIT 许可。数字和英文标志使用 Barlow Condensed，中文为 Noto Sans CJK SC 的子集。相关许可文件在本目录中。

## 材质

下列素材来自 [Poly Haven 的 CC0 材质库](https://polyhaven.com/license)。表面颜色、微观遮蔽、法线与粗糙度贴图由 `tools/optics/laminate.mjs` 处理，并打包为两个纹理数组。

| 原始材质 | 作者 |
| --- | --- |
| [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Dario Barresi、Rico Cilliers |
| [Cliff Side](https://polyhaven.com/a/cliff_side) | James Ray Cock、Jenelle van Heerden、Dario Barresi |
| [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) | Rob Tuytel |
| [Aerial Ground Rock](https://polyhaven.com/a/aerial_ground_rock) | Rob Tuytel |
| [Rough Wood](https://polyhaven.com/a/rough_wood) | Rob Tuytel |
| [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02) | Rob Tuytel |
| [Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02) | Amal Kumar |
| [Plastered Wall 02](https://polyhaven.com/a/plastered_wall_02) | Charlotte Baglioni |
| [Denim Fabric 03](https://polyhaven.com/a/denim_fabric_03) | colormass、Rico Cilliers |
| [Brown Leather](https://polyhaven.com/a/brown_leather) | Rob Tuytel |

## 地形

海蚀拱门、海蚀柱、悬空岛和碎石由 `tools/geology/stone.cpp` 计算距离场。`tools/geology/quarry.py` 在等值面上提取岩体并估计 30 个方向的环境遮蔽。`tools/geology/bundle.mjs` 将 14 种地貌的三档精度打包为 `assets/landforms.wing`。要从头生成，可在有 C++17、uv 和 Node.js 的开发环境运行 `tools/geology/bake.sh --all --force`。

破晓峡湾的山脊采用 [Mapzen Terrain Tiles / AWS Open Data](https://registry.opendata.aws/terrain-tiles/) 中的美国地形数据，含 U.S. Geological Survey 3DEP 及 SRTM 高程数据。采样区域为大提顿山、舒克桑山和冰川国家公园。原始高程依照 [Terrarium 编码](https://github.com/tilezen/joerd/blob/master/docs/formats.md) 解码，经过旋转、缩放、海岸线重塑和水蚀模拟，与手工设计的山脊合成虚构地貌。[数据提供方及署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。可用 `tools/geology/fjord.sh` 重建地形，依赖 curl、FFmpeg、C++17、OpenMP 和 libwebp。

近景体积云用 `tools/weather/vapour.cpp` 离线计算的 128³ 周期湍流场作细节。浏览器会沿视线采样天气场、向光源追踪遮挡并按深度重建云层。远处的云带及精简画质用上面的八组云图。

## 植被

`tools/botany/sprigs.mjs` 通过分枝规则生成四组叶簇，编码在 `assets/sprigs.webp` 中。柏树、伞松、橄榄树、灌木和垂藤的枝干与枝叶方位保留在三维空间里。种植点取自岩面网格。

## 海面

近海使用三档尺度的风浪频谱。WebGL 2 以 14 道逆变换同时求解高度和两个方向的水平位移，再根据变形后的法线、压缩量和水线距离计算反射与泡沫。船和浮标按各自的船体尺寸对相同的低频波浪求平均。`node tools/ocean-check.mjs` 会把着色器的输出与直接求和结果比较，检查时间、空间和波段三个维度上的采样。

## 瓶鼻海豚

`tools/sculpt/tursiops.py` 在 Blender 里逐段构造身体、吻部、颌线、眼睑、呼吸孔和各鳍。`assets/surf.wing` 含 18 个关节。外形观察参考了[美国国家水族馆](https://aqua.org/stories/2024-07-02-mistaken-identities-dolphins-vs-porpoises)、[密歇根大学动物多样性数据库](https://animaldiversity.org/accounts/Tursiops_truncatus/)、[普吉特海湾百科](https://www.eopugetsound.org/article/common-bottlenose-dolphin)和[跃出水面的侧视照片](https://www.schoepfung.eu/leben-in-wasser-und-luft/im-wasser/grosser-tuemmler/grosser-tuemmler-springend/)。这些照片仅用于观察形态。

八次跳跃分别计算起跳、重心、脊柱与鳍的姿态。海面、飞溅和空间音效共用入水与出水的位置和时间。身体下沿与鳍尖的滴水来自 15 个随骨骼运动的附着点。每次改变播放位置，浏览器都从同一组曲线回算约 0.9 秒的运动轨迹。

## 传动

`tools/sculpt/chain.py` 计算齿轮节圆和两条公切线，生成 108 块可动链节。浏览器每帧更新两端销轴的位置，用一行浮点纹理驱动链板和滚子。正常巡航时曲柄、54 齿牙盘、15 齿飞轮和驱动轮同步。下坡或制动时可以停止踩踏。前叉、把横、翼尖和前轮随车头管一起转向。

左右两侧的刹把和轮圈夹器由 `src/actor/brake.js` 驱动。每只翼端有七根弯曲的飞羽，长羽贴合刹把，短羽包住把横。右侧小翼羽还能拨铃。升空时先松开车铃和刹把，再抬腕、外展。重建骑手后运行 `node tools/grip-check.mjs`，可以在 Blender 里用三角面相交检查 75 组双翼姿势和车把间的间距。

## 飞行镜

`tools/sculpt/goggles.py` 建模皮质衬垫、带扣、缝线、搪瓷徽章、带通风孔的黄铜镜座和球面玻璃。材质根据视角计算镀膜反射、背面反光和边缘吸收。高画质近看镜片时，`src/render/reflector.js` 还会从镜桥处渲染一幅广角画面。两片玻璃按照各自的表面法线采样视野内的环境。

## 飞行围巾

`src/actor/silk.json` 保存两端裁片的长度、宽度和出结位置，供 Blender 和浏览器共用。`tools/sculpt/cravat.py` 构造斜向的领口、收紧的布结、双面飘带和卷边。`src/actor/scarf.js` 按布长传递阵风，每端有 13 段，段间按相邻切线计算位置。材质依照裁片坐标绘制翼徽、织纹和金线。浏览器对相邻关节作三次插值，使边线在弯曲处相切。

## 展翼

`src/actor/wing.js` 负责肩、肘、腕和手部的转动。`src/actor/remiges.js` 将每一排飞羽和覆羽附着在动态翼骨上。`src/actor/mantle.js` 按肩、肘、腕和翼端的位置生成弯曲的翼面。双翼共 68 根长飞羽、上下两面各六排覆羽和 44,608 根前缘细羽，共用同一套翼面截面。羽毛的轮廓和黑白分区参考了 [Birds in Flight 的白鹈鹕飞行照片](https://birds-in-flight.net/wp-content/uploads/2017/04/BIF1767_MPU_I1Q3098_04012015_gwpelican-AD_eth_lake-chamo.jpg)。照片没有打包进 HTML。

## 云海中的座头鲸

`tools/sculpt/mysticete.py` 生成躯干截面、喉褶、成对的呼吸孔、瘤节、藤壶、胸鳍和中央有缺口的尾鳍。运行 `tools/sculpt.sh --whale --samples 36` 可以重建浏览器模型。`src/actor/cetacean.js` 逐节传递尾部摆动，两侧胸鳍各有六个关节。五条迁徙路径由骑行里程驱动。

形态参考来自 [NOAA 侧面图](https://commons.wikimedia.org/wiki/File%3AMegaptera_novaeangliae_NOAA.jpg)、[国际捕鲸委员会图解](https://wwhandbook.iwc.int/en/species/humpback-whale)、[NOAA 母子同游航拍](https://sanctuaries.noaa.gov/news/sep18/humpback-whales-navigating-an-ocean-of-change.html) 和 [Koen Hoekemeijer 拍摄的颌下细节](https://www.werkaandemuur.nl/nl/werk/Dancing-cheek-to-cheek-with-a-humpback-whale/280292)。这些图像只用于观察形态。片中鲸的尺寸、花纹和空中迁徙均为艺术创作。

## 瀑布与水雾

六座高岛的水幕使用以飞行时间为参数的重力曲线，各股水流以不同速度越过岩唇。在雾中接近物体时，水滴、吹散的瀑布雾和落轨信号灯会用场景深度做遮挡。鲸的呼吸和鳍尖的水迹会沿着近期的运动路径重建。拖动进度条可以直接看这个里程的水雾形态。

## 月面与银河

月面颜色和高程来自 [NASA Scientific Visualization Studio 的 CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/)，由 Ernie Wright 使用 LRO 任务的 LROC 和 LOLA 数据制作。夜空来自 [NASA Scientific Visualization Studio 的 Deep Star Maps 2020](https://science.nasa.gov/svs/deep-star-maps-2020/)，同由 Ernie Wright 制作。使用说明见 [NASA 图像与媒体指引](https://www.nasa.gov/nasa-brand-center/images-and-media/)。

`node tools/optics/orbit.mjs` 读取月面资料和银河坐标系的 EXR 星图，制作两张 WebP 纹理和独立的亮星数据。运行时按屏幕投影大小选择高程细节，沿光线计算月面地形的阴影。作品放大了月球的视直径和地形起伏，并为镜头安排了天空朝向与月相。

## 极光和车灯

`src/air/aurora.js` 在三层起伏的空间曲面上计算极光的垂直光柱、褶皱和随高度变化的辉光。形态观察参考了 [Stéphane Vetter 在冰岛的夜空照片](https://www.livescience.com/14237-night-sky-stars-photo-contest-light-pollution.html)。`src/render/headlamp.js` 将灯的位置和方向绑定到转向轴，沿视线与椭圆光锥的交段积分出雾中光束。照在木板上的亮斑和空气中的光束共享灯具位置和开角。

## 星潮

`src/world/starwell.js` 构造下凹的螺旋流场。数万颗光点会随着表面的速度场向中心聚集。柱状岩由相互咬合的多边形岩柱构成，顶部的航灯和桥底会受到旋涡散射光影响。`src/air/meteors.js` 中的流星和碎片按空间方向发射，翻滚时仍以天空为参考。

离线镜头检查可加 `RESUME=1` 从未完成的第一帧继续。更换画面时请为这组截图指定新的 `PREFIX`，已有且尺寸相符的完整 PNG 会被保留。

## 观星桥与纸灯

观星桥由两段铜拱、桁架和悬索组成。`src/world/arcade.js` 使用重力方向放置拱顶，在桥与桥之间留出可以看见月亮的空间。星潮末段有 826 盏上升的纸灯。近处显示灯罩轮廓、竹圈、纸纹和火光，远处共用简化模型。灯群的横向摆幅和升降范围参与轨道净空检查。

## 破晓邮航

两架双浮筒邮机共用一套 Blender 模型，各自独立转动方向舵、升降舵、副翼和螺旋桨。涂装、九缸发动机、双座敞篷驾驶舱和驾驶员均在本目录制作。外形观察参考了 [WACO YMF-5](https://www.wacoaircraft.com/ymf-5)、[General Aviation News 的水上飞机照片](https://generalaviationnews.com/2017/10/15/amphib-waco-ymf-5f-takes-flight/) 和 [AOPA 的飞行报道](https://www.aopa.org/news-and-media/all-news/2018/february/pilot/mind-bender)。参考照片没有嵌入 HTML。

用 `tools/sculpt.sh --plane --samples 48` 重建模型。使用 `PLANE=1 node tools/stage.mjs '[{"a":0.69,"y":1.11,"phase":0.72}]'` 单独检查。航迹由行程位置索引，使用三次样条，以便快进、拖动进度和正常飞行时都能在断桥处汇合。

`src/air/glitter.js` 在加载时生成两套独立的远海斜率场。将两个独立海面的高度放在复数的实部与虚部，通过一次二维逆变换得到，按不同尺度和方向合成四组移动的波列。近岸区域保留逐帧计算的波浪和船体采样，视点拉远时再加入旋转的第二组涌浪。

## 云隙日出

`src/air/sunrise.js` 设定太阳在世界坐标中的方位和视直径。体积光按光路检查云和地形遮挡，镜头光晕根据日面上 48 个采样点剩下的可见面积变化。支持浮点颜色缓冲区的设备在云层合成阶段保留半精度高光。

## 空中站厅

站厅采用七跨玻璃穹顶、铸铁桁架、双层看台与镀金机械钟。钟针由场景时间驱动。旗帜跟随阵风摆动，站厅与镜头共用同一局部坐标系。钢结构和扇窗造型参考了 [OPPIC 的巴黎大皇宫修复记录](https://www.oppic.fr/article456.html)、[Domus 的建筑摄影](https://www.domusweb.it/en/architecture/2024/12/16/best-renovations-of-2024.html) 和 [Ardent 的安特卫普车站照片](https://www.ardent.be/cicero-meeting-antwerp/the-city/)。三维结构和图案由本项目生成，未嵌入参考照片。

## 飞行拟音与空间声

第二组 Sound 原创拟音包含星形发动机、钟楼、振翅、海浪、入水、车轮落地和织物声。四份原始录音经 `tools/foley.py` 处理成 20 段独立音效，播放用的 MP3 音库及片段表已纳入仓库。网页按两架飞机相对镜头的位置和速度分配左右声道及音高，按车速和轴距安排两轮触地的声音，在站厅内加入四次早期反射。原始 WAV 和生成工具的续作文件无需随网页分发。

## 帆船与航标

逐浪湾布置了 18 艘单桅帆船和 34 座钟形灯浮标。`src/world/yachts.js` 沿一组船体截面建立船壳、舷边和甲板。主帆和前帆分别计算弧度、扭角与阵风下的形变，共用 `src/world/canvas.js` 中的拼缝、帆号和图案。浮标底部会推开海面泡沫，塔内有一只铜钟，顶灯带金属护网。

## 车把机位与机械速度表

车把后方的相机和轨道共用一套朝向，在两个竖直切点处也保持连续。按 **V** 可以直接切换到这个机位，再按一次返回。横竖屏分别校准了安装高度、俯角与视野。

`tools/sculpt/speedometer.py` 生成夹座、传动软轴、表壳、滚花、螺钉和弧面玻璃。`node tools/optics/dial.mjs` 绘制表盘的刻度和字轮。玻璃下的指针、轴心与刻度有各自的深度，读数来自骑行速度与行驶距离。里程表红色末位表示百米。每经过最后 1.6 米，对应字轮会带动高位进位。

## 细羽、轮辐与接触阴影

在多重采样时，细羽、翼缘与车架使用三角面内部的覆盖采样点，避免细丝比像素窄时，颜色或法线被外推到轮廓以外。

前后轮各有 28 根辐条。`src/actor/spin.js` 用四组相互交叉的旋转曲面描述每一侧的倾角和轮毂偏移。着色器按照每帧的角速度，计算快门开放期间钢丝与铜帽经过像素的时间比例。暂停、保存照片和减弱动效时直接使用 Blender 建好的辐条。

`tools/sculpt.sh --samples 256` 用 Blender 的三角形包围盒树烘焙接触阴影。每个顶点按余弦加权采样半球，最近遮挡点距离越远，遮蔽越弱。每批采样结束保存到 `.work`，原命令可接续中断的批次。若只改动了材质或权重，`tools/sculpt.sh --reuse-ao` 会逐一校验旧模型的顶点、法线与三角形后再复用结果。

这次主角采用 Embree 4 加速相同的射线测试，使用 `tools/sculpt/embree.sh --samples 256`。在 Ubuntu 上编译需要 Embree 4 开发文件、支持 OpenMP 的 C++17 编译器和 Blender。库安装在自定义目录时可指定 `EMBREE_PREFIX` 和 `EMBREE_LIB`。这些依赖只在重建时使用，浏览器里无需另装。

## 目光、雾滴和车把反光

`src/ride/attention.js` 让鹈鹕依次留意跃起的海豚、日轮、鲸群、邮机和车站钟楼。眼球会比头部更早转动。颈部的转角根据目标相对于骑手的方位与仰角计算，下喙绕根部张合。动画的时间和位置可以直接从行程恢复。

`src/air/glints.js` 沿道路布置悬浮微粒。掠过时，着色器将曝光起止时刻的位置分别投影，用场景深度处理遮挡。靠近海面和云雾时，`src/render/beads.js` 把水珠附在迎风的镜面上。水珠的大小、重力方向与风速决定其滑动轨迹和折射。保存照片和减弱动效时省去镜面水珠。

精细画质下，车把机位和仪表特写复用飞行镜的环境采集程序。它从把立拍摄，按表壳、车铃、镜面各自的法线和粗糙程度取样。同一帧只需一幅额外的广角图。
