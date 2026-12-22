// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Teaching } from '../../i18n/types.ts'

// Adjectives end in 的: that is how translations of adjectives look, and how fallback.ts recognises them.
export const teaching: Teaching = {
  themes: {
    film: ['假装', '秘密', '逃跑', '承诺', '突然', '信任', '反派', '真相'],
    trip: ['行李', '延误', '租', '地图', '账单', '附近', '票', '遗失的'],
    work: ['截止日期', '会议', '同意', '报告', '工资', '改进', '经验', '紧急的'],
    book: ['影子', '低声说', '古老的', '陌生人', '想知道', '寂静', '小路', '勇敢的'],
  },
  options: {
    n: ['钥匙', '海岸', '风', '镜子', '口袋', '盐', '桥', '云', '信', '楼梯', '寂静', '杯子', '邻居', '火车', '岛', '刀', '街道', '礼物', '影子', '梦', '雨', '苹果', '厨房', '天气'],
    a: ['安静的', '快的', '温暖的', '奇怪的', '深的', '甜的', '窄的', '空的', '快乐的', '锋利的', '轻的', '昂贵的'],
    v: ['跑', '寻找', '等待', '打开', '躲藏', '笑', '建造', '忘记', '游泳', '画画', '选择', '携带'],
  },
}
