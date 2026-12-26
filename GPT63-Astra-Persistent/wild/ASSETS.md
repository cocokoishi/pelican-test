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
