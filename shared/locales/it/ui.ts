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
//   strength: Nuova, Già vista, Si ambienta, Salda, Fortissima, A memoria · the bag la borsa (only in `bot.words.added`, `picked`, `full`) · Start in Telegram «Avvia»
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
    expired: "Ops, l'app è rimasta aperta troppo a lungo. Chiudila e riaprila dalla chat con il bot.",
    outsideTitle: 'Aprimi su Telegram', outside: 'Wordtails funziona solo dentro Telegram. Vai nella chat con il bot e aprilo da lì, con il pulsante del menu.',
    slow: 'Troppo in fretta! Aspetta un minuto e riprova.', gone: "Questo elemento non c'è più: a quanto pare è stato eliminato da un altro dispositivo.",
    tooMany: 'La lista ha già 5000 parole ed è piena. Elimina quelle che sai da una vita.', noBot: 'Prima apri la chat con il bot e premi «Avvia».', hasFriend: 'Hai già una serie a due. Prima esci da quella.',
    langFailed: 'Questa lingua non si è caricata. Controlla la connessione e sceglila di nuovo.',
    pending: 'la lezione è salvata sul telefono… la mando appena torna la connessione',
  },
  export: { word: 'parola', translation: 'traduzione', example: 'esempio', level: 'livello', next: 'prossimo ripasso' },
  onboarding: {
    hello: 'Impara le parole che ti servono davvero', helloSub: 'Da film, libri e chiacchiere. A non dimenticarle ti aiutiamo noi.',
    begin: 'Cominciamo', language: 'Che lingua impariamo?', languageSub: 'Le altre puoi aggiungerle dopo',
    search: 'Cerca una lingua', goal: 'Quanto vuoi studiare al giorno?', goalSub: 'Puoi cambiarlo quando vuoi nelle impostazioni',
    themesTitle: 'Allora, da dove le prendiamo le parole?', themes: { film: 'Da un film', trip: 'Da un viaggio', work: 'Dal lavoro', book: 'Da un libro', own: 'Scrivo le mie' }, themeHint: 'Spunta quelle che ti servono, aggiungo solo quelle!', pickAll: 'Tutte', addPicked: (n) => `Aggiungi ${words(n)}`,
    trialDone: 'Cinque parole in un minuto!', trialText: 'Ecco come funziona. Ora tocca alle tue: quelle che hai incontrato ieri e hai già perso per strada.', trialGo: 'Aggiungi le mie parole',
    few: (n) => `Ancora ${words(n)} e la lezione si fa più vivace`, goalAfter: 'La prima lezione è fatta. Quanto vuoi studiare al giorno?',
    goalNames: { 10: 'Con calma', 20: 'Di buon passo', 30: 'Sul serio', 50: 'A tutto vapore' },
    goalHint: (xp) => `${xp} XP, ${xp <= 10 ? 'una lezione' : xp <= 20 ? 'una o due lezioni' : xp <= 30 ? 'due lezioni' : 'tre o quattro lezioni'}`,
    first: 'Aggiungiamo le prime parole!', firstSub: 'Per una lezione ne bastano tre!',
    starter: 'Nessuna parola sottomano? Prendine cinque di prova',
    startLesson: 'Vai alla prima lezione', later: 'Salta per ora',
    meet: 'Ecco la tua squadra',
  },
  course: {
    title: 'I miei corsi', add: 'Nuovo corso', words, due: (n) => `${n} da ripassare`,
    base: 'Traduzioni in', baseTitle: 'In che lingua vuoi le traduzioni?', remove: 'Elimina corso', removeTitle: (l) => `Eliminare il corso di ${low(l)}?`,
    removeText: (n) => `Dentro ci sono ${words(n)} e tutti i tuoi progressi! Se ci ripensi, hai un mese per recuperarlo, sempre da qui. Poi basta, sparisce per sempre.`,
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
    alts: 'Valgono anche', altsHint: 'Altre risposte giuste, separate da virgole', edit: 'Modifica parola', deleteTitle: 'Eliminare la parola?', deleteText: (w) => `«${w}» sparisce, progressi compresi.`,
    needTerm: 'Scrivi una parola', needTr: 'Serve almeno una traduzione', exists: 'Questa parola è già nel corso',
    undo: 'Annulla', undone: (n) => `${n === 1 ? 'Tolta' : 'Tolte'} dalla lista: ${words(n)}`, select: 'Seleziona', selected: (n) => `${n === 1 ? 'Selezionata' : 'Selezionate'}: ${n}`, selectAll: 'Tutte', deleteMany: (n) => `Eliminare ${words(n)}?`, deleteManyText: 'Spariscono anche i progressi, e non si possono recuperare. Elimino lo stesso?', share: 'Condividi', shareMessage: (n, l) => `Dalla mia lista di Wordtails: ${words(n)} in ${low(l)}. Basta un tocco per ${n === 1 ? 'aggiungerla' : 'aggiungerle'}.`,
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
    stubborn: { title: (w) => `«${w}» proprio non entra in testa`, sub: (n) => `già dimenticata ${times(n)}… proviamo in un altro modo?`, example: 'Scegli una frase', note: 'Inventa un trucco', noteHint: 'Somiglia a… Suona come… Mi ricorda…', compare: 'Da non confondere con', snooze: 'Rimandala di un mese', snoozed: 'La parola si prende un mese di ferie', saved: 'Trucco salvato', noPhrases: 'frasi con questa parola non ne ho trovate… ma aiuta anche un trucco, inventane uno tu' },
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
    start: (name) => `${name ? `Ciao, ${name}!` : 'Ciao!'} Sono Tarallo, il postino.\n\nGuarda, è semplicissimo: tu mi mandi le parole che vuoi imparare, e io te le ricordo finché non le sai. Va bene qualsiasi parola, da un film, da un libro, da dove vuoi.\n\nLe lezioni sono corte, un paio di minuti. Premi il pulsante, che ti faccio vedere!`,
    help: "Allora, funziona così:\n\n1. Apri l'app e scegli una lingua.\n2. Mi mandi le parole, anche direttamente qui: «awkward», «awkward - goffo» o una lista intera.\n3. Fai le lezioni, durano due o tre minuti. Poi le parole tornano, quando è ora di ripassarle.\n\nSe l'obiettivo del giorno non è raggiunto te lo ricordo, ma al massimo una volta al giorno, di solito la sera. Se ti stufa, si può disattivare: con /remind o nelle impostazioni.\n\nTarallo",
    other: 'Ops, foto e vocali non li capisco ancora! Scrivimi la parola e la aggiungo.',
    words: {
      added: (w, tr) => `${says(w, tr)}\n\nL'ho messa in borsa!`,
      known: (w, tr) => `${says(w, tr)}\n\nQuesta ce l'hai già!`, knownMore: (w, tr) => `${says(w, tr)}\n\nQuesta ce l'avevi già, ho solo aggiunto la traduzione nuova!`,
      corrected: (a, b) => `Mi sa che in «${a}» c'era un errore di battitura, l'ho corretto: «${b}».`,
      list: (n, l) => `Fatto, ho aggiunto ${words(n)} al corso di ${low(l)}!`,
      listKnown: (n) => (n === 1 ? "Ma questa ce l'hai già!" : `Ma queste ce le hai già tutte: ${words(n)}!`), listNone: 'Ops, non ho trovato neanche una traduzione, quindi non ho aggiunto niente. Manda così: parola - traduzione.',
      alsoKnown: (n) => (n === 1 ? "E un'altra parola di questa lista ce l'avevi già." : `E altre ${words(n)} di questa lista ce le avevi già.`), noTranslation: (l) => `Qui invece la traduzione non l'ho trovata: ${l}. Mandami anche la traduzione, così: parola - traduzione.`,
      pick: (l) => `Uh, qui ci sono più parole! Quale aggiungo? Tengo anche la frase, come esempio.\n\nPremi un pulsante, oppure rispondi a questo messaggio con una parola tua.\n\nCorso: ${low(l)}.`,
      pickOwn: (l) => `Uh, qui ci sono più parole, e tutte nella tua lingua! Quale traduco e aggiungo?\n\nPremi un pulsante, oppure rispondi a questo messaggio con una parola tua.\n\nCorso: ${low(l)}.`,
      whole: 'Tutta la frase', more: "Prendi un'altra parola", keep: (w) => `Tieni «${w}»`, chooseWord: "E quale, allora? Scegline un'altra, oppure rispondi a questo messaggio con la tua.",
      noAnswer: (w) => `Uffa, «${w}» non sono riuscito a tradurla: il traduttore non risponde. Rimandamela tra un po', o già con la traduzione: parola - traduzione.`,
      sentences: (l) => `Qui invece c'è più di una parola per riga:\n${l}\n\nMandami una riga alla volta, così scegliamo cosa prendere.`,
      picked: (w, tr) => `${says(w, tr)}\n\nL'ho messa in borsa, e anche la frase!`,
      unknown: (w) => `Ho cercato dappertutto, ma per «${w}» non trovo una traduzione. Rimandamela con la traduzione, così: parola - traduzione.`,
      noCourse: "Ah, ma la lingua non l'abbiamo ancora scelta! Apri l'app, ci vuole un minuto. Poi rimandami il messaggio, che non ho salvato niente.", nothing: 'Boh, parole nuove qui non ne vedo. Manda una parola, una coppia «parola - traduzione» o una lista intera.',
      other: 'Altra traduzione', course: 'Altro corso', remove: 'Togli', undoList: 'Togli queste parole', back: 'Indietro',
      chooseTranslation: 'Che traduzione vuoi? Scegline una, oppure rispondi a questo messaggio con la tua.', chooseCourse: (w) => `E «${w}» in che corso la metto?`,
      changed: (w, tr) => `${says(w, tr)}\n\nFatto, cambiata!`, moved: (_w, l, text) => `Ecco, spostata! Adesso è nel corso di ${low(l)}.\n\n${text}`,
      removed: (w) => `Ok, ho tolto «${w}».`, undone: (n) => `Va bene, ho tolto ${words(n)}.`, gone: "In lista non c'è più.",
      quiz: {
        dog: (w) => `Senti, «${w}», ti ricordi che vuol dire?`,
        cat: (w) => `Una domanda. Che significa «${w}»?`,
        fox: (w) => `Veloce, che vuol dire «${w}»?`,
        hedgehog: (w) => `e «${w}»… cos'era, te lo ricordi?`,
      },
      quizRight: {
        dog: (w, tr) => `${says(w, tr)} Grande, te la ricordi! E adesso una lezione?`,
        cat: (w, tr) => `${says(w, tr)} Sì, te la ricordi. Adesso ci starebbe una lezione.`,
        fox: (w, tr) => `${says(w, tr)} Vedi che la sai? Facciamo anche una lezione?`,
        hedgehog: (w, tr) => `${says(w, tr)} sì, giusto… facciamo una lezione?`,
      },
      quizWrong: {
        dog: (w, tr) => `${says(w, tr)} Non fa niente, poi la rivediamo! Facciamo una lezione?`,
        cat: (w, tr) => `${says(w, tr)} Non importa, la ripassiamo con una lezione.`,
        fox: (w, tr) => `${says(w, tr)} Vabbè, poi te la richiediamo! Una lezione?`,
        hedgehog: (w, tr) => `${says(w, tr)} dai, poi te la ricordi… magari una lezione?`,
      },
      yes: 'Ci sto', no: 'Non ora', linkGone: 'Ops, questo link non funziona più. Fattene mandare uno nuovo!',
      friendAsk: (n) => `${n || 'Qualcuno che conosci'} vuole fare una serie a due con te! Un giorno vale se fate almeno una lezione a testa. Di te vedrà solo il nome e se oggi hai fatto una lezione, nient'altro. Allora, ci stai?`,
      friendYes: (n) => `Ecco fatto, adesso avete una serie a due${n ? `, tu e ${n}` : ''}! La trovi nel profilo.`,
      friendNo: 'Va bene! Se ci ripensi, il link vale due settimane da quando è stato creato.', friendSelf: "Ehi, ma questo è il tuo link! Per una serie a due bisogna essere in due, mandalo a qualcun altro.", friendBusy: "Non si può: di serie a due se ne può avere una sola, e una c'è già, tua o dell'altra persona. Se è tua, puoi uscirne dal profilo.",
      sharedAsk: (n, count, l, sample) => `${n || 'Qualcuno che conosci'} ti manda ${words(count)} in ${low(l)}!\n\n${sample}\n\n${count === 1 ? 'La aggiungo' : 'Le aggiungo'}?`, sharedYes: 'Aggiungi', sharedNo: 'Ok, non aggiungo niente. Se ci ripensi, il link vale due settimane da quando è stato creato.',
      failed: "Ops, qualcosa non ha funzionato. Riprova tra un po'.", slow: 'Aspetta, aspetta, non ti sto dietro! Dammi un minuto.', full: "Basta, la borsa non si chiude più, ci sono già 5000 parole! Togli dall'app quelle che sai da una vita.",
      alreadyLearning: (w) => `«${w}» è già uscita in una lezione, da qui non la posso togliere. Puoi farlo tu nell'app, dalla lista delle parole.`, old: 'Questo pulsante è vecchio, non funziona più. Rimandami la parola!',
    },
    week: (n, grown, hard) => `Ciao! Ecco com'è andata la settimana: ${lessons(n)}${grown ? `, e ${many(grown, 'parola che adesso ricordi meglio', 'parole che adesso ricordi meglio')}` : ''}!${hard ? `\n\nQuella che hai dimenticato più spesso: ${hard.term} (${hard.translation}). Dai, la impariamo!` : '\n\nE nessuna parola davvero difficile, grande!'}\n\nAllora, facciamo una lezione?`,
    remindOff: 'Va bene, basta promemoria. Se ci ripensi, manda /remind e ricomincio.',
    remindOn: (h) => `D'accordo! Se l'obiettivo del giorno non è raggiunto, te lo ricordo verso le ${h}. Per disattivare i promemoria, manda di nuovo /remind.`,
    commands: { start: "Apri l'app", help: 'Come funziona', remind: 'Attiva o disattiva i promemoria' },
    go: 'Vai alla lezione',
    exported: (l) => `${l}: ecco qua, ci sono tutte le tue parole! La tabella la apri dove vuoi. E se ti serve, puoi ricopiare le righe nell'app.\n\nTarallo`,
  },
}
