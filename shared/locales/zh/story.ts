// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in the lines: 月饼 shouts, 墨点 says 您 and ends every sentence, 芳姐 haggles, 小悄 whispers.
// Chinese has no lower case: the clue in "handwriting" is small, faint writing and six dots in a row (……).
// The sign of the fox said 小滩 (a small beach) instead of 小摊 (a small stall): the wrong radical.
export const story: Story = {
  letter: { title: '没有地址的信', lines: [
    ['dog', 'worry', '包底下有一封信！没地址，没名字，连邮票都没有！'],
    ['cat', 'think', '那么，寄信人很粗心。或者，很小心。'],
    ['dog', 'idle', '没有地址的邮递员，就像没有狗的尾巴！我先背着它，总能找到那扇门！'],
    ['cat', 'idle', '请您别弄皱。纸是好纸。'],
  ] },
  headphones: { title: '耳机', lines: [
    ['fox', 'think', '小悄，宝贝，你睡觉摘不摘耳机？姐给你配个盒子？'],
    ['hedgehog', 'worry', '不摘……不对，摘……我是说，我睡觉很安静……'],
    ['fox', 'idle', '里头到底放的什么呀？'],
    ['hedgehog', 'think', '是……私事。以后再告诉你，好吗……？'],
  ] },
  pencil: { title: '红铅笔', lines: [
    ['dog', 'happy', '墨点，你的铅笔真好看！哪儿来的？'],
    ['cat', 'idle', '礼物。老师送的。送我的时候只剩一小截，其余都用在我的作业本上了。'],
    ['dog', 'worry', '你？你也写错过字？！'],
    ['cat', 'think', '一次听写，错了二十三个。请勿外传。这是秘密，也是纪录。'],
  ] },
  button: { title: '非卖品', lines: [
    ['hedgehog', 'think', '芳姐……那颗纽扣多少钱？单独放在罐子里的那颗……'],
    ['fox', 'worry', '那颗？那颗不卖。'],
    ['hedgehog', 'worry', '可你说过，什么都卖的……'],
    ['fox', 'idle', '什么都卖，第一颗除外！那是我记住第一个词的时候，人家奖给我的！'],
  ] },
  handwriting: { title: '笔迹', lines: [
    ['cat', 'think', '您那封没有地址的信，我研究过了。只看了外面。拆别人的信有失体统。'],
    ['dog', 'cheer', '然后呢，然后呢？！'],
    ['cat', 'idle', '背面有一个词，“你好”。字写得又小又淡。后面跟着六个点。'],
    ['dog', 'think', '六个点……咱们这儿谁说话带六个点？！'],
    ['hedgehog', 'worry', '啊……我先走了……那边还在录音……'],
  ] },
  postcards: { title: '明信片', lines: [
    ['fox', 'think', '月饼，我摊子底下有你四十张明信片！天天见面，你还写它干吗？'],
    ['dog', 'happy', '万一哪天晚上你难过，我又不在呢！你抽一张出来，我就在啦！'],
    ['fox', 'sad', '去去去……眼睛里进灰了。市场上灰大。'],
  ] },
  thunder: { title: '打雷', lines: [
    ['hedgehog', 'worry', '外面轰隆隆的……好响……'],
    ['dog', 'cheer', '那是天上在搬家具！我能坐你旁边吗？我一个人害怕！'],
    ['hedgehog', 'idle', '你怕……？那……你要是怕的话……就坐过来吧……'],
    ['dog', 'happy', '谢谢你！你真是一只勇敢的刺猬！'],
  ] },
  mistake: { title: '错别字', lines: [
    ['cat', 'worry', '出大事了。我漏了一个错别字。在我自己的便条上。'],
    ['fox', 'happy', '嗨，宝贝，谁看得出来呀！'],
    ['cat', 'sad', '月饼。他把便条裱了起来，题字是：“墨点也有墨点”。'],
    ['fox', 'celebrate', '哈！这个框，姐出高价！'],
    ['cat', 'idle', '非卖品。我已请他把它留给我。'],
  ] },
  bell: { title: '小声的门铃', lines: [
    ['fox', 'idle', '给，小悄。门铃。响得特别轻，只有朋友才听得见。'],
    ['hedgehog', 'worry', '我该付多少……？'],
    ['fox', 'worry', '一句“早上好”。得说出声。'],
    ['hedgehog', 'happy', '早上好……啊。说出来了……'],
    ['fox', 'happy', '这不就两清了！概不找零！'],
  ] },
  second: { title: '第二封信', lines: [
    ['dog', 'cheer', '又来一封！还是没有地址！里面还沙沙响！'],
    ['cat', 'think', '信封没有封口。也就是说，可以读。'],
    ['dog', 'think', '里面就一个词：“{word}”！'],
    ['cat', 'idle', '好词。写得很用心。有人在和我们一起学。'],
  ] },
  suspects: { title: '嫌疑人', lines: [
    ['cat', 'think', '开始问话。芳姐，没有地址的信，是您写的吗？'],
    ['fox', 'worry', '我？不写地址，那不白搭一个信封吗？你当我是谁呀！'],
    ['cat', 'idle', '有说服力。月饼，您呢？'],
    ['dog', 'worry', '不是我！要是我，什么都写上！写两遍！还画张地图！'],
    ['cat', 'think', '那就只剩一位了。他正沉默得很大声。'],
  ] },
  tape: { title: '耳机里的声音', lines: [
    ['hedgehog', 'worry', '好吧……你们听听。一小会儿就好……'],
    ['dog', 'think', '这不是……我吗！我在笑！这是芳姐在骂价签！'],
    ['cat', 'worry', '还有我的呼噜声。我一直以为没人听见。'],
    ['hedgehog', 'idle', '我录的是你们……一个人太安静的时候，就放出来听……然后就没那么安静了……'],
    ['fox', 'sad', '又是这市场上的灰……'],
  ] },
  confession: { title: '坦白', lines: [
    ['hedgehog', 'worry', '那些信……是我写的。我想一次写给所有人……'],
    ['hedgehog', 'sad', '可是信封上没有这样的地址：“致我喜欢的每一个人”……'],
    ['dog', 'celebrate', '有！现在就有了！我是邮递员，我说了算！'],
    ['cat', 'idle', '从文字上看，这个地址无懈可击。'],
  ] },
  answer: { title: '回信', lines: [
    ['fox', 'cheer', '咱们给小悄回信！一人一个词，要短，要掏心窝子！'],
    ['dog', 'happy', '我写“抱抱”！可以写八遍吗？'],
    ['cat', 'think', '我写“我在”。已校对，没有错误。'],
    ['fox', 'happy', '我写“免费”！他懂的，这俩字可要了我半条命！'],
    ['hedgehog', 'celebrate', '我读完了……今天可以不戴耳机吗……？'],
  ] },
  sign: { title: '招牌', lines: [
    ['fox', 'think', '谁半夜改了我的招牌？昨天还是“芳姐小滩”，今天成了“芳姐小摊”！'],
    ['cat', 'idle', '不清楚。大概是风。'],
    ['fox', 'happy', '风还带着红铅笔？怪不得今天没人来问海在哪儿了！'],
    ['cat', 'think', '有文化的风。如今不多见了。'],
  ] },
  sick: { title: '月饼请假的一天', lines: [
    ['dog', 'sad', '阿嚏！爪子发软，鼻子发干……那信怎么办？！'],
    ['cat', 'cheer', '您躺好。今天我们送。我按笔画顺序走。'],
    ['fox', 'cheer', '市场那片归我！不收跑腿费！几乎不收！'],
    ['hedgehog', 'cheer', '我送了三封信……有一次，还自己按了门铃……'],
    ['dog', 'happy', '我是全世界最健康的病号！'],
  ] },
  goodDog: { title: '“送给好狗狗”', lines: [
    ['dog', 'think', '这儿有个包裹，写着“送给好狗狗”！会是给谁的呢？！'],
    ['cat', 'idle', '我查了好狗狗名单。上面只有一位。'],
    ['fox', 'happy', '快拆呀，宝贝！那个蝴蝶结我打了半天！'],
    ['dog', 'celebrate', '新邮包！还给你们每人留了一个口袋！我要哭了，哭完挨个舔一遍！'],
  ] },
  address: { title: '地址', lines: [
    ['dog', 'think', '还记得最早那封没有地址的信吗？我一直没拆！'],
    ['hedgehog', 'idle', '现在可以拆了……我知道是给谁的……'],
    ['cat', 'think', '我来读。“谢谢你来。有你在，词的声音都不一样了。比如‘{word}’。”'],
    ['fox', 'happy', '底下还补了地址：“给正在读这封信的你”！'],
    ['dog', 'celebrate', '送达！亲手交到！这是我这辈子最重要的一封信！'],
  ] },
  day7: { title: '七天', lines: [
    ['dog', 'celebrate', '一个星期！整整一个星期没断！我给每扇门都打了勾！'],
    ['cat', 'happy', '七天。这已经不是一时兴起。这是习惯。'],
    ['fox', 'cheer', '今天姐请客！一人一碗热茶！茶不贵，可是热乎！'],
    ['hedgehog', 'happy', '我把大家高兴的声音录下来了……放在第七轨……'],
  ] },
  day30: { title: '三十天', lines: [
    ['cat', 'celebrate', '三十天。我合上小本子，换了一本厚的。'],
    ['dog', 'celebrate', '一个月！鞋底磨穿了两双，一双都不心疼！'],
    ['hedgehog', 'celebrate', '今天我用正常的声音喊了“好耶”……你们听见了吗……？'],
    ['fox', 'celebrate', '听见了，宝贝！整个市场都听见了！'],
  ] },
  day50: { title: '五十天', lines: [
    ['fox', 'celebrate', '五十天！在我们市场，这得搬椅子、泡好茶，还得排队要签名！'],
    ['hedgehog', 'happy', '五十天……我拿它们编了一支曲子。很短，可是一蹦一蹦的……'],
    ['dog', 'celebrate', '跳舞吧！我来领！小心尾巴！'],
  ] },
  day100: { title: '一百天', lines: [
    ['dog', 'celebrate', '一百！我先数爪子，再数邮票，最后借别人的爪子接着数！'],
    ['cat', 'celebrate', '一百天。我站起来了。我几乎从不站起来。'],
    ['fox', 'celebrate', '收摊，过节！这辈子头一回，都给我记住这个日子！'],
    ['hedgehog', 'celebrate', '我摘下耳机了……这个，我想亲耳听……'],
  ] },
  day200: { title: '两百天', lines: [
    ['hedgehog', 'celebrate', '两百……就是两个一百。可是更暖和……'],
    ['cat', 'happy', '我开始写一本关于您的书。到目前为止，一字未改。'],
    ['fox', 'celebrate', '先说好，第一版归我卖！'],
    ['dog', 'celebrate', '那我来送！送到每一个地址！没有地址的也送！'],
  ] },
  day365: { title: '整整一年', lines: [
    ['dog', 'celebrate', '一年啦！春天、夏天、秋天、冬天，还有那个超大的水坑，咱们都一起见过了！'],
    ['fox', 'celebrate', '这一年，数你最靠得住！这话不打折！'],
    ['hedgehog', 'celebrate', '我放了第一盘磁带，又放了今天的……你的声音更踏实了……'],
    ['cat', 'celebrate', '三百六十五天。这里不该画句号。这里该用逗号，'],
  ] },
}
