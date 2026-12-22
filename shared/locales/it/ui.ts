// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { formOnly, pluralizer } from '../../i18n/plural.ts'
import type { Dict } from '../../i18n/types.ts'
import { asPair, asSentence } from '../../text.ts'

// Names: Tarallo (dog), Macchia (cat), Fira (fox, sounds like "fiera"), Bisbiglio (hedgehog).
// Words that are the same everywhere:
//   course corso · unit unità · path percorso · lesson lezione · review ripasso · sprint sprint (m., does not change)
//   unit finale prova finale · chest forziere · streak serie · streak freeze salvaserie (m., does not change)
//   buttons bottoni (clothes), while a push button is always "pulsante" · stall bottega · wardrobe guardaroba
//   quests missioni · awards traguardi · reward ricompensa · exercise esercizio · daily goal obiettivo del giorno
//   strength: Nuova, Già vista, Si ambienta, Salda, Fortissima, A memoria · the bag la borsa · Start in Telegram «Avvia»
// Names of languages are small in a sentence: "corso di inglese", "in greco" is right for all sixty.
// The user is never an adjective or a participle: "Che bello rivederti!", not "Bentornato!".

const p = pluralizer('it')
const form = formOnly('it')
/** A million takes "di": "1.000.000 di parole". */
const many = (n: number, one: string, other: string) => p(n, { one, other, many: `di ${other}` })
const days = (n: number) => many(n, 'giorno', 'giorni')
const words = (n: number) => many(n, 'parola', 'parole')
const buttons = (n: number) => many(n, 'bottone', 'bottoni')
const lessons = (n: number) => many(n, 'lezione', 'lezioni')
const times = (n: number) => many(n, 'volta', 'volte')
const newWords = (n: number) => many(n, 'parola nuova', 'parole nuove')
const rightAnswers = (n: number) => many(n, 'risposta giusta', 'risposte giuste')
const pair = (a: string, b: string) => asPair(a, b)
const says = (w: string, tr: string) => asSentence(pair(w, tr))
const low = (l: string) => l.toLowerCase()

export const ui: Dict = {
  appName: 'Wordtails',
  langName: 'Italiano',
  names: { dog: 'Tarallo', cat: 'Macchia', fox: 'Fira', hedgehog: 'Bisbiglio' },
  roles: { dog: 'postino, consegna le parole', cat: 'correttrice di bozze, acchiappa errori', fox: 'manda avanti la bottega', hedgehog: 'fonico, parla solo sottovoce' },
  days, words, buttons, pair,
  percent: (n) => `${n}%`,
  common: {
    next: 'Avanti', back: 'Indietro', save: 'Salva', cancel: 'Annulla', delete: 'Elimina', close: 'Chiudi', done: 'Fatto',
    retry: 'Riprova', add: 'Aggiungi', ok: 'Capito', loading: 'Un attimo…', play: 'Ascolta',
  },
  tabs: { path: 'Percorso', words: 'Parole', quests: 'Missioni', shop: 'Bottega', me: 'Profilo' },
  errors: {
    offlineTitle: 'Nessuna connessione', server: 'Qualcosa è andato storto. Riprova.', expiredTitle: "È ora di riaprire l'app",
    expired: "L'app è rimasta aperta a lungo. Chiudila e riaprila dalla chat con il bot.",
    outsideTitle: 'Aprimi su Telegram', outside: 'Wordtails vive dentro Telegram. Aprilo con il pulsante del menu nella chat con il bot.',
    slow: 'Troppo in fretta! Aspetta un minuto e riprova.', gone: "Questo elemento non c'è più: a quanto pare è stato eliminato da un altro dispositivo.",
    tooMany: 'La lista ha già 5000 parole ed è piena. Elimina quelle che sai da una vita.', noBot: 'Prima apri la chat con il bot e premi «Avvia».', hasFriend: 'Hai già una serie a due. Prima esci da quella.',
    langFailed: 'Questa lingua non si è caricata. Controlla la connessione e sceglila di nuovo.',
    pending: 'La lezione è salvata sul telefono. Verrà inviata appena torna la connessione.',
  },
  export: { word: 'parola', translation: 'traduzione', example: 'esempio', level: 'livello', next: 'prossimo ripasso' },
  onboarding: {
    hello: 'Impara le parole che ti servono davvero', helloSub: 'Da film, libri e chiacchiere. A non dimenticarle ti aiutiamo noi.',
    begin: 'Cominciamo', language: 'Che lingua impari?', languageSub: 'Le altre puoi aggiungerle dopo',
    search: 'Cerca una lingua', goal: 'Quanto vuoi studiare al giorno?', goalSub: 'Puoi cambiarlo quando vuoi nelle impostazioni',
    themesTitle: 'Da dove vengono le tue parole?', themes: { film: 'Da un film', trip: 'Da un viaggio', work: 'Dal lavoro', book: 'Da un libro', own: 'Scrivo le mie' }, themeHint: 'Spunta quelle che ti servono, le altre restano fuori', pickAll: 'Tutte', addPicked: (n) => `Aggiungi ${words(n)}`,
    trialDone: 'Cinque parole in un minuto!', trialText: 'Ecco come funziona. Ora tocca alle tue: quelle che hai incontrato ieri e hai già perso per strada.', trialGo: 'Aggiungi le mie parole',
    few: (n) => `Ancora ${words(n)} e la lezione si fa più vivace`, goalAfter: 'La prima lezione è fatta. Quanto vuoi studiare al giorno?',
    goalNames: { 10: 'Con calma', 20: 'Di buon passo', 30: 'Sul serio', 50: 'A tutto vapore' },
    goalHint: (xp) => `${xp} XP, ${xp <= 10 ? 'una lezione' : xp <= 20 ? 'una o due lezioni' : xp <= 30 ? 'due lezioni' : 'tre o quattro lezioni'}`,
    first: 'Aggiungi le prime parole', firstSub: 'Per una lezione ne bastano tre',
    starter: 'Nessuna parola sottomano? Prendine cinque di prova',
    startLesson: 'Vai alla prima lezione', later: 'Salta per ora',
    meet: 'Ecco la tua squadra',
  },
  course: {
    title: 'I miei corsi', add: 'Nuovo corso', words, due: (n) => `${n} da ripassare`,
    base: 'Traduzioni in', baseTitle: 'In che lingua vuoi le traduzioni?', remove: 'Elimina corso', removeTitle: (l) => `Eliminare il corso di ${low(l)}?`,
    removeText: (n) => `Contiene ${words(n)} e tutti i tuoi progressi. Per un mese puoi recuperarlo da qui, poi sparisce per sempre.`,
    noAudio: "Per questa lingua non c'è una voce gratuita, quindi niente esercizi di ascolto nelle lezioni.",
    have: 'Le studi già', deleted: 'Eliminati', restore: 'Recupera', daysLeft: (n) => `sparisce tra ${days(n)}`, restored: 'Corso recuperato',
  },
  path: {
    unit: (n) => `Unità ${n}`, unitEmpty: 'Qui compariranno le parole delle lezioni', start: 'Inizia', open: 'Apri',
    nodes: { learn: 'Lezione', review: 'Ripasso', sprint: 'Sprint', checkpoint: 'Prova finale', chest: 'Forziere' },
    about: {
      learn: 'Parole nuove e quelle da ripassare', review: 'Solo parole già viste, a partire dalle più deboli',
      sprint: 'Parole contro il tempo', checkpoint: "Le parole dell'unità, senza aiuti",
      chest: 'Un regalo per la strada fatta fin qui',
    },
    locked: 'Completa prima i passi precedenti', passed: 'Fatto. Puoi rifarlo, senza le ricompense del percorso.',
    dueTitle: (n) => many(n, 'parola da ripassare', 'parole da ripassare'),
    dueNone: 'Tutto ripassato', practise: 'Ripassa', next: 'Prossima tappa',
    noWordsTitle: 'Questo corso è vuoto', noWords: 'Aggiungi parole', chestGot: (n) => `+${buttons(n)}`,
    consolidation: 'Consolidamento', grown: 'Parole più forti', rename: "Dai un nome all'unità", renameHint: 'Per esempio: Serie TV, Vacanze', renameIdeas: ['Serie TV', 'Vacanze', 'Lavoro', 'Libro'],
    again: 'Ripassa le parole', go: 'Continua', resume: (n, m) => `Esercizio ${n} di ${m}`,
    resumeTitle: 'La tua lezione ti aspetta', resumeText: (n, m) => `Eri all'esercizio ${n} di ${m}. Il più è cominciare, e quello è fatto!`, resumeGo: (n) => `Riprendi dall'esercizio ${n}`, resumeDrop: 'Abbandona questa lezione', settled: 'Le risposte della lezione lasciata a metà valgono lo stesso', showDone: (n) => `Unità completate: ${n}`,
  },
  list: {
    title: 'Parole', search: 'Cerca', count: words, add: 'Aggiungi parole', one: 'Una parola', list: 'Una lista',
    term: (l) => `Parola in ${low(l)}`, translation: 'Traduzione', translationHint: 'Separale con la virgola',
    example: 'Esempio', exampleOpt: "Una frase d'esempio, se ti va", suggest: 'Suggerimenti', suggesting: 'Cerchiamo la traduzione…',
    noSuggest: 'Nessun suggerimento, scrivi la tua traduzione', unsure: 'Solo una fonte propone questa traduzione. Meglio controllarla.', loadFailed: 'La traduzione non si è caricata.',
    ownWord: (w, l) => `«${w}» è nella tua lingua. In ${low(l)} si dice:`, ownNone: (w) => `«${w}» è nella tua lingua. Scrivi qui la parola che vuoi imparare, e questa come traduzione.`, saveNext: 'Aggiungi e continua', added: (n) => `${n === 1 ? 'Aggiunta' : 'Aggiunte'}: ${n}`,
    listHint: "Una per riga:\nparola - traduzione, un'altra", listPlaceholder: (a, b) => `${a}\n${b}`,
    parsed: (n) => `${n === 1 ? 'Trovata' : 'Trovate'}: ${words(n)}`, noTr: 'la traduzione la troviamo noi', addN: (n) => `Aggiungi ${words(n)}`,
    didYouMean: 'Forse volevi dire', withArticle: "Con l'articolo:", known: (w, tr) => `È già nel corso: ${w}, ${tr}. Vuoi aggiungere un altro significato?`, addMeaning: 'Aggiungi il significato',
    phrases: 'Scegli una frase: sarà il tuo esempio', phrasesBy: 'Frasi: Tatoeba, CC BY 2.0', phraseBy: (who) => `Frase: Tatoeba${who ? `, ${who}` : ''}`, reading: 'Come si legge', readingHint: 'Facoltativo', showReading: 'Come si legge?',
    soon: (w) => `${w}: arriva nella prossima lezione`, soonMany: (n) => n === 1 ? 'Parola aggiunta. Arriva nella prossima lezione' : `Aggiunte: ${n}. Le prime arrivano nella prossima lezione`, doubt: 'Controlla le righe evidenziate', fix: 'Correggi', exampleTr: "Traduzione dell'esempio", learnNext: 'Mettila nella prossima lezione', learnNextOn: 'Arriva nella prossima lezione',
    failed: (n) => `Senza traduzione: ${n}. ${n === 1 ? 'Scrivila' : 'Scrivile'} tu e aggiungi di nuovo.`,
    merged: (n) => `Già in lista, traduzioni aggiunte: ${words(n)}`,
    alts: 'Valgono anche', altsHint: 'Altre risposte giuste, separate da virgole', edit: 'Modifica parola', deleteTitle: 'Eliminare la parola?', deleteText: (w) => `«${w}» e i suoi progressi spariranno.`,
    needTerm: 'Scrivi una parola', needTr: 'Serve almeno una traduzione', exists: 'Questa parola è già nel corso',
    undo: 'Annulla', undone: (n) => `${n === 1 ? 'Tolta' : 'Tolte'} dalla lista: ${words(n)}`, select: 'Seleziona', selected: (n) => `${n === 1 ? 'Selezionata' : 'Selezionate'}: ${n}`, selectAll: 'Tutte', deleteMany: (n) => `Eliminare ${words(n)}?`, deleteManyText: 'I progressi spariranno e non si potranno recuperare.', share: 'Condividi', shareMessage: (n, l) => `Dalla mia lista di Wordtails: ${words(n)} in ${low(l)}. Basta un tocco per ${n === 1 ? 'aggiungerla' : 'aggiungerle'}.`,
    anyLevel: 'Tutte', history: 'Storia della parola', asked: (n, r) => `Chiesta ${times(n)}, risposte giuste: ${r}`, lapses: (n) => n ? `Dimenticata ${times(n)}` : 'Mai dimenticata', mistakes: 'Al suo posto hai risposto', addedOn: (d) => `Aggiunta: ${d}`,
    sort: { recent: 'Recenti', weak: 'Deboli', az: 'A–Z' },
    strength: ['Nuova', 'Già vista', 'Si ambienta', 'Salda', 'Fortissima', 'A memoria'],
    note: 'Trucco per ricordarla', snooze: 'Rimanda di un mese', wake: 'Rimettila nelle lezioni', asleep: (n) => `riposa ancora ${days(n)}`,
    dueNow: 'da ripassare', dueIn: (n) => `ripasso tra ${days(n)}`, dueTomorrow: 'ripasso domani', unseen: 'non ancora vista a lezione',
    reviews: (n) => many(n, 'ripasso', 'ripassi'),
    emptyTitle: 'Ancora nessuna parola', showMore: 'Mostra altre',
  },
  lesson: {
    prompts: {
      intro: 'Parola nuova', chooseTr: 'Che cosa significa?', chooseTerm: 'Come si dice?', trueFalse: 'Giusto o sbagliato?',
      match: 'Trova le coppie', tiles: 'Componi la parola', typeTerm: 'Scrivi nella lingua che studi', typeTr: 'Scrivi la traduzione',
      fix: "Trova l'errore e correggilo", listenChoose: 'Che cosa senti?', listenType: 'Scrivi quello che senti', gap: 'Completa la frase', speed: 'Rispondi prima che suoni la campanella',
    },
    tilesPhrase: 'Componi la frase', useKeyboard: 'Usa la tastiera', useLetters: 'Usa le lettere', useWords: 'Usa le parole', typeIn: (l) => `Scrivi in ${low(l)}`,
    check: 'Controlla', goOn: 'Continua', gotIt: 'Capito', yes: 'Giusto', no: 'Sbagliato', placeholder: 'La tua risposta',
    right: 'Giusto!', rightShort: ['Ottimo!', 'Perfetto!', 'Così si fa!', 'Esatto!'], wrong: 'Non proprio', answer: 'Risposta giusta:', means: 'Significato:',
    typo: "C'è un errore di battitura. Si scrive:", accent: 'Occhio agli accenti:', article: "Non dimenticare l'articolo:", wrongArticle: "Parola giusta, l'articolo è un altro:",
    otherWord: "È un'altra parola della tua lista. Quella giusta:", dontKnow: 'Non ricordo', cantListen: 'Ora non posso ascoltare',
    cantListenNote: "In questa lezione saltiamo l'ascolto", retryNote: 'Rivediamo gli errori', combo: (n) => `${n} di fila!`,
    knowIt: 'La so già', again: 'Ancora una volta, in un altro modo', remember: 'Fissiamola nella memoria', yourNote: 'Il tuo trucco:',
    fixTap: 'Tocca la parola sbagliata', fixWrite: 'Come dovrebbe essere?', sure: 'Scommetto!', unsure: 'Mi pare', house: (n, m) => `Casa ${n} di ${m}`, onAir: 'In onda', pot: 'Bottoni vinti',
    scenario: { route: 'Giro di consegne', edit: 'Le bozze di Macchia', haggle: 'Trattativa con Fira', radio: 'In onda con Bisbiglio' },
    quitTitle: 'Uscire dalla lezione?', stay: 'Resta', quit: 'Esci', speedStart: 'Via!', speedInfo: (n, s) => `${words(n)}, ${many(s, 'secondo', 'secondi')}`,
    speedResult: (a, b) => `Giuste: ${a} su ${b}`, timeUp: 'Tempo scaduto', keys: 'Lettere', space: 'spazio', erase: 'Cancella', noAudioNow: "L'audio non si è caricato",
    usage: 'Giusto. Per intero:', form: 'Parola giusta. Nella tua lista è scritta:', realWord: "Questa è un'altra parola. Quella giusta:",
    appeal: 'Anche la mia risposta è giusta', appealed: 'Accettata. Ora vale anche:',
    quitText: 'Le risposte restano salvate. Fino a mezzanotte puoi riprendere la lezione da qui; XP e serie arrivano quando la finisci.', quitEmpty: 'Ancora nessuna risposta, quindi non perdi niente.',
    trueAnswer: 'In realtà vuol dire:', pairsMissed: 'Tutte abbinate, con un piccolo inciampo',
  },
  result: {
    title: 'Lezione finita!', perfect: 'Neanche un errore!', rough: "Ce l'hai fatta!", xp: 'XP', accuracy: 'Precisione', time: 'Tempo',
    parts: { lesson: 'per la lezione', remembered: 'per le parole ricordate al momento giusto', perfect: 'per la lezione senza errori', speed: 'per la velocità' },
    wordsTitle: 'Le tue parole sono più forti', wordsTitleRough: 'Come stanno le tue parole', fresh: 'nuova', back: 'da rivedere presto',
    haggle: 'Bottoni vinti a Fira', repaired: 'Hai recuperato la serie!', repairLeft: (n) => `Ancora ${lessons(n)} per recuperare la serie`, tired: 'Queste parole le hai già ripassate oggi: lasciale riposare. Domani danno di nuovo tutti gli XP.',
    returns: (n) => (n <= 0 ? 'torna oggi' : n === 1 ? 'torna domani' : `torna tra ${days(n)}`), more: "Un'altra lezione", home: 'Per oggi basta', earned: 'Hai guadagnato',
    stubborn: { title: (w) => `«${w}» si nasconde`, sub: (n) => `Dimenticata ${times(n)}. Proviamo in un altro modo?`, example: 'Scegli una frase', note: 'Inventa un trucco', noteHint: 'Somiglia a… Suona come… Mi ricorda…', compare: 'Da non confondere con', snooze: 'Rimandala di un mese', snoozed: 'La parola si prende un mese di ferie', saved: 'Trucco salvato', noPhrases: 'Nessuna frase con questa parola. Un trucco inventato da te funziona altrettanto bene.' },
    streakFirst: 'La tua serie è cominciata!',
    streakLabel: (n) => form(n, { one: 'giorno di fila', other: 'giorni di fila' }),
    streakTomorrow: "Domani un'altra lezione e la serie cresce",
    goal: 'Obiettivo del giorno', goalDone: 'Obiettivo del giorno raggiunto!', quests: 'Missioni del giorno', reward: 'Ricompensa', achievement: 'Nuovo traguardo!', checkpointDone: 'Unità completata!',
  },
  quests: {
    title: 'Missioni del giorno', sub: (t) => `ancora ${t}`, finished: 'Missione compiuta!', all: 'Tutte e tre insieme contano per il traguardo «Affare fatto»',
    names: {
      xp: (n) => `Guadagna ${n} XP`, due: (n) => `Ricorda ${words(n)} al momento giusto`, accuracy: () => 'Finisci una lezione con almeno il 90% di precisione',
      add: (n) => `Aggiungi ${newWords(n)}`, typing: (n) => `Scrivi ${rightAnswers(n)}`, listening: (n) => `Riconosci a orecchio ${words(n)}`,
      combo: (n) => `Dai ${rightAnswers(n)} di fila`, lessons: (n) => `Finisci ${lessons(n)}`, learn: (n) => `Scopri ${newWords(n)}`,
    },
    why: {
      xp: 'Meglio poco ogni giorno che tanto una volta al mese', due: 'Ripescata nel giorno giusto, una parola si rafforza', accuracy: 'Senza fretta, basta ricordare',
      add: 'Le lezioni hanno bisogno di provviste fresche', typing: 'Scrivere è più difficile, ma quello che scrivi resta impresso', listening: "Anche l'orecchio impara",
      combo: 'Concentrati, una risposta alla volta', lessons: 'Il secondo giro fissa il primo', learn: 'Le parole nuove aspettano il loro turno',
    },
    hm: (h, m) => (h ? `${h} h ${m} min` : `${m} min`), achievements: 'Traguardi',
  },
  ach: {
    bestStreak: ['Né pioggia né vento', (n) => `Studia per ${days(n)} di fila`],
    learned: ['Dizionario cicciotto', (n) => `Porta ${words(n)} al livello «Salda»`],
    added: ['Borsa piena', (n) => `Aggiungi ${words(n)}`],
    perfect: ['Bella copia', (n) => `Finisci ${lessons(n)} senza errori`],
    typed: ['Mano ferma', (n) => `Scrivi ${rightAnswers(n)}`],
    listened: ['Orecchio fino', (n) => `Riconosci a orecchio ${words(n)}`],
    rescued: ['Chi si rivede', (n) => `Ricorda ${many(n, 'parola che avevi dimenticato', 'parole che avevi dimenticato')}`],
    sprints: ['Zampe veloci', (n) => `Finisci ${many(n, 'sprint', 'sprint')}`],
    questDays: ['Affare fatto', (n) => `Completa tutte le missioni del giorno ${times(n)}`],
    courses: ['Poliglotta', (n) => `Studia ${many(n, 'lingua', 'lingue')} (almeno cinque parole già viste${n === 1 ? '' : ' per ognuna'})`],
  },
  achLevel: (a, b) => `${a} di ${b}`, achMax: 'Tutti i livelli raggiunti',
  shop: {
    window: 'Vetrina della settimana', windowLeft: (n) => `cambia tra ${days(n)}`, sets: { detective: 'Detective', pirate: 'Pirata', wizard: 'Mago' }, seasons: { winter: "Per l'inverno", spring: 'Per la primavera', summer: "Per l'estate", autumn: "Per l'autunno" },
    rooms: 'Stanze', roomsText: 'Chi ci abita ti aspetterà a casa sua, lungo il percorso', home: 'Già a casa', bargain: 'in sconto questa settimana', roomNames: { dog: "L'ufficio postale di Tarallo", cat: 'La sala di lettura di Macchia', fox: 'La piazza del mercato di Fira', hedgehog: 'Lo studio di Bisbiglio' },
    title: 'La bottega di Fira', freeze: 'Salvaserie', freezeText: 'Scatta da solo se salti un giorno. Puoi tenerne fino a due.', have: (n, m) => `Ne hai ${n} su ${m}`,
    full: 'Scorta piena', outfits: 'Guardaroba', outfitsText: 'Quello che compri va bene a tutti e quattro', buy: 'Compra', wear: 'Indossa', off: 'Togli', owned: "Ce l'hai",
    items: { bow: 'Papillon', scarf: 'Sciarpa', shades: 'Occhiali da sole', party: 'Cappellino da festa', flower: 'Margherita', beanie: 'Berretto col pompon', medal: 'Medaglia', crown: 'Corona', deerstalker: 'Cappello da detective', monocle: 'Monocolo', tie: 'Cravatta', tricorn: 'Tricorno', patch: "Benda sull'occhio", compass: 'Bussola', wizard: 'Cappello da mago', stars: 'Occhiali a stelle', cloak: 'Mantello', earmuffs: 'Paraorecchie', lights: 'Lucine', wreath: 'Coroncina di fiori', ladybird: 'Coccinella', straw: 'Cappello di paglia', hearts: 'Occhiali a cuori', leaves: 'Coroncina di foglie', acorn: 'Ghianda' },
    how: 'Come guadagnare bottoni', howText: "Con l'obiettivo del giorno, le missioni, i forzieri sul percorso e i traguardi.", need: (n) => `${n === 1 ? 'Manca' : 'Mancano'} ${buttons(n)}`,
  },
  me: {
    album: 'La storia', albumText: 'Una nuova scena si apre alla fine di ogni unità', albumNext: (n) => `Ancora ${many(n, 'scena', 'scene')} da scoprire`, sceneNew: 'Nuova scena',
    friend: 'Serie a due', friendText: 'Invita una persona. Il giorno vale se fate almeno una lezione a testa.', friendInvite: 'Invita qualcuno', friendMessage: 'Impariamo parole insieme su Wordtails? Teniamo una serie di giorni in due! Il giorno vale se facciamo almeno una lezione a testa.', friendDone: (n) => `${n}: oggi lezione fatta`, friendWaits: (n) => `${n}: oggi ancora nessuna lezione`, friendLeave: 'Esci', friendLeaveTitle: 'Uscire dalla serie a due?', friendLeaveText: 'Finisce per te e per chi la fa con te. La tua serie personale resta.', friendDays: (n) => form(n, { one: 'giorno insieme', other: 'giorni insieme' }),
    title: 'Profilo', streakDays: (n) => form(n, { one: 'giorno di serie', other: 'giorni di serie' }), best: 'record', xp: 'XP totali', learned: (n) => form(n, { one: 'parola salda', other: 'parole salde' }), stats: 'Statistiche', week: 'Ultime settimane', legendDone: 'lezione', legendFrozen: 'salvaserie',
    weekdays: ['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'], settings: 'Impostazioni', team: 'La squadra', accuracy: 'precisione',
  },
  settings: {
    title: 'Impostazioni', lang: "Lingua dell'app", theme: 'Tema', themes: { auto: 'Come Telegram', light: 'Chiaro', dark: 'Scuro' }, goal: 'Obiettivo del giorno',
    sound: 'Suoni', soundText: 'Segnali per risposte giuste e sbagliate', listening: 'Esercizi di ascolto', listeningText: 'Disattivali se studi spesso senza cuffie',
    reminder: 'Promemoria', reminderText: "Al massimo uno al giorno, e solo se l'obiettivo non è raggiunto", hour: 'Orario', tz: (z) => `Fuso orario: ${z}`,
    exportTitle: 'Esporta le mie parole', exportText: 'Il bot manda una tabella nella chat', exportGo: 'Invia', exportDone: 'La tabella è nella chat',
    needStart: 'Il bot non può scrivere per primo. Apri la chat con il bot e premi «Avvia».',
  },
  streak: {
    best: (n) => `record: ${days(n)}`, repairTitle: 'Puoi recuperare la serie', repairText: (n, today) => `Finisci ${lessons(n)} entro la fine di ${today ? 'oggi' : 'domani'} per recuperare la serie di prima.`,
    backTitle: 'Che bello rivederti!', stillKnow: (n, m) => `Ricordi ancora ${words(n)} su ${m}`, waiting: (n) => n === 0 ? "Per ora non c'è niente da ripassare." : `${words(n)} ${n === 1 ? 'aspetta' : 'aspettano'} un ripasso. ${n <= 8 ? 'Basta una lezione.' : 'Cominciamo dalle più facili.'}`, easyLesson: 'Una lezione facile per cominciare', lostShort: (n) => `L'ultima serie: ${days(n)}. Le parole restano tue.`,
    title: 'Serie', savedTitle: 'Serie salva', lostTitle: 'La serie è finita', lost: 'Ecco quanto è durata la tua serie. Le parole che hai imparato restano tue.',
    saved: (n) => `${many(n, 'salvaserie usato', 'salvaserie usati')}. La serie continua.`,
    freezes: (n) => many(n, 'salvaserie di scorta', 'salvaserie di scorta'), today: 'La lezione di oggi è fatta', notYet: 'Oggi ancora nessuna lezione', goal: (a, b) => `${a} XP su ${b}` },
  bot: {
    name: 'Wordtails', menu: 'Impara', open: 'Apri Wordtails',
    short: 'Impara parole tue, da film, libri e chiacchiere. Lezioni brevi, quattro amici con la coda, giorni di fila da difendere.',
    description: 'Ciao! Qui non si studiano le liste degli altri, ma le tue parole.\n\nAggiungi una parola che hai incontrato in un film, in un libro o in una chiacchierata. Tarallo, Macchia, Fira e Bisbiglio ne fanno un gioco breve e te la riportano il giorno in cui cominceresti a dimenticarla.\n\nPremi «Avvia» e Tarallo ti mostra tutto.',
    start: (name) => `${name ? `Ciao, ${name}!` : 'Ciao!'} Sono Tarallo, il postino. Consegno parole!\n\nTu le trovi nei film, nei libri e nelle chiacchiere, e io te le riporto finché non ti restano in testa. Due minuti al giorno, parola di postino!\n\nPremi il pulsante, la borsa è già pronta!`,
    help: "Come funziona:\n\n1. Apri l'app e scegli una lingua.\n2. Manda le parole qui in chat: «awkward», «awkward - goffo» o una lista intera. Si può fare anche nell'app.\n3. Gioca: una lezione dura due o tre minuti, e le parole tornano il giorno giusto.\n\nSe l'obiettivo del giorno non è raggiunto, la sera passo con un solo promemoria. Si disattiva con /remind o nelle impostazioni.\n\nTarallo",
    other: 'Foto e vocali li so annusare, ma leggerli ancora no! Scrivimi la parola e la metto nella borsa.',
    words: {
      added: (w, tr) => `${says(w, tr)}\n\nNella borsa!`,
      known: (w, tr) => `${says(w, tr)}\n\nViaggia già con noi!`, knownMore: (w, tr) => `${says(w, tr)}\n\nViaggia già con noi! Sull'etichetta ho aggiunto il nuovo significato.`,
      corrected: (a, b) => `Al civico «${a}» non abita nessuno: ho consegnato a «${b}».`,
      list: (n, l) => `Che bella consegna! Nella borsa di ${low(l)}: ${words(n)} in più.`,
      listKnown: (n) => `Tutto già a bordo: ${words(n)}. Ecco perché la borsa pesava tanto!`, listNone: 'Non ho trovato traduzioni e la borsa è vuota. Manda così: parola - traduzione.',
      alsoKnown: (n) => `Vecchie conoscenze: ${n}.`, noTranslation: (l) => `Senza traduzione: ${l}. Mandale così: parola - traduzione.`,
      pick: (l) => `Quante parole tutte in fila! Quale metto nella borsa di ${low(l)}? La frase la aggiungo come esempio.\n\nPremi un pulsante, oppure rispondi a questo messaggio con una parola tua.`,
      pickOwn: (l) => `Quante parole in fila, e nella tua lingua! Quale traduco per la borsa di ${low(l)}?\n\nPremi un pulsante, oppure rispondi a questo messaggio con una parola tua.`,
      whole: 'Tutta la frase', more: "Prendi un'altra parola", keep: (w) => `Tieni «${w}»`, chooseWord: "Scegli un'altra parola, oppure rispondi a questo messaggio con la tua.",
      noAnswer: (w) => `Sono corso a prendere la traduzione di «${w}», ma non ha aperto nessuno. Rimandamela tra un po', o già con la traduzione: parola - traduzione.`,
      sentences: (l) => `E in queste righe c'è più di una parola:\n${l}\n\nMandamele una alla volta e scegliamo cosa prendere!`,
      picked: (w, tr) => `${says(w, tr)}\n\nNella borsa, insieme alla sua frase!`,
      unknown: (w) => `Ho annusato «${w}» da tutte le parti, ma la traduzione non l'ho trovata. Manda così: parola - traduzione.`,
      noCourse: "La parola ce l'ho già tra i denti! Manca solo la lingua: apri l'app e scegline una, ci vuole un minuto.", nothing: 'Parole nuove qui non ne vedo. Manda una parola, una coppia «parola - traduzione» o una lista intera!',
      other: 'Altra traduzione', course: 'Altro corso', remove: 'Togli', undoList: 'Togli queste parole', back: 'Indietro',
      chooseTranslation: "Scegline un'altra, oppure rispondi a questo messaggio con la tua.", chooseCourse: (w) => `In quale borsa sposto «${w}»?`,
      changed: (w, tr) => `${says(w, tr)}\n\nEtichetta nuova, appena incollata!`, moved: (_w, l, text) => `Trasloco fatto, nuova borsa: ${low(l)}.\n\n${text}`,
      removed: (w) => `«${w}» è fuori dalla borsa. Mai vista, mai sentita!`, undone: (n) => `Fuori dalla borsa: ${words(n)}.`, gone: "Nella borsa non c'è più.",
      quiz: (w) => `Intanto, una parola per scaldarci. Che cosa significa «${w}»?`, quizRight: (w, tr) => `${says(w, tr)} Giusto! Una parola è a casa, le altre aspettano nell'app.`,
      quizWrong: (w, tr) => `${says(w, tr)} Adesso lo sappiamo! Te la riporto, e intanto le altre aspettano nell'app.`,
      yes: 'Ci sto', no: 'Non ora', linkGone: 'Questo link non funziona più. Fattene mandare uno nuovo!',
      friendAsk: (n) => `${n || 'Qualcuno che conosci'} vuole imparare parole con te e tenere una serie di giorni in due! Il giorno vale se fate almeno una lezione a testa. Chi ti invita vedrà il tuo nome e se oggi hai fatto una lezione. Nient'altro. Qua la zampa?`,
      friendYes: (n) => `Fatto! Ora hai una serie a due${n ? ` con ${n}` : ''}. La trovi nel profilo. Da oggi porto una borsa sola per due!`,
      friendNo: 'Va bene! Il link resta valido due settimane, non si sa mai.', friendSelf: "Ma questo è il tuo link! Volersi bene è importante, però per una serie a due serve un'altra persona. Mandalo a qualcuno!", friendBusy: 'Una serie a due ha solo due posti, e sono già presi. Se ne hai già una tua, puoi uscirne dal profilo.',
      sharedAsk: (n, count, l, sample) => `${n || 'Qualcuno che conosci'} condivide le sue parole! Nel pacco: ${words(count)} in ${low(l)}.\n\n${sample}\n\nLo mettiamo nella borsa?`, sharedYes: 'Aggiungi', sharedNo: 'Ho lasciato il pacco davanti alla porta. Il link vale due settimane!',
      failed: "Ops, sono inciampato nelle mie stesse zampe! Rimandamelo tra un po'.", slow: 'Ehi, non così in fretta! Un minuto, che le mie zampe riprendono fiato.', full: "La borsa non si chiude: ci sono già 5000 parole! Nell'app togli quelle che ormai ti abitano in testa.",
      alreadyLearning: (w) => `«${w}» è già passata da una lezione. Puoi toglierla dalla lista delle parole, nell'app.`, old: 'Questo pulsante è andato in pensione. Rimandami la parola!',
    },
    week: (n, grown, hard) => `Posta della domenica! Questa settimana: ${lessons(n)}${grown ? `, ${many(grown, 'parola più forte', 'parole più forti')}` : ''}.${hard ? `\n\nLa più testarda: ${hard.term} (${hard.translation}). Morde, ma la addomestichiamo!` : '\n\nNessuna parola ha morso sul serio. Che orgoglio!'}\n\nInauguriamo la settimana nuova con una lezione?`,
    remindOff: 'Va bene, non busso più. Con /remind i promemoria tornano. Io resto nei paraggi!',
    remindOn: (h) => `Siamo intesi! Se l'obiettivo del giorno non è raggiunto, passo verso le ${h}. Per disattivare i promemoria basta di nuovo /remind.`,
    commands: { start: "Apri l'app", help: 'Come funziona', remind: 'Attiva o disattiva i promemoria' },
    go: 'Vai alla lezione',
    exported: (l) => `${l}: le parole ci sono tutte, per strada non ne è caduta nemmeno una! La tabella si apre dove vuoi, e le sue righe si possono incollare di nuovo nell'app.\n\nTarallo`,
  },
}
