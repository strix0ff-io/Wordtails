// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in lines.ts: friends who answer each other.
// Chinese has no lower case: the clue in "handwriting" is a small, faint 嗨 and six dots in a row (……), and 嗨 is the word said aloud in "bell".
// The sign of the fox said 小滩 (a small beach) instead of 小摊 (a small stall): the same sound, a mistake one sees on real markets.
export const story: Story = {
  letter: { title: '没写地址的信', lines: [
    ['dog', 'worry', '墨点你看，有封信！压在包底下的，也没写是给谁的！'],
    ['cat', 'think', '在里面多久了？'],
    ['dog', 'idle', '我哪知道啊！要不拆开看看？'],
    ['cat', 'idle', '别，又不是我们的。先放你那里吧，说不定有人在找。'],
  ] },
  headphones: { title: '耳机', lines: [
    ['fox', 'think', '小悄，你这耳机摘过吗？睡觉都戴着？'],
    ['hedgehog', 'worry', '不是……嗯，有时候吧，听着听着就睡着了'],
    ['fox', 'idle', '听什么呢？给我听听！'],
    ['hedgehog', 'think', '就……没什么，以后再跟你说，行吗？'],
  ] },
  pencil: { title: '红铅笔', lines: [
    ['dog', 'happy', '哇，这铅笔好看！墨点，哪儿来的？'],
    ['cat', 'idle', '老师送的。以前她就拿它改我作业，改得一片红。'],
    ['dog', 'worry', '你的作业？！你也写错字？'],
    ['cat', 'think', '有一次听写，错了二十三个。别跟别人说啊。'],
  ] },
  button: { title: '不卖的纽扣', lines: [
    ['hedgehog', 'think', '那颗纽扣多少钱？单独放着的那颗……'],
    ['fox', 'worry', '这颗？不行，这颗不卖！'],
    ['hedgehog', 'worry', '啊，对不起……我以为什么都卖的'],
    ['fox', 'idle', '你道什么歉呀！这是我第一颗纽扣，记住第一个词那会儿人家给我的。'],
  ] },
  handwriting: { title: '笔迹', lines: [
    ['cat', 'think', '那封没写地址的信，我看了看。就看了外面，没拆。'],
    ['dog', 'cheer', '然后呢然后呢？！'],
    ['cat', 'idle', '背面写了个“嗨”。字又小又淡，后面还有六个点。'],
    ['dog', 'think', '六个点……等等，我们这里谁老这么写啊？'],
    ['hedgehog', 'worry', '啊……我先走了，水还烧着呢……'],
  ] },
  postcards: { title: '明信片', lines: [
    ['fox', 'think', '月饼，你寄给我的明信片都四十张了！天天见面，还写什么呀？'],
    ['dog', 'happy', '万一哪天晚上你不开心，我又不在呢！好歹有张明信片看看！'],
    ['fox', 'sad', '讨厌……我眼睛进东西了。'],
  ] },
  thunder: { title: '打雷', lines: [
    ['hedgehog', 'worry', '外面什么声音……好响……'],
    ['dog', 'cheer', '打雷嘛！哎，我能坐你旁边吗？我一个人害怕！'],
    ['hedgehog', 'idle', '你……？嗯，你要是怕的话……坐吧……'],
    ['dog', 'happy', '呼，谢谢！跟你一起就没那么怕了。'],
  ] },
  mistake: { title: '错别字', lines: [
    ['cat', 'worry', '完了。我自己写的便条，有个错别字没看出来。'],
    ['fox', 'happy', '哎呀，谁看得出来！'],
    ['cat', 'sad', '月饼看出来了。还拿框裱起来，写了句“墨点也会写错”。'],
    ['fox', 'celebrate', '哈哈！给我给我，我挂摊子上！'],
    ['cat', 'idle', '不给。我自己也挺喜欢的。'],
  ] },
  bell: { title: '小声的门铃', lines: [
    ['fox', 'idle', '小悄，给你找了个门铃！你听，声音特别小，吓不着你。'],
    ['hedgehog', 'worry', '呀……真的很小声，多少钱呀？'],
    ['fox', 'worry', '跟我打个招呼，大点声，就归你！平时都听不见你说话。'],
    ['hedgehog', 'happy', '嗨……呀，是不是太大声了？'],
    ['fox', 'happy', '刚刚好！'],
  ] },
  second: { title: '第二封信', lines: [
    ['dog', 'cheer', '哎，又有一封信！又没写是给谁的！这封也不能拆吧？'],
    ['cat', 'think', '这封行。口都没封。'],
    ['dog', 'think', '里面就一个词：“{word}”！没了！'],
    ['cat', 'idle', '字挺工整的。会不会也是在学单词的人？'],
  ] },
  suspects: { title: '嫌疑人', lines: [
    ['cat', 'think', '说吧，信是谁写的？芳姐，是你吗？'],
    ['fox', 'worry', '我？我有话直接过去说不就完了！还买信封，我闲的呀！'],
    ['cat', 'idle', '也是。月饼呢？'],
    ['dog', 'worry', '不是我！我写的话肯定写名字！地址也会写，我可是送信的！'],
    ['cat', 'think', '知道了。那小悄怎么一天都没说话？'],
  ] },
  tape: { title: '耳机里的声音', lines: [
    ['hedgehog', 'worry', '好吧，给你们听……不许笑啊，好不好？'],
    ['dog', 'think', '哎，这不是我在笑吗！这个是芳姐？她冲谁喊呢？'],
    ['cat', 'worry', '等等，呼噜呼噜的是我？你们都听得见？'],
    ['hedgehog', 'idle', '我有时候会录你们……晚上一个人没意思，放一放，就像大家都在'],
    ['fox', 'sad', '真是的，眼睛又进东西了……'],
  ] },
  confession: { title: '坦白', lines: [
    ['hedgehog', 'worry', '那些信……是我写的，想写给你们大家，又不知道信封上怎么写'],
    ['hedgehog', 'sad', '总不能写“给所有我喜欢的人”吧……这怎么送啊'],
    ['dog', 'celebrate', '怎么不能送！我就是送信的，你就这么写，我一个一个送！'],
    ['cat', 'idle', '这地址挺好的。我们一看就知道是给我们的。'],
  ] },
  answer: { title: '回信', lines: [
    ['fox', 'cheer', '咱们给小悄回信吧！一人就写一个词啊，不然得写到半夜！'],
    ['dog', 'happy', '我写“抱抱”！能写八遍吗？'],
    ['cat', 'think', '一遍就够了，月饼。那我写“我在”。'],
    ['fox', 'happy', '我写“免费”！我可从来没写过这俩字！'],
    ['hedgehog', 'celebrate', '我看完了，谢谢……今天能跟你们一起坐坐吗？不戴耳机'],
  ] },
  sign: { title: '招牌', lines: [
    ['fox', 'think', '谁改我招牌了？昨天还是“小滩”，今天变“小摊”了！'],
    ['cat', 'idle', '是吗。我都没注意。'],
    ['fox', 'happy', '还没注意呢！是拿红铅笔改的！'],
    ['cat', 'think', '有红铅笔的人多了。反正现在写对了。'],
  ] },
  sick: { title: '月饼生病了', lines: [
    ['dog', 'sad', '唉，我好像生病了……那信怎么办啊？'],
    ['cat', 'cheer', '我们送。你躺着。'],
    ['fox', 'cheer', '多喝热水啊！市场那边的信给我，反正我也要去！'],
    ['hedgehog', 'cheer', '我已经送了三封……有一家还是我自己按的门铃'],
    ['dog', 'happy', '你自己按的？真的假的！小悄，厉害啊！'],
  ] },
  goodDog: { title: '“送给好狗狗”', lines: [
    ['dog', 'think', '有个包裹，写着“送给好狗狗”！谁啊这是？'],
    ['cat', 'idle', '月饼，我们这里就你一只狗。'],
    ['fox', 'happy', '快拆呀！那个蝴蝶结我弄了半天！'],
    ['dog', 'celebrate', '给我的？真的给我的？哇，新包！里面还有口袋，你们一人一个！我要哭了！'],
  ] },
  address: { title: '地址', lines: [
    ['dog', 'think', '还记得最早那封信吗，没写地址的？我一直背着呢，都没拆过！'],
    ['hedgehog', 'idle', '那就拆吧……写给谁的，里面有'],
    ['cat', 'think', '给我，我来念。“谢谢你常来……跟你一起学单词，好玩多了……‘{word}’我现在也会了”。'],
    ['fox', 'happy', '哎，底下还有呢！“给正在看这封信的人”！'],
    ['dog', 'celebrate', '那不就是你吗！给，拿着！耶，总算送到了！'],
  ] },
  day7: { title: '七天', lines: [
    ['dog', 'celebrate', '哎，你都连着学七天了！一个星期！'],
    ['cat', 'happy', '都一个星期了？我都没感觉。'],
    ['fox', 'cheer', '那还坐着干嘛？我这儿有馅饼！'],
    ['hedgehog', 'happy', '哇，馅饼……什么馅的？'],
  ] },
  day30: { title: '三十天', lines: [
    ['cat', 'celebrate', '等等，这都一个月了？'],
    ['dog', 'celebrate', '一个月！三十天！耶！'],
    ['hedgehog', 'celebrate', '耶……哎，真的好久了'],
    ['fox', 'celebrate', '可不是嘛！谁去买蛋糕？'],
  ] },
  day50: { title: '五十天', lines: [
    ['fox', 'celebrate', '五十天！小悄，放点音乐！'],
    ['hedgehog', 'happy', '等一下……我这里有一首，嗯，是我自己写的'],
    ['dog', 'celebrate', '你自己写的？太酷了！走，跳舞去！'],
  ] },
  day100: { title: '一百天', lines: [
    ['dog', 'celebrate', '一百天！真的一百天！你们信吗？！'],
    ['cat', 'celebrate', '说实话，有点不敢信。'],
    ['fox', 'celebrate', '不行，今天收摊！走，庆祝去！'],
    ['hedgehog', 'celebrate', '等一下，我把耳机摘了……好了，走吧'],
  ] },
  day200: { title: '两百天', lines: [
    ['hedgehog', 'celebrate', '两百天……那就是半年多了'],
    ['cat', 'happy', '嗯，我也算了一下。是挺久的。'],
    ['fox', 'celebrate', '就是啊！我有个架子，说了半年要装，现在还没装呢！'],
    ['dog', 'celebrate', '那庆不庆祝呀？我看见那边有蛋糕！'],
  ] },
  day365: { title: '整整一年', lines: [
    ['dog', 'celebrate', '一年！整整一年了！'],
    ['fox', 'celebrate', '天哪！你还没嫌我们烦啊？'],
    ['hedgehog', 'celebrate', '你还在这里呀……那应该没有吧'],
    ['cat', 'celebrate', '恭喜。我打个逗号，反正明天还接着来，'],
  ] },
}
