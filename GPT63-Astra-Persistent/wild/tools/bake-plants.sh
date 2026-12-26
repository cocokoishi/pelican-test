#!/bin/bash
# Run after building bake-pbr.cpp. Expected asset layout is documented in ASSETS.md.
set -eu
src="$1"
proc="$2"
dst=wild/assets
mkdir -p "$dst/forest" "$dst/masonry"
prepare() {
 local final=$1
 local input=$2
 shift 2
 if test -s "$final-c.webp" && test -s "$final-m.webp" && test "${FORCE:-0}" != 1;then return;fi
 "$proc" "$input" 1k "$final-next" "$@"
 mv "$final-next-c.webp" "$final-c.webp"
 mv "$final-next-m.webp" "$final-m.webp"
}
for id in jacaranda_tree fir_tree_01 island_tree_01 tree_small_02;do
 case "$id" in
    jacaranda_tree) name=jacaranda;leaf=leaves;trunk=_trunk;;
    fir_tree_01) name=fir;leaf=twig;trunk=_trunk_b;;
    island_tree_01) name=island;leaf=leaves;trunk='';;
    tree_small_02) name=shrub;leaf=leaves;trunk='';;
 esac
 prepare "$dst/forest/$name-wood" "$src/$id/textures/$id$trunk"
 prepare "$dst/forest/$name-crown" "$src/$id/textures/${id}_$leaf" "$src/${id}_${leaf}_alpha_1k.jpg"
done
prepare "$dst/forest/branches" "$src/island_tree_01/textures/island_tree_01_branches"
for layer in white_plaster_rough_01 clay_roof_tiles_02 weathered_brown_planks;do
 prepare "$dst/masonry/$layer" "$src/$layer"
done
du -sh "$dst/forest" "$dst/masonry"
