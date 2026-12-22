// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Dict } from '../../i18n/types.ts'
import { asPair, asSentence } from '../../text.ts'

// Words that are the same everywhere:
// course = コース, unit = ユニット, unit finale = 総仕上げ, path = 道のり, lesson = レッスン, review = 復習, sprint = 早解き,
// chest = 宝箱, exercise = 問題, due = 復習どき, memory hint = 覚え方のヒント, word = 単語 (counted 3語).
// streak = 連続記録, streak freeze = フリーズ (連続記録フリーズ in the shop), both as in Duolingo. daily goal = 今日の目標.
// quests = クエスト (今日のクエスト), awards = 勲章, reward = ごほうび. ach.questDays = 有言実行 (quoted in quests.all).
// buttons = ボタン (counted ボタン5個), those of clothes; in the chat one taps "下のボタン" or simply chooses "下から".
// stall = 屋台 (the neighbours have one too), wardrobe = 着せかえ, the bag = かばん.
// strength: 新顔, 顔見知り, 覚えかけ, 定着, しっかり定着, 完璧. "定着" is quoted in ach.learned and me.learned.
// sure = "絶対これ！" (quoted by the fox).
// Names: ボーロ (a small round baked biscuit), スミ (墨, ink), おコン (こん is what a fox says, お- an old-fashioned warm form
// for a woman; フィラ would be a sports brand), ポソ (ぽそっと, under one's breath).
// The interface is friendly です・ます without あなた; the bot messages are written by the dog.
const number = new Intl.NumberFormat('ja-u-nu-latn')
/** "3語", "1,000語": number and counter without a space. */
const count = (n: number, unit: string) => `${number.format(n)}${unit}`
const days = (n: number) => count(n, '日')
const words = (n: number) => count(n, '語')
const buttons = (n: number) => `ボタン${count(n, '個')}`
const times = (n: number) => count(n, '回')
const pair = (a: string, b: string) => asPair(a, b, '：')
const says = (w: string, tr: string) => asSentence(pair(w, tr), '。')

export const ui: Dict = {
  appName: 'Wordtails',
  langName: '日本語',
  names: { dog: 'ボーロ', cat: 'スミ', fox: 'おコン', hedgehog: 'ポソ' },
  roles: { dog: '郵便屋さん。ことばを届ける', cat: '校正係。間違いを見つける', fox: '屋台のおかみさん', hedgehog: '音響係。ささやき声で話す' },
  days, words, buttons, pair,
  percent: (n) => `${n}%`,
  common: {
    next: '次へ', back: '戻る', save: '保存', cancel: 'キャンセル', delete: '削除', close: '閉じる', done: '完了',
    retry: 'もう一度試す', add: '追加', ok: 'わかりました', loading: 'お待ちください…', play: '音声を聞く',
  },
  tabs: { path: '道のり', words: '単語', quests: 'クエスト', shop: '屋台', me: 'マイページ' },
  errors: {
    offlineTitle: '接続できません', server: '問題が起きました。もう一度お試しください。', expiredTitle: '開き直してください',
    expired: 'アプリが長いあいだ開いたままになっていました。一度閉じて、ボットとのチャットから開き直してください。',
    outsideTitle: 'Telegramで開いてください', outside: 'WordtailsはTelegramの中で動きます。ボットとのチャットにあるメニューボタンから開いてください。',
    slow: '操作が速すぎます！1分ほど待って、もう一度お試しください。', gone: 'もうここにはありません。別の端末で削除されたようです。',
    tooMany: 'リストは5,000語でいっぱいです。とっくに覚えた単語を削除してください。', noBot: '先にボットとのチャットを開いて、「開始」を押してください。', hasFriend: 'ふたりの連続記録はもう始まっています。先にそちらをやめてください。',
    langFailed: 'この言語を読み込めませんでした。接続を確かめて、もう一度選んでください。',
    pending: 'レッスンはこの端末に保存しました。つながり次第、送信します。',
  },
  export: { word: '単語', translation: '訳', example: '例文', level: 'レベル', next: '次の復習' },
  onboarding: {
    hello: '本当に使いたい単語を、自分のものに', helloSub: '映画や本、会話で出会った単語を。忘れないようにお手伝いします。',
    begin: 'はじめる', language: 'どの言語を学ぶ？', languageSub: 'ほかの言語はあとから追加できます',
    search: '言語を探す', goal: '1日にどのくらい学びますか？', goalSub: '設定からいつでも変えられます',
    themesTitle: '覚えたい単語はどこから？', themes: { film: '映画', trip: '旅行', work: '仕事', book: '本', own: '自分で入力' }, themeHint: '要る単語だけ選びな。選ばなかったものは追加しないよ', pickAll: 'すべて', addPicked: (n) => `${words(n)}を追加`,
    trialDone: '1分で5語！', trialText: 'しくみはこれだけです。次は自分の単語を。きのう出会ったのに、もうどこかへ行ってしまった、あの単語です。', trialGo: '自分の単語を追加',
    few: (n) => `あと${words(n)}で、レッスンがもっと楽しくなります`, goalAfter: '最初のレッスンが終わりました。1日にどのくらい学びますか？',
    goalNames: { 10: 'のんびり', 20: 'こつこつ', 30: '本気', 50: 'めらめら' },
    goalHint: (xp) => `${xp}XP（レッスン${xp <= 10 ? '1回' : xp <= 20 ? '1～2回' : xp <= 30 ? '2回' : '3～4回'}分）`,
    first: '最初の単語、入れてみな', firstSub: '3語あれば、もうレッスンが始められるよ',
    starter: '単語が浮かばないときは、お試しの5語をどうぞ',
    startLesson: '最初のレッスンへ', later: '単語はあとで',
    meet: '仲間たちを紹介します',
  },
  course: {
    title: 'コース', add: '新しいコース', words, due: (n) => `復習${words(n)}`,
    base: '訳の言語', baseTitle: '単語をどの言語に訳しますか？', remove: 'コースを削除', removeTitle: (l) => `${l}のコースを削除しますか？`,
    removeText: (n) => `${words(n)}と、これまでの学習記録がぜんぶ入ってるよ。1か月以内ならここから元に戻せるけど、そのあとは完全に消えちゃう。`,
    noAudio: 'この言語には無料の音声がないため、レッスンに聞き取り問題は出ません。',
    have: '学習中', deleted: '削除済み', restore: '元に戻す', daysLeft: (n) => `あと${days(n)}で消えます`, restored: 'コースを元に戻しました',
  },
  path: {
    unit: (n) => `ユニット${n}`, unitEmpty: 'レッスンに出た単語がここに並びます', start: 'はじめる', open: '開ける',
    nodes: { learn: 'レッスン', review: '復習', sprint: '早解き', checkpoint: '総仕上げ', chest: '宝箱' },
    about: {
      learn: '新しい単語と、復習どきの単語', review: '知っている単語だけ。苦手なものから順に',
      sprint: '時間との勝負', checkpoint: 'このユニットの単語をヒントなしで',
      chest: 'ここまで進んだごほうび',
    },
    locked: '先に手前のステップを終えてください', passed: '終えたステップです。練習はできますが、道のりのごほうびはもらえません。',
    dueTitle: (n) => `${words(n)}が復習どき`,
    dueNone: '復習はすべて済みました', practise: '復習する', next: '次のステップ',
    noWordsTitle: 'このコースはまだ空です', noWords: '単語を追加', chestGot: (n) => `ボタン+${count(n, '個')}`,
    consolidation: '復習ユニット', grown: '強くなった単語', rename: 'ユニットに名前をつける', renameHint: '例：ドラマ、旅行', renameIdeas: ['ドラマ', '旅行', '仕事', '本'],
    again: '単語を練習', go: '続ける', resume: (n, m) => `${m}問中${n}問目`,
    resumeTitle: 'レッスンが待っています', resumeText: (n, m) => `${m}問中${n}問目で止まっています。最初のひと山は、もう越えました！`, resumeGo: (n) => `${n}問目から再開`, resumeDrop: 'このレッスンをやめる', settled: '途中だったレッスンの答えを記録しました', showDone: (n) => `終えたユニット：${number.format(n)}`,
  },
  list: {
    title: '単語', search: '検索', count: words, add: '単語を追加', one: '1語ずつ', list: 'まとめて',
    term: (l) => `${l}の単語`, translation: '訳', translationHint: '「、」で区切って複数入力できます',
    example: '例文', exampleOpt: '例文（なくても大丈夫です）', suggest: '候補', suggesting: '訳を探しています…',
    noSuggest: '候補がありません。訳を入力してください', unsure: 'この訳の出どころは1つだけです。念のため確かめてください。', loadFailed: '訳を読み込めませんでした。',
    ownWord: (w, l) => `「${w}」は訳の言語の単語です。${l}では：`, ownNone: (w) => `「${w}」は訳の言語の単語です。ここには覚えたい単語を入力し、「${w}」は訳の欄に入れてください。`, saveNext: '追加して次へ', added: (n) => `追加しました：${words(n)}`,
    listHint: '1行に1語：\n単語 - 訳、別の訳', listPlaceholder: (a, b) => `${a}\n${b}`,
    parsed: (n) => `${words(n)}を読み取りました`, noTr: '訳はこちらで探します', addN: (n) => `${words(n)}を追加`,
    didYouMean: 'もしかして：', withArticle: '冠詞つき：', known: (w, tr) => `もうコースに入っています：${w}、${tr}。別の意味も追加しますか？`, addMeaning: '意味を追加',
    phrases: '単語と一緒に覚える例文を選んでください', phrasesBy: '例文：Tatoeba、CC BY 2.0', phraseBy: (who) => `例文：Tatoeba${who ? `、${who}` : ''}`, reading: '読み方', readingHint: '任意', showReading: '読み方は？',
    soon: (w) => `${w}：次のレッスンに出ます`, soonMany: (n) => `追加しました：${words(n)}。次のレッスンから順に出ます`, doubt: '色のついた行を確認してください', fix: '直す', exampleTr: '例文の訳', learnNext: '次に学ぶ', learnNextOn: '次のレッスンに出ます',
    failed: (n) => `訳が見つからなかった単語：${words(n)}。訳を入力すれば追加できます。`,
    merged: (n) => `すでにリストにある単語に、訳を追加しました：${words(n)}`,
    alts: 'ほかの正解', altsHint: 'ほかの正解（「、」で区切る）', edit: '単語を編集', deleteTitle: 'この単語を削除しますか？', deleteText: (w) => `「${w}」と、その学習記録が消えます。`,
    needTerm: '単語を入力してください', needTr: '訳が少なくとも1つ必要です', exists: 'この単語はもうコースに入っています',
    undo: '取り消す', undone: (n) => `${words(n)}の追加を取り消しました`, select: '選択', selected: (n) => `${words(n)}を選択中`, selectAll: 'すべて', deleteMany: (n) => `${words(n)}を削除しますか？`, deleteManyText: '学習記録も消え、元には戻せません。', share: '共有', shareMessage: (n, l) => `Wordtailsから${l}の単語を${words(n)}おすそ分け。タップひとつで追加できます。`,
    anyLevel: 'すべて', history: 'これまでの記録', asked: (n, r) => `出題${times(n)}、正解${times(r)}`, lapses: (n) => n ? `忘れた回数：${times(n)}` : '一度も忘れていません', mistakes: '間違えたときの答え', addedOn: (d) => `${d}に追加`,
    sort: { recent: '新しい順', weak: '苦手な順', az: 'ABC順' },
    strength: ['新顔', '顔見知り', '覚えかけ', '定着', 'しっかり定着', '完璧'],
    note: '覚え方のヒント', snooze: '1か月お休みさせる', wake: 'レッスンに戻す', asleep: (n) => `あと${days(n)}お休み`,
    dueNow: '復習どき', dueIn: (n) => `${days(n)}後に復習`, dueTomorrow: 'あした復習', unseen: 'レッスンにはまだ出ていません',
    reviews: (n) => `復習${times(n)}`,
    emptyTitle: 'まだ単語がありません', showMore: 'もっと見る',
  },
  lesson: {
    prompts: {
      intro: '新しい単語', chooseTr: 'どういう意味でしょう？', chooseTerm: '何と言うでしょう？', trueFalse: 'この訳で合っていますか？',
      match: 'ペアを見つけましょう', tiles: '単語を組み立てましょう', typeTerm: '学習中の言語で書きましょう', typeTr: '訳を書きましょう',
      fix: '間違いを見つけて直しましょう', listenChoose: '何と聞こえますか？', listenType: '聞こえたとおりに書きましょう', gap: '文に単語を入れましょう', speed: 'ベルが鳴る前に答えましょう',
    },
    tilesPhrase: 'フレーズを組み立てましょう', useKeyboard: 'キーボードで', useLetters: '文字を並べる', useWords: '単語を並べる', typeIn: (l) => `${l}で書きましょう`,
    check: '答え合わせ', goOn: '続ける', gotIt: '覚えた', yes: '合ってる', no: 'ちがう', placeholder: '答えを入力',
    right: '正解！', rightShort: ['お見事！', '正解！', 'その調子！', 'ばっちり！'], wrong: '残念！', answer: '正解：', means: '意味：',
    typo: '打ち間違いがあります。正しいつづり：', accent: 'アクセント記号に注意：', article: '冠詞を忘れずに：', wrongArticle: '単語は合っています。冠詞は：',
    otherWord: 'それはリストにある別の単語です。正解：', dontKnow: '思い出せない', cantListen: '今は聞けない',
    cantListenNote: 'このレッスンでは聞き取り問題を飛ばします', retryNote: '間違えた問題をもう一度', combo: (n) => `${n}問連続！`,
    knowIt: 'もう知ってる', again: 'もう一度、別の角度から', remember: 'ここで覚えましょう', yourNote: '自分で書いたヒント：',
    fixTap: '間違っている単語をタップ', fixWrite: '正しくは？', sure: '絶対これ！', unsure: 'たぶん', house: (n, m) => `${m}軒中${n}軒目`, onAir: '放送中', pot: '勝ち取ったボタン',
    scenario: { route: 'ボーロの配達コース', edit: 'スミの校正刷り', haggle: 'おコンと値切り合戦', radio: 'ポソの深夜放送' },
    quitTitle: 'レッスンを中断しますか？', stay: '続ける', quit: '中断する', speedStart: 'スタート', speedInfo: (n, s) => `${words(n)}、${number.format(s)}秒`,
    speedResult: (a, b) => `${b}問中${a}問正解`, timeUp: '時間です', keys: '文字', space: 'スペース', erase: '消す', noAudioNow: '音声を読み込めませんでした',
    usage: '正解です。省略しない形：', form: '単語は合っています。リストでの形：', realWord: 'それは別の単語です。正解：',
    appeal: 'これも正解のはず', appealed: '正解にしました。追加した答え：',
    quitText: '答えは保存されます。今日の24時までなら、続きから再開できます。XPと連続記録がつくのは、最後まで終えたときです。', quitEmpty: 'まだ1問も答えていないので、失うものはありません。',
    trueAnswer: '本当の意味：', pairsMissed: '全部そろいました。ただ、ミスも少し',
  },
  result: {
    title: 'レッスン完了！', perfect: 'ミスなしで完走！', rough: '最後までやりきりました！', xp: 'XP', accuracy: '正解率', time: 'タイム',
    parts: { lesson: 'レッスン', remembered: '復習どきに思い出した単語', perfect: 'ミスなし', speed: 'スピード' },
    wordsTitle: '単語が強くなりました', wordsTitleRough: '単語たちのようす', fresh: '新顔', back: '近いうちに復習',
    haggle: 'おコンから勝ち取った分', repaired: '連続記録が戻りました！', repairLeft: (n) => `あと${count(n, 'レッスン')}で連続記録が戻ります`, tired: 'どれも今日はもう復習が済んだ単語です。あしたになれば、またXPが満額もらえます。',
    returns: (n) => (n <= 0 ? '今日また登場' : n === 1 ? 'あした登場' : `${days(n)}後に登場`), more: 'もう1レッスン', home: '今日はここまで', earned: '今回のかせぎ',
    stubborn: { title: (w) => `「${w}」がかくれんぼ中`, sub: (n) => `忘れた回数：${times(n)}。別の角度から、そっと近づいてみませんか？`, example: '例文を選ぶ', note: '覚え方を考える', noteHint: '〇〇に似ている…、〇〇みたいに聞こえる…、〇〇を思い出す…', compare: '似ていてまぎらわしい単語', snooze: '1か月お休みさせる', snoozed: 'この単語は1か月お休みです', saved: 'ヒントを保存しました', noPhrases: 'この単語を使った例文は見つかりませんでした。自分の言葉で書いたヒントも、同じくらいよく効きます。' },
    streakFirst: '連続記録、スタート！',
    streakLabel: () => '日連続',
    streakTomorrow: 'あしたもレッスンをすれば、記録がのびます',
    goal: '今日の目標', goalDone: '今日の目標、達成！', quests: '今日のクエスト', reward: 'ごほうび', achievement: '新しい勲章！', checkpointDone: 'ユニット完了！',
  },
  quests: {
    title: '今日のクエスト', sub: (t) => `残り${t}`, finished: 'クエスト達成！', all: '3つすべて終えると、勲章「有言実行」に近づきます',
    names: {
      xp: (n) => `${n}XPを獲得する`, due: (n) => `復習どきの単語を${words(n)}思い出す`, accuracy: () => '正解率90%以上でレッスンを終える',
      add: (n) => `新しい単語を${words(n)}追加する`, typing: (n) => `書く問題で${times(n)}正解する`, listening: (n) => `音だけで${words(n)}聞き取る`,
      combo: (n) => `${n}問連続で正解する`, lessons: (n) => `レッスンを${times(n)}終える`, learn: (n) => `新しい単語${words(n)}と出会う`,
    },
    why: {
      xp: '月に一度のがんばりより、毎日少しずつ', due: 'ちょうどよい日に思い出すと、記憶が強くなります', accuracy: 'あせらず、じっくり思い出して',
      add: 'レッスンにも新しい材料が必要です', typing: '書くのは大変ですが、そのぶん残ります', listening: '耳も一緒に勉強中',
      combo: '一問ずつ、落ち着いて', lessons: '二度目のレッスンが、一度目の仕上げになります', learn: '新しい単語が出番を待っています',
    },
    hm: (h, m) => (h ? `${h}時間${m}分` : `${m}分`), achievements: '勲章',
  },
  ach: {
    bestStreak: ['雨の日も風の日も', (n) => `${days(n)}連続で学ぶ`],
    learned: ['分厚い辞書', (n) => `${words(n)}を「定着」まで育てる`],
    added: ['かばん満杯', (n) => `単語を${words(n)}追加する`],
    perfect: ['赤えんぴついらず', (n) => `ミスなしのレッスンを${times(n)}達成する`],
    typed: ['筆まめ', (n) => `書く問題で${times(n)}正解する`],
    listened: ['地獄耳', (n) => `音だけで${words(n)}聞き取る`],
    rescued: ['感動の再会', (n) => `一度忘れた単語を${words(n)}思い出す`],
    sprints: ['韋駄天', (n) => `早解きを${times(n)}終える`],
    questDays: ['有言実行', (n) => `その日のクエストをすべて終える（合計${days(n)}）`],
    courses: ['ことばの旅人', (n) => `${count(n, '言語')}を学ぶ（それぞれ5語以上と出会う）`],
  },
  achLevel: (a, b) => `${b}段中${a}段`, achMax: 'すべての段を制覇しました',
  shop: {
    window: '今週の目玉', windowLeft: (n) => `あと${days(n)}で入れ替え`, sets: { detective: '探偵', pirate: '海賊', wizard: '魔法使い' }, seasons: { winter: '冬もの', spring: '春もの', summer: '夏もの', autumn: '秋もの' },
    rooms: '部屋', roomsText: '道のりの途中で、部屋の主が出迎えてくれます', home: '在宅中', bargain: '今週はお安く', roomNames: { dog: 'ボーロの仕分け室', cat: 'スミの読書室', fox: 'おコンの市場', hedgehog: 'ポソのスタジオ' },
    title: 'おコンの屋台', freeze: '連続記録フリーズ', freezeText: '1日休んでしまったとき、自動で記録を守ります。持てるのは2個まで。', have: (n, m) => `手持ち${n}個（最大${m}個）`,
    full: '満タンです', outfits: '着せかえ', outfitsText: '買ったものは、4匹の誰にでも着せられます', buy: '買う', wear: '着ける', off: '外す', owned: '購入済み',
    items: { bow: '蝶ネクタイ', scarf: 'マフラー', shades: 'サングラス', party: 'パーティーハット', flower: 'ひなぎく', beanie: 'ポンポン帽子', medal: 'メダル', crown: '王冠', deerstalker: '探偵帽', monocle: '片めがね', tie: 'ネクタイ', tricorn: '海賊帽', patch: '眼帯', compass: '羅針盤', wizard: '魔法使いの帽子', stars: '星めがね', cloak: 'マント', earmuffs: '耳あて', lights: '電飾', wreath: '花かんむり', ladybird: 'てんとう虫', straw: '麦わら帽子', hearts: 'ハートめがね', leaves: '葉っぱの冠', acorn: 'どんぐり' },
    how: 'ボタンの集め方', howText: '服のボタンは、今日の目標、クエスト、道のりの宝箱、勲章でもらえます。', need: (n) => `${buttons(n)}不足`,
  },
  me: {
    album: '物語', albumText: 'ユニットを終えるたびに、新しい場面が開きます', albumNext: (n) => `この先にあと${count(n, '場面')}`, sceneNew: '新しい場面',
    friend: 'ふたりの連続記録', friendText: '友だちをひとり誘えます。ふたりともレッスンをした日が記録になります。', friendInvite: '友だちを誘う', friendMessage: 'Wordtailsでふたりの連続記録を始めよう！ふたりともレッスンをした日が記録になるよ。', friendDone: (n) => `${n}さんは今日のレッスン済み`, friendWaits: (n) => `${n}さんは今日のレッスンがまだです`, friendLeave: 'やめる', friendLeaveTitle: 'ふたりの連続記録をやめますか？', friendLeaveText: 'ふたりとも、この記録が終わります。自分だけの連続記録は残ります。', friendDays: () => '日連続、ふたりで',
    title: 'マイページ', streakDays: () => '日連続', best: '最長記録', xp: '合計XP', learned: () => '語が定着', stats: '数字で見る', week: 'ここ数週間', legendDone: 'レッスン', legendFrozen: 'フリーズ',
    weekdays: ['月', '火', '水', '木', '金', '土', '日'], settings: '設定', team: '仲間たち', accuracy: '正解率',
  },
  settings: {
    title: '設定', lang: 'アプリの言語', theme: 'テーマ', themes: { auto: 'Telegramと同じ', light: 'ライト', dark: 'ダーク' }, goal: '今日の目標',
    sound: '効果音', soundText: '正解・不正解のときに鳴る音', listening: '聞き取り問題', listeningText: 'イヤホンなしで学ぶことが多いなら、オフにしてください',
    reminder: 'リマインダー', reminderText: '1日1回まで。今日の目標がまだのときだけ届きます', hour: '時刻', tz: (z) => `タイムゾーン：${z}`,
    exportTitle: '単語を書き出す', exportText: 'ボットがチャットに表を送ります', exportGo: '送る', exportDone: 'チャットに表を送りました',
    needStart: 'ボットのほうから先に話しかけることはできません。ボットとのチャットを開いて、「開始」を押してください。',
  },
  streak: {
    best: (n) => `最長${days(n)}`, repairTitle: '連続記録は取り戻せます', repairText: (n, today) => `${today ? '今日のうち' : 'あしたのうち'}にレッスンを${times(n)}終えると、前の連続記録が戻ります。`,
    backTitle: 'おかえりなさい！', stillKnow: (n, m) => `記憶に残っている単語：${words(m)}中${words(n)}`, waiting: (n) => n === 0 ? 'まだ復習する単語はありません。' : `${words(n)}が復習を待っています。${n <= 8 ? 'レッスン1回で終わります。' : 'やさしいものから始めましょう。'}`, easyLesson: 'まずはやさしいレッスンから', lostShort: (n) => `前回の連続記録：${days(n)}。覚えた単語は、ちゃんと残っています。`,
    title: '連続記録', savedTitle: '連続記録を守りました', lostTitle: '連続記録が終わりました', lost: '前回はここまで続きました。覚えた単語は、ちゃんと残っています。',
    saved: (n) => `フリーズを${count(n, '個')}使いました。連続記録は続いています。`,
    freezes: (n) => `フリーズの残り：${count(n, '個')}`, today: '今日のレッスンは済んでいます', notYet: '今日のレッスンはまだです', goal: (a, b) => `${b}XP中${a}XP` },
  bot: {
    name: 'Wordtails', menu: '学ぶ', open: 'Wordtailsを開く',
    short: '映画や本、会話で出会った単語を、自分のものに。短いレッスンと、しっぽのある4匹の仲間と、途切れさせるのが惜しくなる連続記録。',
    description: 'こんにちは！ここで覚えるのは、誰かが作った単語帳ではなく、自分で見つけた単語です。\n\n映画や本、会話で出会った単語を入れてください。ボーロ、スミ、おコン、ポソが短いゲームに仕立てて、ちょうど忘れかけたころに、もう一度お届けします。\n\n「開始」を押すと、ボーロがご案内します。',
    start: (name) => `${name ? `${name}さん、こんにちは！` : 'こんにちは！'}郵便屋さんのボーロだよ。配るのは、ことば！\n\n映画や本やおしゃべりで見つけたことばを、覚えるまで何度でも届けるね。1日2分でだいじょうぶ。郵便屋さんの帽子にかけて、ほんとだよ！\n\n下のボタンを押してね。かばんの用意はできてるよ！`,
    help: '使い方だよ！\n\n1. アプリを開いて、言語を選んでね。\n2. 単語はこのチャットに送ってくれればOK。「awkward」だけでも、「awkward - 気まずい」でも、長いリストでも！アプリからも入れられるよ。\n3. レッスンは1回2～3分。ことばは、ちょうどいい日にまた届くよ。\n\n今日の目標がまだの日は、夜に1回だけ声をかけに行くね。いらないときは、/remindか設定で止められるよ。\n\nボーロより',
    other: '写真も声も、くんくんはできるんだけど、読むのはまだむり！単語を文字で送ってね。かばんに入れるよ！',
    words: {
      added: (w, tr) => `${says(w, tr)}\n\nかばんに入れたよ！`,
      known: (w, tr) => `${says(w, tr)}\n\nこの子なら、もうかばんの中だよ！`, knownMore: (w, tr) => `${says(w, tr)}\n\nこの子なら、もうかばんの中だよ！新しい訳も荷札に書き足したからね。`,
      corrected: (a, b) => `「${a}」っていうおうちが見つからなくて、よく似た「${b}」に届けたよ。`,
      list: (n, l) => `大きな小包だ！${l}のかばんに${words(n)}入れたよ。`,
      listKnown: (n) => `${n === 1 ? 'この1語は' : `${words(n)}とも`}、もうかばんの中にいたよ。どうりであったかいと思った！`, listNone: '訳が見つからなくて、かばんはからっぽ。「単語 - 訳」の形で送ってね。',
      alsoKnown: (n) => `もうかばんに入っていたことば：${words(n)}。`, noTranslation: (l) => `訳が見つからなかったよ：${l}。「単語 - 訳」の形で送ってね。`,
      pick: (l) => `わあ、ことばがずらり！${l}のかばんには、どれを入れる？もとの文は例文にして、いっしょに包んでおくね。\n\n下から選ぶか、このメッセージに好きな単語で返信してね。`,
      pickOwn: (l) => `わあ、ふだん使ってる言語で、ことばがずらり！どれを訳して${l}のかばんに入れる？\n\n下から選ぶか、このメッセージに好きな単語で返信してね。`,
      whole: 'まるごと全部', more: 'もう1語選ぶ', keep: (w) => `「${w}」のまま`, chooseWord: '別の単語を選ぶか、このメッセージに好きな単語で返信してね。',
      noAnswer: (w) => `「${w}」の訳をもらいに走ったけど、だれも出てこなかった。少ししてからもう一度送るか、「単語 - 訳」の形で送ってね。`,
      sentences: (l) => `こっちは1行にことばがいくつも入ってるよ：\n${l}\n\n1行ずつ送ってくれたら、どれを入れるか選べるよ！`,
      picked: (w, tr) => `${says(w, tr)}\n\n文といっしょに、かばんに入れたよ！`,
      unknown: (w) => `「${w}」、あっちからもこっちからもかいでみたけど、訳が見つからなかったよ。「単語 - 訳」の形で送ってね。`,
      noCourse: '単語はもう、お口にしっかりくわえてるよ！あとは言語を選ぶだけ。アプリを開いてね、1分で終わるよ。', nothing: '新しい単語が見あたらないなあ。単語ひとつでも、「単語 - 訳」でも、長いリストでもいいから送ってね！',
      other: '別の訳', course: '別のコース', remove: 'かばんから削除', undoList: 'この単語をすべて削除', back: '戻る',
      chooseTranslation: '別の訳を選ぶか、このメッセージに自分の訳で返信してね。', chooseCourse: (w) => `「${w}」をどのかばんに移す？`,
      changed: (w, tr) => `${says(w, tr)}\n\n荷札、貼りかえたよ！`, moved: (_w, l, text) => `${l}のかばんに移したよ。\n\n${text}`,
      removed: (w) => `「${w}」をかばんから出したよ。はじめからなかったみたいに、きれいさっぱり！`, undone: (n) => `かばんから${words(n)}出したよ。`, gone: 'それはもう、かばんに入ってないよ。',
      quiz: (w) => `まずは腕だめしに1問！「${w}」の意味は？`, quizRight: (w, tr) => `${says(w, tr)}正解！1語はおうちに着いたよ。残りはアプリで待ってるよ。`,
      quizWrong: (w, tr) => `${says(w, tr)}これで覚えられるね！また届けに来るからね。残りはアプリで待ってるよ。`,
      yes: 'やろう', no: '今はやめとく', linkGone: 'このリンク、もう使えなくなっちゃった。新しいのを送ってもらってね！',
      friendAsk: (n) => `${n ? `${n}さん` : '友だち'}から、ふたりで連続記録をつけようってお誘いだよ！ふたりともレッスンをした日が記録になるんだ。相手に見えるのは、名前と、今日レッスンをしたかどうか。それだけだよ。お手、する？`,
      friendYes: (n) => `できた！${n ? `${n}さんと` : '友だちと'}ふたりの連続記録が始まったよ。マイページで見られるからね。これからは、ふたり分はりきって届けるね！`,
      friendNo: '了解！気が変わるかもしれないから、リンクは2週間使えるよ。', friendSelf: 'これ、自分で作ったリンクだよ！自分と仲良しなのはすてきだけど、この記録はふたりでつけるもの。だれかに送ってみてね。', friendBusy: 'ふたりの連続記録は、ふたりだけのもの。その席はもう埋まってるよ。もし自分の記録がもうあるなら、マイページでやめられるよ。',
      sharedAsk: (n, count, l, sample) => `${n ? `${n}さん` : '友だち'}から、ことばのおすそ分けだよ！${l}の単語が${words(count)}。\n\n${sample}\n\nかばんに入れる？`, sharedYes: '追加する', sharedNo: '小包は玄関に置き配しておいたよ。リンクは2週間使えるからね！',
      failed: 'おっとっと、何もないところで転んじゃった！少ししてから、もう一度送ってね。', slow: 'わわ、速すぎるよ！1分だけ足を休ませて。', full: 'かばんが閉まらない！もう5,000語も入ってるんだ！とっくに覚えた単語は、アプリで削除してね。',
      alreadyLearning: (w) => `「${w}」はもうレッスンに出てるよ。削除するときは、アプリの単語リストからね。`, old: 'いま押したボタン、もう引退してたんだ。単語をもう一度送ってね！',
    },
    week: (lessons, grown, hard) => `日曜便だよ！今週はレッスン${times(lessons)}${grown ? `、強くなった単語${words(grown)}` : ''}。${hard ? `\n\nいちばんの頑固者：${hard.term}（${hard.translation}）。かみつくけど、きっとなつくよ！` : '\n\n本気でかみついてきた単語はゼロ！ぼく、鼻が高いよ！'}\n\n新しい1週間、レッスン1回から始めない？`,
    remindOff: 'わかった、もうノックしないね。また来てほしくなったら、/remindで呼んで。ぼくは近くにいるよ！',
    remindOn: (h) => `まかせて！今日の目標がまだの日は、${h}ごろに寄るね。止めたいときも、同じ/remindだよ。`,
    commands: { start: 'アプリを開く', help: '使い方', remind: 'リマインダーのオン・オフ' },
    go: 'レッスンへ',
    exported: (l) => `${l}のことば、ひとつも落とさず全部持ってきたよ！この表は好きなところで開いてね。行をコピーして、アプリに貼り戻すこともできるよ。\n\nボーロより`,
  },
}
