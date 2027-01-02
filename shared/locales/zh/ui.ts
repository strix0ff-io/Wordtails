// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Dict } from '../../i18n/types.ts'
import { asPair, asSentence } from '../../text.ts'

// Words that are the same everywhere:
// course = 课程, unit = 单元 (its last step 单元收官), path = 路线, lesson = 课 (一节课; the step with new words is 新课),
// review = 复习, sprint = 冲刺, chest = 宝箱, exercise = 题, quests = 任务 (每日任务), awards = 成就, daily goal = 每日目标.
// streak = 连胜 and streak freeze = 连胜激冻 (short: 激冻), as in 多邻国; streak for two = 好友连胜.
// buttons = 纽扣, counted with 颗; what one taps is 按钮. stall = 小摊, wardrobe = 衣橱, the dog's bag = 邮包 (he himself says 包; only in bot.words.added, picked and full).
// strength: 新词、面熟、渐熟、站稳、牢固、烂熟于心. “站稳” is quoted in ach.learned and me.learned.
// memory hint = 提示, example = 例句, sure = “打包票！” (quoted by the fox), unsure = “大概吧”.
// Names: 月饼 (round, baked, stamped and sent by post), 墨点 (a dot of ink: she misses no dot), 芳姐, 小悄 (as in 悄悄, softly).
// A space stands between Chinese and Latin letters or digits, none next to full-width marks.
const fmt = new Intl.NumberFormat('zh-u-nu-latn', { useGrouping: false })
/** "5 天": Chinese has one form for every number. */
const of = (n: number, what: string) => `${fmt.format(n)} ${what}`
const days = (n: number) => of(n, '天')
const words = (n: number) => of(n, '个单词')
const buttons = (n: number) => of(n, '颗纽扣')
const pair = (a: string, b: string) => asPair(a, b, '：')
const says = (w: string, tr: string) => asSentence(pair(w, tr), '。')
/** A name in front of Chinese text: "Sam 今天", but "小王今天". */
const name = (n: string) => (/[\p{Script=Han}\p{P}]$/u.test(n) ? n : `${n} `)

export const ui: Dict = {
  appName: 'Wordtails',
  langName: '简体中文',
  names: { dog: '月饼', cat: '墨点', fox: '芳姐', hedgehog: '小悄' },
  roles: { dog: '邮递员，专送单词', cat: '校对员，专抓错误', fox: '小摊老板', hedgehog: '录音师，只说悄悄话' },
  days, words, buttons, pair,
  percent: (n) => `${n}%`,
  common: {
    next: '下一步', back: '返回', save: '保存', cancel: '取消', delete: '删除', close: '关闭', done: '完成',
    retry: '再试一次', add: '添加', ok: '知道了', loading: '稍等……', play: '播放',
  },
  tabs: { path: '路线', words: '单词', quests: '任务', shop: '小摊', me: '我的' },
  errors: {
    offlineTitle: '没有网络', server: '出了点问题，请再试一次。', expiredTitle: '该重新打开了',
    expired: '哎呀，应用开太久了。关掉它，再从机器人的聊天窗口重新打开。',
    outsideTitle: '请在 Telegram 里打开我', outside: 'Wordtails 只能在 Telegram 里用。去机器人的聊天窗口，点菜单按钮打开。',
    slow: '太快啦！等一分钟再试。', gone: '这项内容已经不在了，可能是在另一台设备上删掉的。',
    tooMany: '词表里已经有 5000 个词，装不下了。删掉一些早就会的吧。', noBot: '请先打开机器人的聊天窗口，点“开始”。', hasFriend: '你已经有好友连胜了，请先退出那一个。',
    langFailed: '这门语言没加载出来。检查一下网络，再选一次。',
    pending: '这节课已经存好了……一有网我就发出去',
  },
  export: { word: '单词', translation: '翻译', example: '例句', level: '掌握程度', next: '下次复习' },
  onboarding: {
    hello: '学你真正用得上的词', helloSub: '来自电影、书和聊天。我们帮你记牢。',
    begin: '开始吧', language: '我们学哪门语言？', languageSub: '以后还可以再加',
    search: '搜索语言', goal: '每天学多少？', goalSub: '随时可以在设置里改',
    themesTitle: '来，咱们从哪儿找词？', themes: { film: '电影', trip: '旅行', work: '工作', book: '书', own: '我自己写' }, themeHint: '勾上你想要的，我只加这些！', pickAll: '全选', addPicked: (n) => `添加 ${words(n)}`,
    trialDone: '一分钟，五个词！', trialText: '这里就是这么学的。接下来换你自己的词：昨天刚遇到、今天就想不起来的那些。', trialGo: '添加我的词',
    few: (n) => `再加 ${words(n)}，课会更有意思`, goalAfter: '第一节课上完了！以后每天学多少？',
    goalNames: { 10: '轻松', 20: '稳步', 30: '认真', 50: '火力全开' },
    goalHint: (xp) => `${xp} XP，${xp <= 10 ? '一节课' : xp <= 20 ? '一两节课' : xp <= 30 ? '两节课' : '三四节课'}`,
    first: '来，先加几个词！', firstSub: '有三个就能上课啦！',
    starter: '一时想不到词？先拿五个试试',
    startLesson: '去上第一节课', later: '先跳过',
    meet: '认识一下你的伙伴',
  },
  course: {
    title: '我的课程', add: '新课程', words, due: (n) => `${n} 个待复习`,
    base: '翻译成', baseTitle: '单词要翻译成哪种语言？', remove: '删除课程', removeTitle: (l) => `删除${l}课程？`,
    removeText: (n) => `里面有 ${words(n)}，还有全部的进度！反悔的话，一个月内都能在这儿恢复。过了一个月，就真的没了。`,
    noAudio: '这门语言还没有可用的语音，所以课里不会有听力题。',
    have: '正在学', deleted: '已删除', restore: '恢复', daysLeft: (n) => `${days(n)}后彻底删除`, restored: '课程恢复了',
  },
  path: {
    unit: (n) => `第 ${n} 单元`, unitEmpty: '上完课，单词就会出现在这里', start: '开始', open: '打开',
    nodes: { learn: '新课', review: '复习', sprint: '冲刺', checkpoint: '单元收官', chest: '宝箱' },
    about: {
      learn: '新词，加上该复习的词', review: '只练见过的词，最弱的先来',
      sprint: '和时钟赛跑，看你多快', checkpoint: '这个单元的词，不给提示',
      chest: '走到这里的礼物',
    },
    locked: '请先走完前面几步', passed: '已完成。可以再练一遍，但没有路线奖励。',
    dueTitle: (n) => `${n} 个词该复习了`,
    dueNone: '都复习完了', practise: '复习', next: '路线上的下一步',
    noWordsTitle: '这门课程还是空的', noWords: '添加单词', chestGot: (n) => `+${buttons(n)}`,
    consolidation: '巩固', grown: '更牢了', rename: '给单元起个名字', renameHint: '比如：追剧、度假', renameIdeas: ['追剧', '度假', '工作', '读书'],
    again: '练练单词', go: '继续', resume: (n, m) => `第 ${n} 题，共 ${m} 题`,
    resumeTitle: '你的课还在等你', resumeText: (n, m) => `上次停在第 ${n} 题，共 ${m} 题。万事开头难，开头已经过去啦！`, resumeGo: (n) => `从第 ${n} 题继续`, resumeDrop: '放弃这节课', settled: '没上完的那节课，答过的题都算数', showDone: (n) => `已完成 ${n} 个单元`,
  },
  list: {
    title: '单词', search: '搜索', count: words, add: '添加单词', one: '单个', list: '批量',
    term: (l) => `${l}单词`, translation: '翻译', translationHint: '多个翻译用逗号隔开',
    example: '例句', exampleOpt: '例句，可以不填', suggest: '翻译建议', suggesting: '正在查……',
    noSuggest: '没查到，请自己填翻译', unsure: '这个翻译只有一个来源，最好核对一下。', loadFailed: '翻译没加载出来。',
    ownWord: (w, l) => `“${w}”是你自己语言里的词。${l}的说法是：`, ownNone: (w) => `“${w}”是你自己语言里的词。请在这里填想学的词，把“${w}”填到翻译里。`, saveNext: '添加并继续', added: (n) => `已添加 ${n} 个`,
    listHint: '每行一个：\n单词 - 翻译，另一个翻译', listPlaceholder: (a, b) => `${a}\n${b}`,
    parsed: (n) => `识别出 ${words(n)}`, noTr: '翻译由我们来找', addN: (n) => `添加 ${words(n)}`,
    didYouMean: '你是不是想写', withArticle: '带上冠词：', known: (w, tr) => `课程里已有“${w}”（${tr}）。要再加一个意思吗？`, addMeaning: '添加这个意思',
    phrases: '选一个句子当例句，记起来更容易', phrasesBy: '例句：Tatoeba，CC BY 2.0', phraseBy: (who) => `例句：Tatoeba${who ? `，${who}` : ''}`, reading: '读音', readingHint: '选填', showReading: '怎么读？',
    soon: (w) => `${w}：下节课就会出现`, soonMany: (n) => `已添加 ${n} 个，前几个下节课就会出现`, doubt: '请检查标出来的几行', fix: '修改', exampleTr: '例句的翻译', learnNext: '下节课就学', learnNextOn: '下节课会出现',
    failed: (n) => `有 ${n} 个词没找到翻译。自己填上，就能添加。`,
    merged: (n) => `${n} 个词本来就在词表里，翻译已合并`,
    alts: '也算对的答案', altsHint: '其他正确答案，用逗号隔开', edit: '编辑单词', deleteTitle: '删除这个词？', deleteText: (w) => `“${w}”会被删掉，它的进度也一起没了。`,
    needTerm: '请填写单词', needTr: '至少要有一个翻译', exists: '课程里已经有这个词了',
    undo: '撤销', undone: (n) => `已删除 ${words(n)}`, select: '选择', selected: (n) => `已选 ${n} 个`, selectAll: '全选', deleteMany: (n) => `删除 ${words(n)}？`, deleteManyText: '词的进度也会跟着没了，找不回来。真要删？', share: '分享', shareMessage: (n, l) => `来自 Wordtails 的分享：${n} 个${l}单词。点一下就能添加。`,
    anyLevel: '全部', history: '单词档案', asked: (n, r) => `考过 ${n} 次，答对 ${r} 次`, lapses: (n) => (n ? `忘过 ${n} 次` : '从没忘过'), mistakes: '曾误答为', addedOn: (d) => `${d} 加入词表`,
    sort: { recent: '最新', weak: '最弱', az: '按字母' },
    strength: ['新词', '面熟', '渐熟', '站稳', '牢固', '烂熟于心'],
    note: '记忆提示', snooze: '放一个月再学', wake: '放回课里', asleep: (n) => `还要休息 ${days(n)}`,
    dueNow: '该复习了', dueIn: (n) => `${days(n)}后复习`, dueTomorrow: '明天复习', unseen: '还没在课里出现过',
    reviews: (n) => `复习过 ${n} 次`,
    emptyTitle: '还没有单词', showMore: '显示更多',
  },
  lesson: {
    prompts: {
      intro: '新词', chooseTr: '这是什么意思？', chooseTerm: '这个怎么说？', trueFalse: '翻译对吗？',
      match: '把它们配成对', tiles: '拼出这个词', typeTerm: '用你在学的语言写出来', typeTr: '写出翻译',
      fix: '找出错误并改正', listenChoose: '你听到了什么？', listenType: '写下你听到的', gap: '选词填空', speed: '抢在铃响之前',
    },
    tilesPhrase: '拼出这句话', useKeyboard: '用键盘', useLetters: '用字母', useWords: '用词块', typeIn: (l) => `请用${l}写`,
    check: '检查', goOn: '继续', gotIt: '记住了', yes: '对', no: '不对', placeholder: '你的答案',
    right: '答对了！', rightShort: ['漂亮！', '完全正确！', '真棒！', '没错！', '就是它！'], wrong: '不太对', answer: '正确答案：', means: '意思：',
    typo: '有个小笔误，应该写成：', accent: '注意字母上的符号：', article: '别忘了冠词：', wrongArticle: '词对了，冠词不对：',
    otherWord: '这是你词表里的另一个词。正确答案：', dontKnow: '想不起来', cantListen: '现在不方便听',
    cantListenNote: '这节课跳过听力题', retryNote: '再练练错题', combo: (n) => `连对 ${n} 题！`,
    knowIt: '这个我会', again: '再来一次，换个角度', remember: '来，记住它', yourNote: '你的提示：',
    fixTap: '点出写错的词', fixWrite: '应该怎么写？', sure: '打包票！', unsure: '大概吧', house: (n, m) => `第 ${n} 家，共 ${m} 家`, onAir: '直播中', pot: '赢到的纽扣',
    scenario: { route: '送信路线', edit: '墨点的校样', haggle: '跟芳姐讲价', radio: '小悄的电台' },
    quitTitle: '要退出这节课吗？', stay: '继续学', quit: '退出', speedStart: '开始', speedInfo: (n, s) => `${words(n)}，${s} 秒`,
    speedResult: (a, b) => `${b} 题答对 ${a} 题`, timeUp: '时间到', keys: '字母', space: '空格', erase: '退格', noAudioNow: '声音没加载出来',
    usage: '对了。完整写法：', form: '词对了。词表里写的是：', realWord: '这是另一个词。正确答案：',
    appeal: '我的答案也对', appealed: '算对。已加进答案：',
    quitText: '答过的题会保留，今天之内都能从这里接着上。XP 和连胜要等上完这节课才算。', quitEmpty: '一题都还没答，什么也不会丢。',
    trueAnswer: '其实是：', pairsMissed: '都配上了，中间有失误',
  },
  result: {
    title: '这节课上完了！', perfect: '一题都没错！', rough: '坚持到底了！', xp: 'XP', accuracy: '正确率', time: '用时',
    parts: { lesson: '上完一课', remembered: '按时想起单词', perfect: '零错误', speed: '速度快' },
    wordsTitle: '这些词更牢了', wordsTitleRough: '这些词的近况', fresh: '新词', back: '很快再来',
    haggle: '从芳姐那儿赢来的', repaired: '连胜回来了！', repairLeft: (n) => `再上 ${n} 节课，连胜就回来`, tired: '这些词今天已经复习过了，让它们歇歇。明天再练，又能拿满 XP。',
    returns: (n) => (n <= 0 ? '今天还会来' : n === 1 ? '明天再来' : `${days(n)}后再来`), more: '再上一课', home: '今天到这儿', earned: '本次收获',
    stubborn: { title: (w) => `“${w}”老是记不住`, sub: (n) => `已经忘了 ${n} 次……要不换个办法？`, example: '挑个例句', note: '编个提示', noteHint: '看着像……听着像……让我想起……', compare: '别和它们搞混', snooze: '放一个月再学', snoozed: '这个词放假一个月', saved: '提示记下了', noPhrases: '没找到带这个词的句子……编个提示也行，你自己想一个' },
    streakFirst: '连胜开始了！',
    streakLabel: () => '天连胜',
    streakTomorrow: '明天再上一课，连胜就更长',
    goal: '每日目标', goalDone: '今日目标达成！', quests: '每日任务', reward: '奖励', achievement: '新成就！', checkpointDone: '单元完成！',
  },
  quests: {
    title: '每日任务', sub: (t) => `还剩 ${t}`, finished: '一项每日任务完成啦！', all: '三个任务全部完成，就离成就“说到做到”更近一步',
    names: {
      xp: (n) => `拿到 ${n} XP`, due: (n) => `按时想起 ${n} 个词`, accuracy: () => '上完一节正确率 90% 以上的课',
      add: (n) => `添加 ${n} 个新词`, typing: (n) => `写对 ${n} 个答案`, listening: (n) => `听出 ${n} 个词`,
      combo: (n) => `连续答对 ${n} 题`, lessons: (n) => `上完 ${n} 节课`, learn: (n) => `认识 ${n} 个新词`,
    },
    why: {
      xp: '每天学一点，胜过一个月突击一回', due: '在该复习的那天想起来，记得最牢', accuracy: '别急，慢慢想',
      add: '课也得吃饭，新词就是口粮', typing: '动手写更难，也更难忘', listening: '耳朵也在学',
      combo: '专心，一题一题来', lessons: '趁热打铁，第二课帮你记牢第一课', learn: '新词正排着队呢',
    },
    hm: (h, m) => (h ? `${h} 小时 ${m} 分钟` : `${m} 分钟`), achievements: '成就',
  },
  ach: {
    bestStreak: ['风雨无阻', (n) => `连续学习 ${days(n)}`],
    learned: ['学富五车', (n) => `让 ${words(n)}达到“站稳”`],
    added: ['满载而归', (n) => `添加 ${words(n)}`],
    perfect: ['一字不差', (n) => `零错误上完 ${n} 节课`],
    typed: ['下笔有神', (n) => `写对 ${n} 个答案`],
    listened: ['耳听八方', (n) => `听出 ${words(n)}`],
    rescued: ['久别重逢', (n) => `想起 ${n} 个曾经忘掉的词`],
    sprints: ['健步如飞', (n) => `完成 ${n} 次冲刺`],
    questDays: ['说到做到', (n) => `完成全部每日任务 ${n} 次`],
    courses: ['走遍天下', (n) => `学 ${n} 门语言（每门至少认识 5 个词）`],
  },
  achLevel: (a, b) => `${a} / ${b}`, achMax: '已经满级',
  shop: {
    window: '本周橱窗', windowLeft: (n) => `${days(n)}后换新`, sets: { detective: '侦探', pirate: '海盗', wizard: '魔法师' }, seasons: { winter: '冬日款', spring: '春日款', summer: '夏日款', autumn: '秋日款' },
    rooms: '房间', roomsText: '买下后，房间的小主人就会在路线上的新家里迎接你', home: '已入住', bargain: '本周特价', roomNames: { dog: '月饼的分拣室', cat: '墨点的阅览室', fox: '芳姐的集市', hedgehog: '小悄的录音棚' },
    title: '芳姐的小摊', freeze: '连胜激冻', freezeText: '哪天没学，它会自动顶上。最多存 2 个。', have: (n, m) => `已有 ${n} / ${m}`,
    full: '存满了', outfits: '衣橱', outfitsText: '买下的东西，四个伙伴谁都能穿戴', buy: '购买', wear: '穿戴', off: '取下', owned: '已拥有',
    items: { bow: '领结', scarf: '围巾', shades: '墨镜', party: '派对帽', flower: '小雏菊', beanie: '毛球帽', medal: '奖牌', crown: '皇冠', deerstalker: '猎鹿帽', monocle: '单片眼镜', tie: '领带', tricorn: '三角帽', patch: '海盗眼罩', compass: '指南针', wizard: '魔法帽', stars: '星星眼镜', cloak: '斗篷', earmuffs: '耳罩', lights: '小彩灯', wreath: '花环', ladybird: '瓢虫', straw: '草帽', hearts: '爱心眼镜', leaves: '落叶头环', acorn: '橡果' },
    how: '怎么赚纽扣', howText: '完成每日目标和任务，打开路线上的宝箱，拿下成就。', need: (n) => `还差 ${buttons(n)}`,
  },
  me: {
    album: '故事', albumText: '每学完一个单元，就解锁新的一幕', albumNext: (n) => `后面还有 ${n} 幕`, sceneNew: '新的一幕',
    friend: '好友连胜', friendText: '邀请一位朋友。两个人都学了，这一天才算数。', friendInvite: '邀请朋友', friendMessage: '来 Wordtails 和我一起保持好友连胜吧！两个人都学了，这一天才算数。', friendDone: (n) => `${name(n)}今天上过课了`, friendWaits: (n) => `${name(n)}今天还没上课`, friendLeave: '退出', friendLeaveTitle: '退出好友连胜？', friendLeaveText: '你们两个人的好友连胜都会结束。你自己的连胜会保留。', friendDays: () => '天好友连胜',
    title: '我的', streakDays: () => '天连胜', best: '最长连胜', xp: '总 XP', learned: () => '个词站稳了', stats: '学习数据', week: '最近几周', legendDone: '学了', legendFrozen: '激冻',
    weekdays: ['一', '二', '三', '四', '五', '六', '日'], settings: '设置', team: '伙伴们', accuracy: '正确率',
  },
  settings: {
    title: '设置', lang: '应用语言', theme: '外观', themes: { auto: '跟随 Telegram', light: '浅色', dark: '深色' }, goal: '每日目标',
    sound: '音效', soundText: '答对、答错时的提示音', listening: '听力题', listeningText: '经常不戴耳机学习的话，可以关掉',
    reminder: '提醒', reminderText: '每天最多一次，只在当天目标没完成时发', hour: '时间', tz: (z) => `时区：${z}`,
    exportTitle: '导出我的单词', exportText: '机器人会把表格发到聊天里', exportGo: '发给我', exportDone: '表格已经发到聊天里',
    needStart: '机器人不能先给你发消息。请打开和它的聊天窗口，点“开始”。',
  },
  streak: {
    best: (n) => `最长：${days(n)}`, repairTitle: '连胜还能赢回来', repairText: (n, today) => `${today ? '今天' : '明天'}之内上完 ${n} 节课，原来的连胜就回来了。`,
    backTitle: '欢迎回来！', stillKnow: (n, m) => n ? `${words(m)}里，你还记得 ${n} 个` : `${words(m)}有点生疏了，我们重新捡起来`, waiting: (n) => (n === 0 ? '现在没有要复习的。' : `${n} 个词等着复习。${n <= 8 ? '一节课就够了。' : '我们先从最简单的开始。'}`), easyLesson: '先上一节轻松的课', lostShort: (n) => `上次连胜：${days(n)}。学会的词都还是你的。`,
    title: '连胜', savedTitle: '连胜保住了', lostTitle: '连胜结束了', lost: '上一次连胜坚持了这么久。学会的词都还是你的。',
    saved: (n) => `用掉 ${n} 个激冻，连胜继续。`,
    freezes: (n) => `还有 ${n} 个激冻`, today: '今天的课上过了', notYet: '今天还没上课', goal: (a, b) => `${a} / ${b} XP` },
  bot: {
    name: 'Wordtails', menu: '学习', open: '打开 Wordtails',
    short: '学你自己遇到的词：来自电影、书和聊天。几分钟一节课，四个带尾巴的小帮手，还有一串舍不得断的连胜。',
    description: '你好！这里学的不是别人的单词表，而是你自己的词。\n\n在电影、书或聊天里遇到一个词，就把它加进来。月饼、墨点、芳姐和小悄会把它变成一个小游戏，在你快要忘记的那天，再送回你面前。\n\n点“开始”，月饼带你转一圈。',
    start: (n) => `${n ? `你好，${n}！` : '你好！'}我是月饼，送信的。\n\n很简单：想学什么词就发给我，我来提醒你，提醒到你记住为止。什么词都行，电影里的、书里的都可以。\n\n一节课很短，就两三分钟。点下面的按钮，我带你看看！`,
    help: '是这样用的：\n\n1. 打开应用，选一门语言。\n2. 把词发给我，直接发在这儿就行：“awkward”、“awkward - 尴尬的”，或者一整张单词表。\n3. 上课，一节两三分钟。到了该复习的时候，词还会再出现。\n\n当天的目标没完成的话，我会提醒你，一天最多一次，一般在晚上。嫌烦可以关掉，发 /remind 或者去设置里改。\n\n月饼',
    other: '哎呀，图片我还看不懂，语音也听不懂！把词打成字发给我，我就加上。',
    words: {
      added: (w, tr) => `${says(w, tr)}\n\n装进包里啦！`,
      known: (w, tr) => `${says(w, tr)}\n\n这个你已经有啦！`, knownMore: (w, tr) => `${says(w, tr)}\n\n这个你早就有了，我把新的意思加上了！`,
      corrected: (a, b) => `“${a}”好像打错了，我改成了“${b}”。`,
      list: (n, l) => `好啦，${l}课程里加了 ${words(n)}！`,
      listKnown: (n) => (n === 1 ? '咦，这个词你已经有了！' : `咦，这 ${n} 个词你都有了！`), listNone: '哎，一个翻译都没找到，就一个也没加。这样发给我吧：单词 - 翻译。',
      alsoKnown: (n) => `你发来的词里，还有 ${n} 个你早就有了。`, noTranslation: (l) => `没找到翻译的：${l}。带上翻译再发一次吧，像这样：单词 - 翻译。`,
      pick: (l) => `哇，好几个词呢！加哪个？这句话我也留着，当例句。\n\n点一个按钮，或者回复这条消息，写上你要的词。\n\n课程：${l}。`,
      pickOwn: (l) => `哇，好几个词呢，不过不是${l}！想加哪个？我来翻译！\n\n点一个按钮，或者回复这条消息，写上你要的词。\n\n课程：${l}。`,
      whole: '整句都要', more: '再拿一个词', keep: (w) => `保留“${w}”`, chooseWord: '那要哪个？选一个，或者回复这条消息，写上你要的词。',
      noAnswer: (w) => `唉，“${w}”没翻译出来，翻译服务没反应。晚点再发一次，或者直接带上翻译：单词 - 翻译。`,
      sentences: (l) => `等等，这里一行就有好几个词：\n${l}\n\n一次发一行吧，再看加哪个。`,
      picked: (w, tr) => `${says(w, tr)}\n\n装进包里啦，那句话也一起！`,
      unknown: (w) => `到处都找了，没找到“${w}”的翻译。带上翻译再发一次吧，像这样：单词 - 翻译。`,
      noCourse: '哎呀，语言还没选呢！打开应用，一分钟就好。选完再给我发一遍，这次的我没存。', nothing: '咦，这里面没看到新词。发一个词、一对“单词 - 翻译”，或者一整张单词表都行。',
      other: '换个翻译', course: '移到别的课程', remove: '移除', undoList: '移除这些词', back: '返回',
      chooseTranslation: '要哪个翻译？选一个，或者回复这条消息，自己写一个。', chooseCourse: (w) => `“${w}”放到哪个课程？`,
      changed: (w, tr) => `${says(w, tr)}\n\n好啦，改了！`, moved: (_w, l, text) => `好啦，挪过去了！现在在${l}课程里。\n\n${text}`,
      removed: (w) => `好，“${w}”拿掉了。`, undone: (n) => `好，拿掉了 ${words(n)}。`, gone: '单词表里已经没有了。',
      quiz: {
        dog: (w) => `对了！“${w}”是什么意思，还记得吗？`,
        cat: (w) => `来，考你一个。“${w}”是什么意思？`,
        fox: (w) => `快快，“${w}”是什么意思？`,
        hedgehog: (w) => `那个……“${w}”是什么意思来着？`,
      },
      quizRight: {
        dog: (w, tr) => `${says(w, tr)}耶，你记得！来一节吧？`,
        cat: (w, tr) => `${says(w, tr)}嗯，对。顺便来一节？`,
        fox: (w, tr) => `${says(w, tr)}哟，记得嘛！要不来一节？`,
        hedgehog: (w, tr) => `${says(w, tr)}嗯，对的……要来一节吗？`,
      },
      quizWrong: {
        dog: (w, tr) => `${says(w, tr)}没事，后面还会碰到的。来一节？`,
        cat: (w, tr) => `${says(w, tr)}没关系，学的时候再过一遍。`,
        fox: (w, tr) => `${says(w, tr)}哎呀，回头再问你！来一节？`,
        hedgehog: (w, tr) => `${says(w, tr)}没事，以后会记住的……要不要学一会儿？`,
      },
      yes: '来吧', no: '先不了', linkGone: '哎呀，这个链接失效了。再要一个新的吧！',
      friendAsk: (n) => `${name(n || '你的朋友')}想跟你一起保持好友连胜！两个人都上了课，这一天才算数。对方只能看到你的名字，还有你今天有没有上课，别的都看不到。来不来？`,
      friendYes: (n) => `耶，你和${name(n ? ` ${n}`.replace(/^ (?=\p{Script=Han})/u, '') : '朋友')}的好友连胜开始啦！在“我的”里就能看到。`,
      friendNo: '好吧！想好了再点那个链接就行，链接建好后两周内都能用。', friendSelf: '哎，这是你自己的链接呀！好友连胜得两个人，转发给朋友吧。', friendBusy: '不行呀，好友连胜只能两个人，你们俩有一个已经有了。要是你的话，可以先在“我的”里退出原来那个。',
      sharedAsk: (n, count, l, sample) => `${name(n || '你的朋友')}给你分享了 ${count} 个${l}单词！\n\n${sample}\n\n要加进来吗？`, sharedYes: '添加', sharedNo: '好，那就不加了。想要了再点那个链接就行，链接建好后两周内都能用。',
      failed: '哎呀，出了点问题。过一会儿再发一次吧。', slow: '慢点慢点，我跟不上了！等我一分钟。', full: '不行，包拉不上了，里面已经有 5000 个词了！去应用里删掉一些早就会的吧。',
      alreadyLearning: (w) => `“${w}”已经在课里出现过了，在这里删不了。去应用的“单词”里删吧。`, old: '这个按钮已经过期了。把词再发我一次吧！',
    },
    week: (lessons, grown, hard) => `你好呀！来看看这周：上了 ${lessons} 节课${grown ? `，有 ${grown} 个词记得更牢了` : ''}！${hard ? `\n\n这周忘得最多的是“${hard.term}”（${hard.translation}）。没事，会记住的！` : '\n\n特别难的词一个都没有，厉害！'}\n\n来一节吗？`,
    remindOff: '好，那我不提醒了。改主意了就再发一次 /remind，我接着提醒。',
    remindOn: (h) => `说好啦！要是当天的目标还没完成，我 ${h} 左右提醒你。想关掉，再发一次 /remind 就行。`,
    commands: { start: '打开应用', help: '使用说明', remind: '打开或关闭提醒' },
    go: '去上课',
    exported: (l) => `${l}：给，你的词都在这儿！这个表格在哪儿都能打开。想加回来的话，把里面的内容复制到应用里就行。\n\n月饼`,
  },
}
