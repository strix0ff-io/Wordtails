// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { formOnly, pluralizer } from '../../i18n/plural.ts'
import type { Dict } from '../../i18n/types.ts'
import { asPair, asSentence } from '../../text.ts'

// Words that are the same everywhere:
// course = Kurs, unit = Etappe, unit finale = Etappenziel, path = Pfad, lesson = Lektion, review = Wiederholung,
// sprint = Sprint, chest = Truhe, exercise = Aufgabe, quests = Aufträge (Tagesaufträge), awards = Abzeichen.
// streak = der Streak, streak freeze = "Streak auf Eis" in the shop, counted as Eistag, Eistage; freezeText introduces "Eistag".
// buttons = Knöpfe, only those of clothes; what one taps is never called Knopf ("tipp auf …").
// stall = Bude ("Firas Bude", the neighbours have a Stand), wardrobe = Kleiderschrank, the bag = die Tasche.
// strength: Neu, Bekannt, Prägt sich ein, Sitzt, Felsenfest, Auswendig. "Sitzt" is quoted in ach.learned and me.learned.
// memory hint = Eselsbrücke, sure = "Jede Wette!" (quoted by the fox), due = fällig.
// Names: Kringel (a round baked ring), Tinka (hides "Tinte", ink), Fira, Mucks ("keinen Mucks" is not a sound).
// Before "…" stands a no-break space, as German typography wants it.
const p = pluralizer('de')
const form = formOnly('de')
const days = (n: number) => p(n, { one: 'Tag', other: 'Tage' })
/** After "in": "in 5 Tagen". */
const inDays = (n: number) => `in ${p(n, { one: 'Tag', other: 'Tagen' })}`
const words = (n: number) => p(n, { one: 'Wort', other: 'Wörter' })
const buttons = (n: number) => p(n, { one: 'Knopf', other: 'Knöpfe' })
const lessons = (n: number) => p(n, { one: 'Lektion', other: 'Lektionen' })
const answers = (n: number) => p(n, { one: 'richtige Antwort', other: 'richtige Antworten' })
const newWords = (n: number) => p(n, { one: 'neues Wort', other: 'neue Wörter' })
const pair = (a: string, b: string) => asPair(a, b)
const says = (w: string, tr: string) => asSentence(pair(w, tr))

export const ui: Dict = {
  appName: 'Wordtails',
  langName: 'Deutsch',
  names: { dog: 'Kringel', cat: 'Tinka', fox: 'Fira', hedgehog: 'Mucks' },
  roles: { dog: 'Postbote, bringt die Wörter', cat: 'Korrektorin, findet jeden Fehler', fox: 'Chefin der Bude', hedgehog: 'Tontechniker, flüstert nur' },
  days, words, buttons, pair,
  percent: (n) => `${n} %`,
  common: {
    next: 'Weiter', back: 'Zurück', save: 'Speichern', cancel: 'Abbrechen', delete: 'Löschen', close: 'Schließen', done: 'Fertig',
    retry: 'Noch mal versuchen', add: 'Hinzufügen', ok: 'Alles klar', loading: 'Moment …', play: 'Anhören',
  },
  tabs: { path: 'Pfad', words: 'Wörter', quests: 'Aufträge', shop: 'Bude', me: 'Profil' },
  errors: {
    offlineTitle: 'Keine Verbindung', server: 'Da ist etwas schiefgegangen. Versuch es noch mal.', expiredTitle: 'Bitte neu öffnen',
    expired: 'Oh, die App war zu lange offen. Mach sie zu und öffne sie im Chat mit dem Bot noch mal.',
    outsideTitle: 'Öffne mich in Telegram', outside: 'Wordtails läuft nur in Telegram. Geh in den Chat mit dem Bot und öffne es dort, über das Menü neben dem Eingabefeld.',
    slow: 'Zu schnell! Warte eine Minute und versuch es noch mal.', gone: 'Das gibt es hier nicht mehr. Es wurde wohl auf einem anderen Gerät gelöscht.',
    tooMany: 'Auf der Liste stehen schon 5000 Wörter, mehr passen nicht drauf. Lösch die, die du längst kannst.', noBot: 'Öffne zuerst den Chat mit dem Bot und tipp auf „Starten“.', hasFriend: 'Du hast schon einen Streak zu zweit. Steig dort zuerst aus.',
    langFailed: 'Diese Sprache ließ sich nicht laden. Prüf die Verbindung und wähl sie noch mal aus.',
    pending: 'deine lektion ist auf dem handy gespeichert … sobald du wieder online bist, schick ich sie ab',
  },
  export: { word: 'Wort', translation: 'Übersetzung', example: 'Beispiel', level: 'Stufe', next: 'Nächste Wiederholung' },
  onboarding: {
    hello: 'Lern die Wörter, die du wirklich brauchst', helloSub: 'Aus Filmen, Büchern und Gesprächen. Wir helfen dir, sie zu behalten.',
    begin: 'Los geht’s', language: 'Welche Sprache lernen wir?', languageSub: 'Weitere kannst du später hinzufügen',
    search: 'Sprache suchen', goal: 'Wie viel am Tag?', goalSub: 'Das Ziel lässt sich jederzeit in den Einstellungen ändern',
    themesTitle: 'Na, was für Wörter nehmen wir?', themes: { film: 'Aus einem Film', trip: 'Für die Reise', work: 'Für die Arbeit', book: 'Aus einem Buch', own: 'Eigene eintippen' }, themeHint: 'Hak einfach die an, die du willst, nur die kommen dazu!', pickAll: 'Alle', addPicked: (n) => `${words(n)} hinzufügen`,
    trialDone: 'Fünf Wörter in einer Minute!', trialText: 'So läuft das hier. Jetzt kommen deine eigenen dran: die Wörter, die dir gestern begegnet und schon wieder entwischt sind.', trialGo: 'Eigene Wörter hinzufügen',
    few: (n) => `Noch ${words(n)}, dann wird die Lektion spannender`, goalAfter: 'Die erste Lektion ist geschafft. Wie viel am Tag?',
    goalNames: { 10: 'Gemütlich', 20: 'Munter', 30: 'Ernsthaft', 50: 'Mit Feuereifer' },
    goalHint: (xp) => `${xp} XP, ${xp <= 10 ? 'eine Lektion' : xp <= 20 ? 'ein bis zwei Lektionen' : xp <= 30 ? 'zwei Lektionen' : 'drei bis vier Lektionen'}`,
    first: 'Her mit den ersten Wörtern!', firstSub: 'Drei reichen schon für eine Lektion!',
    starter: 'Gerade keine Wörter parat? Nimm fünf zum Probieren',
    startLesson: 'Zur ersten Lektion', later: 'Erst mal ohne Wörter',
    meet: 'Dein Team',
  },
  course: {
    title: 'Meine Kurse', add: 'Neuer Kurs', words, due: (n) => `${n} fällig`,
    base: 'Übersetzungen auf', baseTitle: 'In welche Sprache sollen wir übersetzen?', remove: 'Kurs löschen', removeTitle: (l) => `Kurs „${l}“ löschen?`,
    removeText: (n) => `Da ${n === 1 ? 'hängt' : 'hängen'} ${words(n)} und dein ganzer Fortschritt dran! Falls du’s dir anders überlegst: Einen Monat lang kannst du den Kurs noch zurückholen, direkt hier. Danach ist er endgültig weg.`,
    noAudio: 'Für diese Sprache gibt es keine kostenlose Stimme, deshalb haben die Lektionen keine Höraufgaben.',
    have: 'Lernst du schon', deleted: 'Gelöscht', restore: 'Zurückholen', daysLeft: (n) => `verschwindet ${inDays(n)}`, restored: 'Dein Kurs ist wieder da',
  },
  path: {
    unit: (n) => `Etappe ${n}`, unitEmpty: 'Hier erscheinen die Wörter aus deinen Lektionen', start: 'Los geht’s', open: 'Öffnen',
    nodes: { learn: 'Lektion', review: 'Wiederholung', sprint: 'Sprint', checkpoint: 'Etappenziel', chest: 'Truhe' },
    about: {
      learn: 'Neue Wörter und alles, was fällig ist', review: 'Nur bekannte Wörter, die schwächsten zuerst',
      sprint: 'Wörter gegen die Uhr', checkpoint: 'Die Wörter dieser Etappe, ohne Tipps',
      chest: 'Ein Geschenk, weil du so weit gekommen bist',
    },
    locked: 'Zuerst kommen die Schritte davor', passed: 'Geschafft. Wiederholen kannst du es jederzeit, nur ohne Belohnungen vom Pfad.',
    dueTitle: (n) => p(n, { one: 'Wort ist fällig', other: 'Wörter sind fällig' }),
    dueNone: 'Alles wiederholt', practise: 'Wiederholen', next: 'Weiter auf dem Pfad',
    noWordsTitle: 'Dieser Kurs ist noch leer', noWords: 'Wörter hinzufügen', chestGot: (n) => `+${buttons(n)}`,
    consolidation: 'Zum Festigen', grown: 'Stärker geworden', rename: 'Etappe benennen', renameHint: 'Zum Beispiel: Serie, Urlaub', renameIdeas: ['Serie', 'Urlaub', 'Arbeit', 'Buch'],
    again: 'Wörter wiederholen', go: 'Weiter', resume: (n, m) => `Aufgabe ${n} von ${m}`,
    resumeTitle: 'Deine Lektion wartet', resumeText: (n, m) => `Du warst bei Aufgabe ${n} von ${m}. Der Anfang ist schon geschafft!`, resumeGo: (n) => `Weiter mit Aufgabe ${n}`, resumeDrop: 'Lektion abbrechen', settled: 'Die Antworten aus der abgebrochenen Lektion wurden gewertet', showDone: (n) => `Geschafft: ${p(n, { one: 'Etappe', other: 'Etappen' })}`,
  },
  list: {
    title: 'Wörter', search: 'Suchen', count: words, add: 'Wörter hinzufügen', one: 'Ein Wort', list: 'Als Liste',
    term: (l) => `Wort auf ${l}`, translation: 'Übersetzung', translationHint: 'Mehrere mit Komma trennen',
    example: 'Beispiel', exampleOpt: 'Beispielsatz, wenn du magst', suggest: 'Vorschläge', suggesting: 'Wir schlagen nach …',
    noSuggest: 'Keine Vorschläge, schreib deine eigene Übersetzung', unsure: 'Nur eine Quelle schlägt diese Übersetzung vor. Schau lieber noch mal nach.', loadFailed: 'Die Übersetzung ließ sich nicht laden.',
    ownWord: (w, l) => `„${w}“ ist ein Wort aus deiner eigenen Sprache. Auf ${l}:`, ownNone: (w) => `„${w}“ ist ein Wort aus deiner eigenen Sprache. Schreib oben das Wort, das du lernen willst, und „${w}“ unten als Übersetzung.`, saveNext: 'Hinzufügen und weiter', added: (n) => `Hinzugefügt: ${n}`,
    listHint: 'Pro Zeile ein Eintrag:\nWort - Übersetzung, noch eine', listPlaceholder: (a, b) => `${a}\n${b}`,
    parsed: (n) => `${words(n)} erkannt`, noTr: 'die Übersetzung suchen wir', addN: (n) => `${words(n)} hinzufügen`,
    didYouMean: 'Meintest du', withArticle: 'Mit Artikel:', known: (w, tr) => `Schon im Kurs: ${w}, ${tr}. Noch eine Bedeutung hinzufügen?`, addMeaning: 'Bedeutung hinzufügen',
    phrases: 'Such dir einen Satz als Beispiel aus', phrasesBy: 'Sätze: Tatoeba, CC BY 2.0', phraseBy: (who) => `Satz: Tatoeba${who ? `, ${who}` : ''}`, reading: 'Aussprache', readingHint: 'Wenn du magst', showReading: 'Wie liest man das?',
    soon: (w) => `${w}: kommt in der nächsten Lektion dran`, soonMany: (n) => `${words(n)} hinzugefügt. ${n === 1 ? 'Es kommt' : 'Die ersten kommen'} in der nächsten Lektion dran`, doubt: 'Schau dir die markierten Zeilen an', fix: 'Korrigieren', exampleTr: 'Übersetzung des Beispiels', learnNext: 'Als Nächstes lernen', learnNextOn: 'Kommt in der nächsten Lektion dran',
    failed: (n) => `Für ${words(n)} fehlt die Übersetzung. Trag sie ein, dann kann alles auf die Liste.`,
    merged: (n) => `Schon auf der Liste, Übersetzungen ergänzt: ${words(n)}`,
    alts: 'Zählt auch', altsHint: 'Andere richtige Antworten, mit Komma getrennt', edit: 'Wort bearbeiten', deleteTitle: 'Wort löschen?', deleteText: (w) => `„${w}“ ist dann weg, und dein Fortschritt dazu auch.`,
    needTerm: 'Schreib ein Wort', needTr: 'Mindestens eine Übersetzung muss sein', exists: 'Dieses Wort ist schon im Kurs',
    undo: 'Rückgängig', undone: (n) => `${words(n)} gelöscht`, select: 'Auswählen', selected: (n) => `${n} ausgewählt`, selectAll: 'Alle', deleteMany: (n) => `${words(n)} löschen?`, deleteManyText: 'Der Fortschritt ist dann auch weg, und den kriegst du nicht zurück. Wirklich löschen?', share: 'Teilen', shareMessage: (n, l) => `Ich teile Wörter aus Wordtails: ${words(n)}, ${l}. Einmal tippen, und ${n === 1 ? 'es gehört' : 'sie gehören'} dir.`,
    anyLevel: 'Alle', history: 'Verlauf', asked: (n, r) => `${n}-mal gefragt, davon ${r} richtig`, lapses: (n) => n ? `${n}-mal vergessen` : 'Noch nie vergessen', mistakes: 'Stattdessen geantwortet', addedOn: (d) => `Auf der Liste seit dem ${d}`,
    sort: { recent: 'Neueste', weak: 'Schwächste', az: 'A–Z' },
    strength: ['Neu', 'Bekannt', 'Prägt sich ein', 'Sitzt', 'Felsenfest', 'Auswendig'],
    note: 'Eselsbrücke', snooze: 'Einen Monat Pause', wake: 'Pause beenden', asleep: (n) => `ruht noch ${days(n)}`,
    dueNow: 'jetzt fällig', dueIn: (n) => `wieder ${inDays(n)}`, dueTomorrow: 'wieder morgen', unseen: 'noch in keiner Lektion',
    reviews: (n) => p(n, { one: 'Wiederholung', other: 'Wiederholungen' }),
    emptyTitle: 'Noch kein einziges Wort', showMore: 'Mehr zeigen',
  },
  lesson: {
    prompts: {
      intro: 'Neues Wort', chooseTr: 'Was heißt das?', chooseTerm: 'Wie sagt man das?', trueFalse: 'Stimmt die Übersetzung?',
      match: 'Finde die Paare', tiles: 'Bau das Wort zusammen', typeTerm: 'Schreib es in der Sprache, die du lernst', typeTr: 'Schreib die Übersetzung',
      fix: 'Finde den Fehler und verbessere ihn', listenChoose: 'Was hörst du?', listenType: 'Schreib, was du hörst', gap: 'Setz das Wort in den Satz ein', speed: 'Sei schneller als die Klingel',
    },
    tilesPhrase: 'Bau den Satz zusammen', useKeyboard: 'Mit Tastatur', useLetters: 'Mit Buchstaben', useWords: 'Mit Wörtern', typeIn: (l) => `Schreib es auf ${l}`,
    check: 'Prüfen', goOn: 'Weiter', gotIt: 'Gemerkt', yes: 'Stimmt', no: 'Stimmt nicht', placeholder: 'Deine Antwort',
    right: 'Richtig!', rightShort: ['Klasse!', 'Genau!', 'Weiter so!', 'Das sitzt!'], wrong: 'Nicht ganz', answer: 'Richtig ist:', means: 'Bedeutung:',
    typo: 'Kleiner Tippfehler. So schreibt man es:', accent: 'Achte auf Akzente und Sonderzeichen:', article: 'Vergiss den Artikel nicht:', wrongArticle: 'Richtiges Wort, anderer Artikel:',
    otherWord: 'Das ist ein anderes Wort von deiner Liste. Richtig ist:', dontKnow: 'Weiß nicht mehr', cantListen: 'Kann gerade nicht hören',
    cantListenNote: 'Höraufgaben lassen wir in dieser Lektion weg', retryNote: 'Jetzt noch mal die Fehler', combo: (n) => `${n} in Folge!`,
    knowIt: 'Kenn ich schon', again: 'Noch mal, von einer anderen Seite', remember: 'Das merken wir uns', yourNote: 'Deine Eselsbrücke:',
    fixTap: 'Tipp auf das falsche Wort', fixWrite: 'Wie heißt es richtig?', sure: 'Jede Wette!', unsure: 'Glaub schon', house: (n, m) => `Haus ${n} von ${m}`, onAir: 'Auf Sendung', pot: 'Gewonnene Knöpfe',
    scenario: { route: 'Postrunde', edit: 'Tinkas Korrekturbogen', haggle: 'Feilschen mit Fira', radio: 'Mucks auf Sendung' },
    quitTitle: 'Lektion verlassen?', stay: 'Bleiben', quit: 'Verlassen', speedStart: 'Los', speedInfo: (n, s) => `${words(n)}, ${p(s, { one: 'Sekunde', other: 'Sekunden' })}`,
    speedResult: (a, b) => `${a} von ${b} richtig`, timeUp: 'Die Zeit ist um', keys: 'Buchstaben', space: 'Leerzeichen', erase: 'Löschen', noAudioNow: 'Der Ton ließ sich nicht laden',
    usage: 'Richtig. Vollständig:', form: 'Richtiges Wort. Auf deiner Liste steht:', realWord: 'Das ist ein anderes Wort. Richtig ist:',
    appeal: 'Meine Antwort stimmt auch', appealed: 'Zählt. Ab jetzt auch richtig:',
    quitText: 'Deine Antworten bleiben gespeichert. Bis Mitternacht kannst du an derselben Stelle weitermachen. XP und Streak gibt es, wenn du fertig bist.', quitEmpty: 'Noch keine Antwort, also geht nichts verloren.',
    trueAnswer: 'In Wahrheit heißt es:', pairsMissed: 'Alle gefunden, mit kleinem Fehlgriff',
  },
  result: {
    title: 'Lektion geschafft!', perfect: 'Kein einziger Fehler!', rough: 'Durchgehalten!', xp: 'XP', accuracy: 'Trefferquote', time: 'Zeit',
    parts: { lesson: 'für die Lektion', remembered: 'für rechtzeitig gewusste Wörter', perfect: 'für eine Lektion ohne Fehler', speed: 'fürs Tempo' },
    wordsTitle: 'Deine Wörter sind stärker geworden', wordsTitleRough: 'So geht es deinen Wörtern', fresh: 'neu', back: 'bald wieder da',
    haggle: 'Fira abgeluchst', repaired: 'Dein Streak ist zurück!', repairLeft: (n) => `Noch ${lessons(n)}, dann ist dein Streak zurück`, tired: 'Diese Wörter hast du heute schon wiederholt, sie ruhen sich jetzt aus. Morgen gibt es für sie wieder volle XP.',
    returns: (n) => (n <= 0 ? 'kommt heute wieder' : n === 1 ? 'kommt morgen wieder' : `kommt ${inDays(n)} wieder`), more: 'Noch eine Lektion', home: 'Genug für heute', earned: 'Deine Ausbeute',
    stubborn: { title: (w) => `„${w}“ bleibt einfach nicht hängen`, sub: (n) => `schon ${n}-mal vergessen … versuchen wir’s mal anders?`, example: 'Satz aussuchen', note: 'Eselsbrücke bauen', noteHint: 'Sieht aus wie … Klingt wie … Erinnert an …', compare: 'Nicht verwechseln mit', snooze: 'Einen Monat Pause geben', snoozed: 'Das Wort hat einen Monat frei', saved: 'Die Eselsbrücke steht', noPhrases: 'sätze mit dem wort hab ich keine gefunden … aber eine eselsbrücke hilft auch, denk dir eine aus' },
    streakFirst: 'Dein Streak hat begonnen!',
    streakLabel: (n) => form(n, { one: 'Tag in Folge', other: 'Tage in Folge' }),
    streakTomorrow: 'Morgen noch eine Lektion, und der Streak wächst',
    goal: 'Tagesziel', goalDone: 'Tagesziel erreicht!', quests: 'Tagesaufträge', reward: 'Belohnung', achievement: 'Neues Abzeichen!', checkpointDone: 'Etappe geschafft!',
  },
  quests: {
    title: 'Tagesaufträge', sub: (t) => `noch ${t}`, finished: 'Tagesauftrag erledigt!', all: 'Alle drei zusammen zählen für das Abzeichen „Ehrlicher Handel“',
    names: {
      xp: (n) => `Sammle ${n} XP`, due: (n) => `Erinnere dich rechtzeitig an ${words(n)}`, accuracy: () => 'Schaff eine Lektion mit mindestens 90 % richtigen Antworten',
      add: (n) => `Füge ${newWords(n)} hinzu`, typing: (n) => `Schreib ${answers(n)}`, listening: (n) => `Erkenne ${words(n)} am Klang`,
      combo: (n) => `Antworte ${n}-mal in Folge richtig`, lessons: (n) => `Schaff ${lessons(n)}`, learn: (n) => `Lern ${newWords(n)} kennen`,
    },
    why: {
      xp: 'Lieber jeden Tag ein bisschen als einmal im Monat ganz viel', due: 'Wenn dir ein Wort am richtigen Tag wieder einfällt, bleibt es hängen', accuracy: 'Keine Eile, denk in Ruhe nach',
      add: 'Die Lektionen brauchen Nachschub', typing: 'Schreiben ist schwerer, dafür bleibt mehr hängen', listening: 'Deine Ohren lernen mit',
      combo: 'Bleib dran, eine Antwort nach der anderen', lessons: 'Die zweite Runde festigt die erste', learn: 'Neue Wörter warten, bis sie drankommen',
    },
    hm: (h, m) => (h ? `${h} Std. ${m} Min.` : `${m} Min.`), achievements: 'Abzeichen',
  },
  ach: {
    bestStreak: ['Bei Wind und Wetter', (n) => `Lern ${days(n)} in Folge`],
    learned: ['Dicker Wälzer', (n) => `Bring ${words(n)} auf die Stufe „Sitzt“`],
    added: ['Volle Posttasche', (n) => `Füge ${words(n)} hinzu`],
    perfect: ['Reinschrift', (n) => `Schaff ${lessons(n)} ohne Fehler`],
    typed: ['Ruhige Hand', (n) => `Schreib ${answers(n)}`],
    listened: ['Feines Gehör', (n) => `Erkenne ${words(n)} am Klang`],
    rescued: ['Wiedersehen macht Freude', (n) => `Erinnere dich an ${p(n, { one: 'Wort, das schon vergessen war', other: 'Wörter, die schon vergessen waren' })}`],
    sprints: ['Flinke Pfoten', (n) => `Schaff ${p(n, { one: 'Sprint', other: 'Sprints' })}`],
    questDays: ['Ehrlicher Handel', (n) => `Erledige an ${n === 1 ? '1 Tag' : `${n} Tagen`} alle Tagesaufträge`],
    courses: ['Sprachtalent', (n) => `Lern ${p(n, { one: 'Sprache', other: 'Sprachen' })} (mit ${n === 1 ? '' : 'je '}mindestens fünf bekannten Wörtern)`],
  },
  achLevel: (a, b) => `${a} von ${b}`, achMax: 'Alle Stufen erreicht',
  shop: {
    window: 'Schaufenster der Woche', windowLeft: (n) => `wechselt ${inDays(n)}`, sets: { detective: 'Detektiv', pirate: 'Pirat', wizard: 'Zauberer' }, seasons: { winter: 'Winterliches', spring: 'Frühlingshaftes', summer: 'Sommerliches', autumn: 'Herbstliches' },
    rooms: 'Zimmer', roomsText: 'Wer dort wohnt, begrüßt dich bei sich zu Hause, direkt auf dem Pfad', home: 'Schon eingezogen', bargain: 'diese Woche günstiger', roomNames: { dog: 'Kringels Poststube', cat: 'Tinkas Lesezimmer', fox: 'Firas Marktplatz', hedgehog: 'Studio Mucks' },
    title: 'Firas Bude', freeze: 'Streak auf Eis', freezeText: 'Wenn du einen Tag auslässt, springt von selbst ein Eistag ein, und dein Streak bleibt. Höchstens zwei auf Vorrat.', have: (n, m) => `Du hast ${n} von ${m}`,
    full: 'Vorrat voll', outfits: 'Kleiderschrank', outfitsText: 'Was du kaufst, passt allen vieren', buy: 'Kaufen', wear: 'Anziehen', off: 'Ausziehen', owned: 'Gekauft',
    items: { bow: 'Fliege', scarf: 'Schal', shades: 'Sonnenbrille', party: 'Partyhut', flower: 'Gänseblümchen', beanie: 'Bommelmütze', medal: 'Medaille', crown: 'Krone', deerstalker: 'Detektivmütze', monocle: 'Monokel', tie: 'Krawatte', tricorn: 'Dreispitz', patch: 'Augenklappe', compass: 'Kompass', wizard: 'Zauberhut', stars: 'Sternenbrille', cloak: 'Umhang', earmuffs: 'Ohrenschützer', lights: 'Lichterkette', wreath: 'Blumenkranz', ladybird: 'Marienkäfer', straw: 'Strohhut', hearts: 'Herzchenbrille', leaves: 'Blätterkranz', acorn: 'Eichelanhänger' },
    how: 'Wo gibt es Knöpfe?', howText: 'Für Tagesziele, Aufträge und Abzeichen und aus den Truhen am Pfad.', need: (n) => `${n === 1 ? 'Es fehlt' : 'Es fehlen'} ${buttons(n)}`,
  },
  me: {
    album: 'Die Geschichte', albumText: 'Am Ende jeder Etappe öffnet sich eine neue Szene', albumNext: (n) => `Noch ${p(n, { one: 'Szene', other: 'Szenen' })}`, sceneNew: 'Neue Szene',
    friend: 'Streak zu zweit', friendText: 'Lad jemanden ein. Ein Tag zählt, wenn ihr beide gelernt habt.', friendInvite: 'Jemanden einladen', friendMessage: 'Komm, wir machen in Wordtails einen Streak zu zweit! Ein Tag zählt, wenn wir beide gelernt haben.', friendDone: (n) => `${n}: Lektion für heute geschafft`, friendWaits: (n) => `${n}: heute noch keine Lektion`, friendLeave: 'Aussteigen', friendLeaveTitle: 'Aus dem Streak zu zweit aussteigen?', friendLeaveText: 'Er endet dann für euch beide. Dein eigener Streak bleibt.', friendDays: (n) => form(n, { one: 'Tag zu zweit', other: 'Tage zu zweit' }),
    title: 'Profil', streakDays: (n) => form(n, { one: 'Tag Streak', other: 'Tage Streak' }), best: 'Rekord', xp: 'XP gesamt', learned: (n) => form(n, { one: 'Wort sitzt', other: 'Wörter sitzen' }), stats: 'Statistik', week: 'Die letzten Wochen', legendDone: 'gelernt', legendFrozen: 'Eistag',
    weekdays: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], settings: 'Einstellungen', team: 'Das Team', accuracy: 'Trefferquote',
  },
  settings: {
    title: 'Einstellungen', lang: 'Sprache der App', theme: 'Aussehen', themes: { auto: 'Wie Telegram', light: 'Hell', dark: 'Dunkel' }, goal: 'Tagesziel',
    sound: 'Töne', soundText: 'Signale bei richtigen und falschen Antworten', listening: 'Höraufgaben', listeningText: 'Schalt sie aus, wenn du oft ohne Kopfhörer lernst',
    reminder: 'Erinnerungen', reminderText: 'Höchstens eine am Tag und nur, wenn das Tagesziel noch offen ist', hour: 'Uhrzeit', tz: (z) => `Zeitzone: ${z}`,
    exportTitle: 'Meine Wörter exportieren', exportText: 'Der Bot schickt dir eine Tabelle in den Chat', exportGo: 'Schicken', exportDone: 'Die Tabelle ist im Chat',
    needStart: 'Der Bot kann dir nicht von sich aus schreiben. Öffne den Chat mit dem Bot und tipp auf „Starten“.',
  },
  streak: {
    best: (n) => `Rekord: ${days(n)}`, repairTitle: 'Dein Streak ist noch zu retten', repairText: (n, today) => `Schaff ${today ? 'heute noch' : 'bis einschließlich morgen'} ${lessons(n)}, dann kommt dein alter Streak zurück.`,
    backTitle: 'Schön, dass du wieder da bist!', stillKnow: (n, m) => n === 0 ? `${words(m)} ${m === 1 ? 'braucht' : 'brauchen'} eine Auffrischung` : `Von ${p(m, { one: 'Wort', other: 'Wörtern' })} ${n === 1 ? 'sitzt' : 'sitzen'} noch ${n}`, waiting: (n) => n === 0 ? 'Zu wiederholen gibt es noch nichts.' : `${words(n)} ${n === 1 ? 'wartet' : 'warten'} auf eine Wiederholung. ${n <= 8 ? 'Das ist eine einzige Lektion.' : 'Wir fangen mit den leichtesten an.'}`, easyLesson: 'Leichte Lektion zum Einstieg', lostShort: (n) => `Dein letzter Streak: ${days(n)}. Die Wörter sind alle noch da.`,
    title: 'Streak', savedTitle: 'Streak gerettet', lostTitle: 'Dein Streak ist zu Ende', lost: 'So lange hat er gehalten. Die gelernten Wörter bleiben dir.',
    saved: (n) => `${p(n, { one: 'Eistag', other: 'Eistage' })} verbraucht. Der Streak läuft weiter.`,
    freezes: (n) => p(n, { one: 'Eistag auf Vorrat', other: 'Eistage auf Vorrat' }), today: 'Die Lektion für heute ist geschafft', notYet: 'Heute noch keine Lektion', goal: (a, b) => `${a} von ${b} XP` },
  bot: {
    name: 'Wordtails', menu: 'Lernen', open: 'Wordtails öffnen',
    short: 'Lern deine Wörter aus Filmen, Büchern und Gesprächen: kurze Lektionen, vier tierische Helfer und ein Streak, der bleibt.',
    description: 'Hallo! Hier lernst du keine fremden Listen, sondern deine eigenen Wörter.\n\nFüge ein Wort hinzu, das dir in einem Film, einem Buch oder einem Gespräch begegnet ist. Kringel, Tinka, Fira und Mucks machen ein kurzes Spiel daraus und bringen es genau an dem Tag zurück, an dem du es sonst vergessen würdest.\n\nTipp auf „Starten“, und Kringel zeigt dir alles.',
    start: (name) => `${name ? `Hallo, ${name}!` : 'Hallo!'} Ich bin Kringel, der Postbote.\n\nIst ganz einfach hier: Du schickst mir Wörter, die du lernen willst, und ich erinner dich immer wieder dran, bis du sie kannst. Egal welche, aus ’nem Film, aus ’nem Buch, was du willst.\n\nDie Lektionen sind kurz, nur ein paar Minuten. Tipp unten auf „Wordtails öffnen“, dann zeig ich’s dir!`,
    help: 'Also, so läuft das hier:\n\n1. Du öffnest die App und suchst dir eine Sprache aus.\n2. Du schickst mir Wörter, das geht auch direkt hier: „awkward“, „awkward - unbeholfen“ oder gleich eine ganze Liste.\n3. Du machst Lektionen, die dauern zwei, drei Minuten. Die Wörter kommen später wieder, wenn’s Zeit zum Wiederholen ist.\n\nWenn du dein Tagesziel noch nicht geschafft hast, erinner ich dich dran, aber höchstens einmal am Tag, meistens abends. Wenn’s dich nervt, schalt’s einfach aus, mit /remind oder in den Einstellungen.\n\nKringel',
    other: 'Ups, Bilder und Sprachnachrichten versteh ich noch nicht! Schreib mir das Wort als Text, dann füg ich’s hinzu.',
    words: {
      added: (w, tr) => `${says(w, tr)}\n\nIst in der Tasche!`,
      known: (w, tr) => `${says(w, tr)}\n\nDas hast du schon!`, knownMore: (w, tr) => `${says(w, tr)}\n\nDas hattest du schon, ich hab nur die neue Übersetzung dazugeschrieben!`,
      corrected: (a, b) => `In „${a}“ war wohl ein Tippfehler, ich hab „${b}“ draus gemacht.`,
      list: (n, l) => `Fertig, ${words(n)} ${n === 1 ? 'ist' : 'sind'} drin! Kurs: ${l}.`,
      listKnown: (n) => `Moment, ${n === 1 ? 'das hast du doch' : n === 2 ? 'die hast du doch beide' : `die ${n} hast du doch alle`} schon!`, listNone: 'Hm, ich hab keine einzige Übersetzung gefunden, also hab ich auch nichts hinzugefügt. Schick’s mir so: Wort - Übersetzung.',
      alsoKnown: (n) => `Und ${words(n)} aus der Liste hattest du schon.`, noTranslation: (l) => `Keine Übersetzung gefunden für: ${l}. Schick das noch mal mit Übersetzung, so: Wort - Übersetzung.`,
      pick: (l) => `Oh, das sind ja gleich mehrere Wörter! Welches soll ich nehmen? Den Satz heb ich auch auf, als Beispiel.\n\nTipp unten auf ein Wort oder antworte auf diese Nachricht mit einem eigenen.\n\nKurs: ${l}.`,
      pickOwn: (l) => `Oh, das sind ja gleich mehrere Wörter, und alle in deiner Sprache! Welches soll ich übersetzen und hinzufügen?\n\nTipp unten auf ein Wort oder antworte auf diese Nachricht mit einem eigenen.\n\nKurs: ${l}.`,
      whole: 'Alles zusammen', more: 'Noch ein Wort nehmen', keep: (w) => `Bei „${w}“ bleiben`, chooseWord: 'Welches denn dann? Nimm ein anderes oder antworte auf diese Nachricht mit einem eigenen.',
      noAnswer: (w) => `Mist, „${w}“ konnt ich nicht übersetzen, der Übersetzer antwortet nicht. Schick’s später noch mal oder gleich mit Übersetzung: Wort - Übersetzung.`,
      sentences: (l) => `Moment, da stehen ja mehrere Wörter in einer Zeile:\n${l}\n\nSchick mir die Zeilen einzeln, dann suchen wir aus, was wir nehmen.`,
      picked: (w, tr) => `${says(w, tr)}\n\nIst in der Tasche, und der Satz auch!`,
      unknown: (w) => `Ich hab überall gesucht, aber für „${w}“ find ich keine Übersetzung. Schick’s noch mal mit Übersetzung, so: Wort - Übersetzung.`,
      noCourse: 'Oh, wir haben ja noch gar keine Sprache ausgesucht! Mach die App auf, das dauert nur eine Minute. Und schick mir das danach noch mal, ich hab nämlich nichts gespeichert.', nothing: 'Hm, da seh ich keine neuen Wörter. Schick mir ein Wort, gern mit Übersetzung (so: Wort - Übersetzung), oder eine ganze Liste.',
      other: 'Andere Übersetzung', course: 'Anderer Kurs', remove: 'Entfernen', undoList: 'Diese Wörter entfernen', back: 'Zurück',
      chooseTranslation: 'Welche Übersetzung willst du denn? Nimm eine andere oder antworte auf diese Nachricht mit einer eigenen.', chooseCourse: (w) => `In welchen Kurs soll „${w}“?`,
      changed: (w, tr) => `${says(w, tr)}\n\nSo, geändert!`, moved: (_w, l, text) => `Okay, verschoben! Neuer Kurs: ${l}.\n\n${text}`,
      removed: (w) => `Okay, „${w}“ ist weg.`, undone: (n) => `Gut, ${words(n)} wieder rausgenommen.`, gone: 'Das steht gar nicht mehr auf deiner Liste.',
      quiz: {
        dog: (w) => `Weißt du noch, was „${w}“ heißt?`,
        cat: (w) => `So, kurze Frage. Was heißt „${w}“?`,
        fox: (w) => `Schnell, was heißt „${w}“?`,
        hedgehog: (w) => `und „${w}“ … was war das noch mal?`,
      },
      quizRight: {
        dog: (w, tr) => `${says(w, tr)} Juhu, du weißt es noch! Und, jetzt eine Lektion?`,
        cat: (w, tr) => `${says(w, tr)} Ja, das weißt du. Jetzt noch eine Lektion.`,
        fox: (w, tr) => `${says(w, tr)} Oh, sehr gut! Machen wir gleich eine Lektion?`,
        hedgehog: (w, tr) => `${says(w, tr)} ja, stimmt … magst du eine lektion machen?`,
      },
      quizWrong: {
        dog: (w, tr) => `${says(w, tr)} Macht nix, das kommt in der Lektion noch mal. Machen wir eine?`,
        cat: (w, tr) => `${says(w, tr)} Nicht schlimm, das wiederholen wir in der Lektion.`,
        fox: (w, tr) => `${says(w, tr)} Ach, dann frag ich dich halt später noch mal! Lektion?`,
        hedgehog: (w, tr) => `${says(w, tr)} macht nichts, das merkst du dir noch … vielleicht eine lektion?`,
      },
      yes: 'Na los', no: 'Jetzt nicht', linkGone: 'Oh, der Link geht nicht mehr. Lass dir einen neuen schicken!',
      friendAsk: (n) => `${n || 'Jemand, den du kennst,'} möchte mit dir einen Streak zu zweit machen! Ein Tag zählt, wenn ihr beide gelernt habt. Von dir sieht man da nur den Namen und ob du heute schon eine Lektion gemacht hast, sonst nichts. Bist du dabei?`,
      friendYes: (n) => `Juhu, ${n ? `${n} und du, ihr habt` : 'ihr habt'} jetzt einen Streak zu zweit! Du findest ihn im Profil.`,
      friendNo: 'Okay! Falls du’s dir anders überlegst: Der Link geht noch, bis er zwei Wochen alt ist.', friendSelf: 'Halt, das ist ja dein eigener Link! Für einen Streak zu zweit brauchst du noch jemanden. Schick den Link einfach weiter.', friendBusy: 'Das geht leider nicht: Von euch beiden hat schon jemand einen Streak zu zweit, und mehr als einen kann man nicht haben. Falls du das bist: Aussteigen kannst du im Profil.',
      sharedAsk: (n, count, l, sample) => `${n || 'Jemand, den du kennst,'} teilt ${words(count)} mit dir! Kurs: ${l}.\n\n${sample}\n\nUnd, soll ich ${count === 1 ? 'es' : 'sie'} hinzufügen?`, sharedYes: 'Hinzufügen', sharedNo: 'Okay, dann füg ich nichts hinzu. Falls du’s dir anders überlegst: Der Link geht noch, bis er zwei Wochen alt ist.',
      failed: 'Ups, da ist bei mir was schiefgegangen. Versuch’s später noch mal.', slow: 'Halt, halt, ich komm nicht hinterher! Gib mir eine Minute.', full: 'So, die Tasche geht nicht mehr zu, da sind schon 5000 Wörter drin! Lösch in der App welche, die du längst kannst.',
      alreadyLearning: (w) => `„${w}“ war schon in einer Lektion dran, das kann ich von hier aus nicht löschen. In der App geht das, in deiner Wortliste.`, old: 'Die Auswahl hier ist schon zu alt, die geht nicht mehr. Schick mir das Wort einfach noch mal!',
    },
    week: (done, grown, hard) => `Hallo! So war deine Woche: ${lessons(done)}${grown ? `, und ${words(grown)} kannst du jetzt besser` : ''}!${hard ? `\n\nAm häufigsten vergessen: ${hard.term} (${hard.translation}). Macht nix, das lernen wir noch!` : '\n\nUnd kein richtig schweres Wort dabei, super!'}\n\nMachen wir eine Lektion?`,
    remindOff: 'Okay, ich erinner dich nicht mehr. Falls du’s dir anders überlegst: Schick /remind, dann fang ich wieder an.',
    remindOn: (h) => `Abgemacht! Ich erinner dich gegen ${h} Uhr, wenn dein Tagesziel noch offen ist. Ausschalten geht genauso, mit /remind.`,
    commands: { start: 'App öffnen', help: 'So funktioniert es', remind: 'Erinnerungen ein- oder ausschalten' },
    go: 'Zur Lektion',
    exported: (l) => `${l}: bitte schön, alle deine Wörter! Das ist eine Tabelle, die kannst du überall öffnen. Oder du kopierst die Zeilen wieder in die App, wenn du magst.\n\nKringel`,
  },
}
