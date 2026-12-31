# 场景与素材

## 原创内容

鹈鹕和自行车由本目录的 Blender 脚本建模。`assets/aviator.wing` 包含静止网格、表面编号、顶点遮蔽、绑定权重和三种精度的索引。颈部、躯干和羽翼上的细羽在浏览器里根据曲面法线生成。所有关节与飞羽均由 JavaScript 驱动。

造型观察参考了 [Jiří Bohdal 的白鹈鹕侧面](https://www.naturephoto-cz.com/fullsize/birds/great-white-pelican-78746.jpg)、[慕尼黑海拉布伦动物园的喙部近照](https://www.hellabrunn.de/fileadmin/_processed_/2/1/csm_pelikan-hellabrunn-tierpark-welt-der-voegel_7656202a94.jpg)、[SA-Venues 的眼部近照](https://www.sa-venues.com/wildlife/birds_great_white_pelican.php)、[Animal Photos 的步态照片](https://www.animal.photos/bird9/pel-rosgw.htm) 和 [康奈尔鸟类学实验室的美洲白鹈鹕照片](https://cdn.download.ams.birds.cornell.edu/api/v2/asset/553537011/1200)。这些照片仅用于观察形态，未嵌入成品。

收翼时的形态还参考了 [Singhal Sunil 的白鹈鹕侧面](https://www.oiseaux.net/photos/singhal.sunil/pelican.blanc.1.html)、[Photo Natur 的鹈鹕](https://www.photo-natur.net/laufvoegel-tauben/ruderf%C3%BC%C3%9Fer/rosapelikan/) 和 [Mi Cuaderno de Campo 的岸上步态](https://www.micuadernodecampo.com/especies/cormoranes.htm)。这些照片仅用于观察轮廓、姿势和比例。

## 天空与反射

海岸光照来自 [Poly Haven 的 CC0 资源库](https://polyhaven.com/license)。`tools/optics/field.mjs` 将 4K 高动态范围全景的上下半球压缩到对数编码 WebP。`tools/optics/irradiance.mjs` 把漫射辐照度投影到九个球谐基函数上，眼球、金属与湿润表面单独查询全景中的镜面反射。

- [Ocean View Lookout](https://polyhaven.com/a/ocean_view_lookout) 由 Jenelle van Heerden 拍摄，Greg Zaal 处理。
- [Coastal Rocks](https://polyhaven.com/a/coastal_rocks) 由 Jenelle van Heerden 制作。
- [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) 由 Greg Zaal 拍摄，Jarod Guest 参与处理。

## 声音、程序与字体

Sound 为本片生成了原创器乐配乐《The Last Thermal》、风声与一组独立音效。音效截取、增益和循环处理见 `tools/foley.py`。全部播放素材均已放入 HTML。

Three.js 和 meshoptimizer 均使用 MIT 许可。数字和英文标志使用 Barlow Condensed，中文为 Noto Sans CJK SC 的子集。相关许可文件在本目录中。

## 材质

下列素材来自 [Poly Haven 的 CC0 材质库](https://polyhaven.com/license)。表面颜色、微观遮蔽、法线与粗糙度贴图由 `tools/optics/laminate.mjs` 处理，并打包为两个纹理数组。

| 原始材质 | 作者 |
| --- | --- |
| [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Dario Barresi、Rico Cilliers |
| [Marble Cliff 05](https://polyhaven.com/a/marble_cliff_05) | Amal Kumar |
| [Aerial Rocks 04](https://polyhaven.com/a/aerial_rocks_04) | Rob Tuytel |
| [Aerial Rocks 02](https://polyhaven.com/a/aerial_rocks_02) | Rob Tuytel |
| [Rough Wood](https://polyhaven.com/a/rough_wood) | Rob Tuytel |
| [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02) | Rob Tuytel |
| [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |
| [Precast Concrete Wall](https://polyhaven.com/a/precast_concrete_wall) | Dimitrios Savva |
| [Denim Fabric 03](https://polyhaven.com/a/denim_fabric_03) | colormass、Rico Cilliers |
| [Brown Leather](https://polyhaven.com/a/brown_leather) | Rob Tuytel |
| [Coast Sand Rocks 02](https://polyhaven.com/a/coast_sand_rocks_02) | Rob Tuytel |

## 地形

`tools/geology/survey.mjs` 使用 Poly Haven 按 [CC0](https://polyhaven.com/license) 发布的四组摄影测量素材。崖面来自 [Coastal Cliff 01](https://polyhaven.com/a/coastal_cliff_01) 和 [Coastal Cliff 02](https://polyhaven.com/a/coastal_cliff_02)，潮间带使用 [Coast Rocks 03](https://polyhaven.com/a/coast_rocks_03) 和 [Coast Rocks 05](https://polyhaven.com/a/coast_rocks_05)。四组由 Rob Tuytel 摄制，Rico Cilliers 参与了第一和第三组的网格清理。每个模型保留四档三角面索引、纹理坐标、表面法线及粗糙度贴图。`src/world/scans.js` 沿实测高程的横坡方向寻找等高线，把岩面固定到山体上。

六段路线共用一幅 1793 × 1793 的海岸地形。山体取自[Mapzen Terrain Tiles / AWS Open Data](https://registry.opendata.aws/terrain-tiles/) 中的美国地形数据，含 U.S. Geological Survey 3DEP 及 SRTM 高程数据。采样区域为大提顿山、舒克桑山和冰川国家公园。原始高程依照 [Terrarium 编码](https://github.com/tilezen/joerd/blob/master/docs/formats.md) 解码，经过旋转、缩放、海岸线重塑和水蚀模拟，与手工设计的山脊合成虚构地貌。[数据提供方及署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。可用 `tools/geology/fjord.sh` 重建地形，依赖 curl、FFmpeg、C++17、OpenMP 和 libwebp。

近景体积云用 `tools/weather/vapour.cpp` 离线计算的 128³ 周期湍流场作细节。浏览器会沿视线采样天气场、向光源追踪遮挡并按深度重建云层。高画质下，地形会遮挡穿过雾层的光线。

## 海岸高架桥

`src/world/viaduct.js` 依据道路截面构造沥青面层、缘石、板梁、钢制腹板和管线。`src/world/trestle.js` 按桥面高度与下方地形选择混凝土拱肋、桁架和斜撑。拱桥形态参考了 [Kim DuPree 拍摄的大苏尔比克斯比溪桥](https://www.kimdupreephotography.com/blog/big-sur)。路线是为影片设计的虚构结构。

## 植被

`tools/botany/sprigs.mjs` 通过分枝规则生成四组透光的叶簇，编码在 `assets/sprigs.webp` 中。松树、柏树和灌木的位置由高程、坡度及风带决定。枝叶的形变和阴影在同一套世界坐标里计算。

## 海面

近海使用三档尺度的风浪频谱。WebGL 2 以 14 道逆变换同时求解高度和两个方向的水平位移，再根据变形后的法线、压缩量和水线距离计算反射与泡沫。船和浮标按各自的船体尺寸对相同的低频波浪求平均。`node tools/ocean-check.mjs` 会把着色器的输出与直接求和结果比较，检查时间、空间和波段三个维度上的采样。

## 瓶鼻海豚

`tools/sculpt/tursiops.py` 在 Blender 里逐段构造身体、吻部、颌线、眼睑、呼吸孔和各鳍。`assets/surf.wing` 含 18 个关节。外形观察参考了[美国国家水族馆](https://aqua.org/stories/2024-07-02-mistaken-identities-dolphins-vs-porpoises)、[密歇根大学动物多样性数据库](https://animaldiversity.org/accounts/Tursiops_truncatus/)、[普吉特海湾百科](https://www.eopugetsound.org/article/common-bottlenose-dolphin)和[跃出水面的侧视照片](https://www.schoepfung.eu/leben-in-wasser-und-luft/im-wasser/grosser-tuemmler/grosser-tuemmler-springend/)。这些照片仅用于观察形态。

八次跳跃分别计算起跳、重心、脊柱与鳍的姿态。海面、飞溅和空间音效共用入水与出水的位置和时间。身体下沿与鳍尖的滴水来自 15 个随骨骼运动的附着点。每次改变播放位置，浏览器都从同一组曲线回算约 0.9 秒的运动轨迹。

## 传动

`tools/sculpt/chain.py` 计算齿轮节圆和两条公切线，生成 108 块可动链节。浏览器每帧更新两端销轴的位置，用一行浮点纹理驱动链板和滚子。正常巡航时曲柄、54 齿牙盘、15 齿飞轮和驱动轮同步。下坡或制动时可以停止踩踏。前叉、把横、翼尖和前轮随车头管一起转向。

左右两侧的刹把和轮圈夹器由 `src/actor/brake.js` 驱动。每只翼端有七根弯曲的飞羽，长羽贴合刹把，短羽包住把横。右侧小翼羽还能拨铃。升空时先松开车铃和刹把，再抬腕、外展。重建骑手后运行 `node tools/grip-check.mjs`，可以在 Blender 里用三角面相交检查 75 组双翼姿势和车把间的间距。

## 眼睛与覆羽

[原始色彩图与完整生成提示](MATERIALS.md)来自内置 ImageGen。喙、眼周和羽毛依照 Blender 静止姿态采样。角膜与车铃近摄使用 `src/render/reflector.js` 从相应位置渲染一次广角环境，表面法线按视角选取反射方向。

## 展翼

`src/actor/wing.js` 负责肩、肘、腕和手部的转动。`src/actor/remiges.js` 将每一排飞羽和覆羽附着在动态翼骨上。`src/actor/mantle.js` 按肩、肘、腕和翼端的位置生成弯曲的翼面。双翼共 68 根长飞羽、上下两面各六排覆羽和 44,608 根前缘细羽，共用同一套翼面截面。羽毛的轮廓和黑白分区参考了 [Birds in Flight 的白鹈鹕飞行照片](https://birds-in-flight.net/wp-content/uploads/2017/04/BIF1767_MPU_I1Q3098_04012015_gwpelican-AD_eth_lake-chamo.jpg)。照片没有打包进 HTML。

## 海雾和灯光

`src/air/weather-grid.js` 在海峡和背风坡上布置薄雾。`src/air/volume.js` 用雾层到太阳的透射率和两档地形遮挡图计算亮度，遇到桥面或岩层时终止光线积分。车灯固定在前叉上，雾中光束和照在沥青上的亮斑使用同一个锥角。

## 海峡邮航

两架双浮筒邮机共用一套 Blender 模型，各自独立转动方向舵、升降舵、副翼和螺旋桨。涂装、九缸发动机、双座敞篷驾驶舱和驾驶员均在本目录制作。外形观察参考了 [WACO YMF-5](https://www.wacoaircraft.com/ymf-5)、[General Aviation News 的水上飞机照片](https://generalaviationnews.com/2017/10/15/amphib-waco-ymf-5f-takes-flight/) 和 [AOPA 的飞行报道](https://www.aopa.org/news-and-media/all-news/2018/february/pilot/mind-bender)。参考照片没有嵌入 HTML。

用 `tools/sculpt.sh --plane --samples 48` 重建模型。使用 `PLANE=1 node tools/stage.mjs '[{"a":0.69,"y":1.11,"phase":0.72}]'` 单独检查。航迹由行程位置索引，使用三次样条，以便快进、拖动进度和正常飞行时都能在断桥处汇合。

`src/air/glitter.js` 在加载时生成两套独立的远海斜率场。将两个独立海面的高度放在复数的实部与虚部，通过一次二维逆变换得到，按不同尺度和方向合成四组移动的波列。近岸区域保留逐帧计算的波浪和船体采样，视点拉远时再加入旋转的第二组涌浪。

## 飞行拟音与空间声

来自 Sound 的拟音经 `tools/foley.py` 处理为 20 段独立音效。播放用的 MP3 音库及片段表已纳入仓库。网页按飞机相对镜头的位置和速度分配左右声道及音高，按车速和轴距安排两轮触地的声音。

## 帆船与航标

逐浪湾布置了 7 艘单桅帆船和 12 座钟形灯浮标。`src/world/yachts.js` 沿一组船体截面建立船壳、舷边和甲板。主帆和前帆分别计算弧度、扭角与阵风下的形变，共用 `src/world/canvas.js` 中的拼缝、帆号和图案。浮标底部会推开海面泡沫，塔内有一只铜钟，顶灯带金属护网。

## 车把机位与机械速度表

车把后方的相机和轨道共用一套朝向，在两个竖直切点处也保持连续。按 **V** 可以直接切换到这个机位，再按一次返回。横竖屏分别校准了安装高度、俯角与视野。

`tools/sculpt/speedometer.py` 生成夹座、传动软轴、表壳、滚花、螺钉和弧面玻璃。`node tools/optics/dial.mjs` 绘制表盘的刻度和字轮。玻璃下的指针、轴心与刻度有各自的深度，读数来自骑行速度与行驶距离。里程表红色末位表示百米。每经过最后 1.6 米，对应字轮会带动高位进位。

## 细羽、轮辐与接触阴影

在多重采样时，细羽、翼缘与车架使用三角面内部的覆盖采样点，避免细丝比像素窄时，颜色或法线被外推到轮廓以外。

前后轮各有 28 根辐条。`src/actor/spin.js` 用四组相互交叉的旋转曲面描述每一侧的倾角和轮毂偏移。着色器按照每帧的角速度，计算快门开放期间钢丝与铜帽经过像素的时间比例。暂停、保存照片和减弱动效时直接使用 Blender 建好的辐条。

`tools/sculpt.sh --samples 256` 用 Blender 的三角形包围盒树烘焙接触阴影。每个顶点按余弦加权采样半球，最近遮挡点距离越远，遮蔽越弱。每批采样结束保存到 `.work`，原命令可接续中断的批次。若只改动了材质或权重，`tools/sculpt.sh --reuse-ao` 会逐一校验旧模型的顶点、法线与三角形后再复用结果。

也可用 Embree 4 加速相同的射线测试，执行 `tools/sculpt/embree.sh --samples 256`。在 Ubuntu 上编译需要 Embree 4 开发文件、支持 OpenMP 的 C++17 编译器和 Blender。库安装在自定义目录时可指定 `EMBREE_PREFIX` 和 `EMBREE_LIB`。这些依赖只在重建时使用，浏览器里无需另装。

## 目光、雾滴和车把反光

`src/ride/attention.js` 让鹈鹕依次留意跃起的海豚、前方弯道、峡谷和邮机。眼球会比头部更早转动。颈部的转角根据目标相对于骑手的方位与仰角计算，下喙绕根部张合。动画的时间和位置可以直接从行程恢复。

`src/air/glints.js` 沿道路布置悬浮微粒。掠过时，着色器将曝光起止时刻的位置分别投影，用场景深度处理遮挡。靠近海面和云雾时，`src/render/beads.js` 把水珠附在迎风的镜面上。水珠的大小、重力方向与风速决定其滑动轨迹和折射。保存照片和减弱动效时省去镜面水珠。

精细画质下，车把机位和仪表特写复用角膜的环境采集程序。它从把立拍摄，按表壳、车铃、镜面各自的法线和粗糙程度取样。同一帧只需一幅额外的广角图。
