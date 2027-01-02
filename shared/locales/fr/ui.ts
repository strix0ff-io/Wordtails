// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import { formOnly, pluralizer } from '../../i18n/plural.ts'
import type { Dict } from '../../i18n/types.ts'
import { asPair, asSentence } from '../../text.ts'

// Words that are the same everywhere:
// course: cours | unit: unité | path: parcours | lesson: leçon | review: révision | sprint: sprint | unit finale: bilan de l’unité | chest: coffre
// streak: série (a TV series is always "série télé") | streak for two: série à deux | streak freeze: gel de série, gel
// buttons, the currency: boutons. To press in the chat: "choisis en dessous", so that nobody looks for buttons of clothes
// stall: échoppe (tab, heading, sign) | market: marché | wardrobe: garde-robe | rooms: décors
// quests: quêtes | awards: trophées | XP: XP, masculine plural | exercise: exercice | hint: astuce
// strength: Nouveau, Déjà vu, S’installe, Tient bon, Solide, Par cœur
// the bag: sacoche | the chat: discussion (a "chat" is a cat here) | the app: appli
// dog: Bretzel | cat: Rature (a crossing-out, with a "rat" in it) | fox: Margot | hedgehog: Murmure
const p = pluralizer('fr')
const form = formOnly('fr')
/** A million takes "de": "1 000 000 de mots". */
const many = (n: number, one: string, other = `${one}s`) => p(n, { one, many: `${/^[aeéêiouh]/.test(other) ? 'd’' : 'de '}${other}`, other })
const only = (n: number, one: string, other: string) => form(n, { one, many: `de ${other}`, other })
/** A bare number, grouped like the ones with a word: "1 000". */
const grouped = new Intl.NumberFormat('fr')
const num = (n: number) => grouped.format(n)
const days = (n: number) => many(n, 'jour')
const words = (n: number) => many(n, 'mot')
const buttons = (n: number) => many(n, 'bouton')
const pair = (a: string, b: string) => asPair(a, b, '\u00A0: ')
const says = (w: string, tr: string) => asSentence(pair(w, tr))

export const ui: Dict = {
  appName: 'Wordtails',
  langName: 'Français',
  names: { dog: 'Bretzel', cat: 'Rature', fox: 'Margot', hedgehog: 'Murmure' },
  roles: { dog: 'facteur, livre les mots', cat: 'correctrice, traque les fautes', fox: 'tient l’échoppe', hedgehog: 'ingénieur du son, chuchote toujours' },
  days, words, buttons, pair,
  percent: (n) => `${n}\u202F%`,
  common: {
    next: 'Suivant', back: 'Retour', save: 'Enregistrer', cancel: 'Annuler', delete: 'Supprimer', close: 'Fermer', done: 'Terminé',
    retry: 'Réessayer', add: 'Ajouter', ok: 'Compris', loading: 'Une seconde…', play: 'Écouter',
  },
  tabs: { path: 'Parcours', words: 'Mots', quests: 'Quêtes', shop: 'Échoppe', me: 'Profil' },
  errors: {
    offlineTitle: 'Pas de connexion', server: 'Il y a eu un problème. Réessaie.', expiredTitle: 'Il faut rouvrir l’appli',
    expired: 'Oups, ça fait trop longtemps que c’est ouvert. Ferme l’appli et rouvre-la depuis la discussion avec le bot.',
    outsideTitle: 'Ouvre Wordtails dans Telegram', outside: 'Wordtails marche seulement dans Telegram. Va dans la discussion avec le bot et ouvre l’appli avec le bouton du menu.',
    slow: 'Trop vite\u202F! Attends une minute et réessaie.', gone: 'Ce n’est plus ici\u00A0: sans doute supprimé depuis un autre appareil.',
    tooMany: 'Ta liste est pleine\u00A0: elle contient 5\u202F000 mots. Supprime ceux que tu connais depuis longtemps.', noBot: 'Ouvre d’abord la discussion avec le bot et appuie sur «\u00A0Démarrer\u00A0».', hasFriend: 'Tu as déjà une série à deux. Quitte-la d’abord.',
    langFailed: 'Cette langue ne s’est pas chargée. Vérifie ta connexion et choisis-la de nouveau.',
    pending: 'ta leçon est gardée sur ce téléphone… je l’envoie dès que la connexion revient',
  },
  export: { word: 'mot', translation: 'traduction', example: 'exemple', level: 'niveau', next: 'prochaine révision' },
  onboarding: {
    hello: 'Apprends les mots dont tu as besoin', helloSub: 'Ceux des films, des livres et des conversations. Nous, on t’aide à les garder en tête.',
    begin: 'Commencer', language: 'On apprend quelle langue\u202F?', languageSub: 'Tu pourras en ajouter d’autres plus tard',
    search: 'Chercher une langue', goal: 'Quel objectif par jour\u202F?', goalSub: 'Facile à changer dans les réglages',
    themesTitle: 'Alors, ils viennent d’où, tes mots\u202F?', themes: { film: 'D’un film', trip: 'D’un voyage', work: 'Du travail', book: 'D’un livre', own: 'J’écris les miens' }, themeHint: 'Coche ceux que tu veux, j’ajouterai seulement ceux-là\u202F!', pickAll: 'Tous', addPicked: (n) => `Ajouter ${words(n)}`,
    trialDone: 'Cinq mots en une minute\u202F!', trialText: 'Voilà, ce n’est pas plus compliqué que ça. À tes mots, maintenant\u00A0: ceux que tu as croisés hier et déjà perdus en route.', trialGo: 'Ajouter mes mots',
    few: (n) => `Encore ${words(n)} et la leçon sera plus vivante`, goalAfter: 'Première leçon terminée. Quel objectif par jour\u202F?',
    goalNames: { 10: 'Tranquille', 20: 'Régulier', 30: 'Sérieux', 50: 'À fond' },
    goalHint: (xp) => `${xp} XP, ${xp <= 10 ? 'une leçon' : xp <= 20 ? 'une ou deux leçons' : xp <= 30 ? 'deux leçons' : 'trois ou quatre leçons'}`,
    first: 'Allez, on ajoute tes premiers mots\u202F!', firstSub: 'Trois, ça suffit pour une leçon\u202F!',
    starter: 'Pas de mots sous la main\u202F? Prends-en cinq pour essayer',
    startLesson: 'Faire la première leçon', later: 'Passer pour l’instant',
    meet: 'Voici ton équipe',
  },
  course: {
    title: 'Mes cours', add: 'Nouveau cours', words, due: (n) => `${num(n)} à réviser`,
    base: 'Traduire en', baseTitle: 'Dans quelle langue traduire les mots\u202F?', remove: 'Supprimer le cours', removeTitle: (l) => `Supprimer le cours «\u00A0${l}\u00A0»\u202F?`,
    removeText: (n) => `Y a ${words(n)} dedans, et toute ta progression\u202F! Si tu changes d’avis, t’as un mois pour récupérer le cours, ici même. Après, c’est fini pour de bon.`,
    noAudio: 'Il n’existe pas de voix gratuite pour cette langue\u00A0: les leçons n’auront pas d’exercices d’écoute.',
    have: 'Tu l’apprends déjà', deleted: 'Supprimés', restore: 'Récupérer', daysLeft: (n) => `disparaît dans ${days(n)}`, restored: 'Ton cours est de retour',
  },
  path: {
    unit: (n) => `Unité ${n}`, unitEmpty: 'Les mots de tes leçons apparaîtront ici', start: 'Commencer', open: 'Ouvrir',
    nodes: { learn: 'Leçon', review: 'Révision', sprint: 'Sprint', checkpoint: 'Bilan de l’unité', chest: 'Coffre' },
    about: {
      learn: 'De nouveaux mots, et ceux qu’il est temps de réviser', review: 'Seulement des mots déjà vus, les plus fragiles d’abord',
      sprint: 'Des mots contre la montre', checkpoint: 'Les mots de l’unité, sans aide',
      chest: 'Un cadeau pour le chemin parcouru',
    },
    locked: 'Termine d’abord les étapes précédentes', passed: 'Étape terminée. Tu peux la refaire, mais sans les récompenses du parcours.',
    dueTitle: (n) => many(n, 'mot à réviser', 'mots à réviser'),
    dueNone: 'Tout est révisé', practise: 'Réviser', next: 'La suite du parcours',
    noWordsTitle: 'Ce cours est vide', noWords: 'Ajouter des mots', chestGot: (n) => `+${buttons(n)}`,
    consolidation: 'Consolidation', grown: 'En progrès', rename: 'Nommer l’unité', renameHint: 'Par exemple\u00A0: Série télé, Vacances', renameIdeas: ['Série télé', 'Vacances', 'Travail', 'Livre'],
    again: 'Réviser des mots', go: 'Continuer', resume: (n, m) => `Exercice ${n} sur ${m}`,
    resumeTitle: 'Ta leçon t’attend', resumeText: (n, m) => `Tu en étais à l’exercice ${n} sur ${m}. Le début, c’est déjà fait\u202F!`, resumeGo: (n) => `Reprendre à l’exercice ${n}`, resumeDrop: 'Abandonner cette leçon', settled: 'Les réponses de ta leçon inachevée ont été comptées', showDone: (n) => `Unités terminées\u00A0: ${num(n)}`,
  },
  list: {
    title: 'Mots', search: 'Rechercher', count: words, add: 'Ajouter des mots', one: 'Un mot', list: 'Une liste',
    term: (l) => `Mot en ${l.toLowerCase()}`, translation: 'Traduction', translationHint: 'Séparées par des virgules',
    example: 'Exemple', exampleOpt: 'Une phrase d’exemple, si tu veux', suggest: 'Propositions', suggesting: 'Je cherche…',
    noSuggest: 'Aucune proposition, écris ta propre traduction', unsure: 'Une seule source propose cette traduction. Mieux vaut la vérifier.', loadFailed: 'La traduction ne s’est pas chargée.',
    ownWord: (w, l) => `«\u00A0${w}\u00A0», c’est dans ta langue. En ${l.toLowerCase()}\u00A0:`, ownNone: (w) => `«\u00A0${w}\u00A0», c’est dans ta langue. Écris ici le mot que tu veux apprendre, et celui-ci comme traduction.`, saveNext: 'Ajouter et continuer', added: (n) => `Mots ajoutés\u00A0: ${num(n)}`,
    listHint: 'Un mot par ligne\u00A0:\nmot - traduction, autre traduction', listPlaceholder: (a, b) => `${a}\n${b}`,
    parsed: (n) => `Mots trouvés\u00A0: ${num(n)}`, noTr: 'on s’occupe de la traduction', addN: (n) => `Ajouter ${words(n)}`,
    didYouMean: 'Tu voulais dire', withArticle: 'Avec l’article\u00A0:', known: (w, tr) => `Déjà dans ce cours\u00A0: ${w}, ${tr}. Ajouter un autre sens\u202F?`, addMeaning: 'Ajouter ce sens',
    phrases: 'Choisis une phrase, elle servira d’exemple', phrasesBy: 'Phrases\u00A0: Tatoeba, CC BY 2.0', phraseBy: (who) => `Phrase\u00A0: Tatoeba${who ? `, ${who}` : ''}`, reading: 'Prononciation', readingHint: 'Facultatif', showReading: 'Comment ça se lit\u202F?',
    soon: (w) => `${w}\u00A0: au programme de ta prochaine leçon`, soonMany: (n) => n === 1 ? 'Mot ajouté. Il est au programme de ta prochaine leçon' : `Mots ajoutés\u00A0: ${num(n)}. Les premiers sont au programme de ta prochaine leçon`, doubt: 'Vérifie les lignes surlignées', fix: 'Corriger', exampleTr: 'Traduction de l’exemple', learnNext: 'L’apprendre en premier', learnNextOn: 'Au programme de ta prochaine leçon',
    failed: (n) => `Sans traduction\u00A0: ${words(n)}. Écris ce qui manque et ajoute de nouveau.`,
    merged: (n) => `Déjà dans la liste, traductions complétées\u00A0: ${words(n)}`,
    alts: 'Aussi accepté', altsHint: 'D’autres bonnes réponses, séparées par des virgules', edit: 'Modifier le mot', deleteTitle: 'Supprimer ce mot\u202F?', deleteText: (w) => `«\u00A0${w}\u00A0» disparaît, et ta progression sur ce mot aussi.`,
    needTerm: 'Écris un mot', needTr: 'Il faut au moins une traduction', exists: 'Ce mot est déjà dans le cours',
    undo: 'Annuler', undone: (n) => `Mots retirés\u00A0: ${num(n)}`, select: 'Sélectionner', selected: (n) => many(n, 'sélectionné'), selectAll: 'Tous', deleteMany: (n) => `Supprimer ${words(n)}\u202F?`, deleteManyText: 'La progression qui va avec sera perdue aussi, et tu pourras pas la récupérer. On supprime quand même\u202F?', share: 'Partager', shareMessage: (n, l) => `Je partage ${words(n)} en ${l.toLowerCase()} depuis Wordtails. Un seul geste, et c’est ajouté.`,
    anyLevel: 'Tous', history: 'Historique', asked: (n, r) => `Demandé ${n} fois, ${many(r, 'bonne réponse', 'bonnes réponses')}`, lapses: (n) => n ? `Oublié ${n} fois` : 'Jamais oublié', mistakes: 'Tes réponses à la place', addedOn: (d) => `Dans la liste depuis le ${d}`,
    sort: { recent: 'Récents', weak: 'Fragiles', az: 'A–Z' },
    strength: ['Nouveau', 'Déjà vu', 'S’installe', 'Tient bon', 'Solide', 'Par cœur'],
    note: 'Astuce pour le retenir', snooze: 'Mettre en pause pendant un mois', wake: 'Remettre dans les leçons', asleep: (n) => `encore ${days(n)} de repos`,
    dueNow: 'à réviser', dueIn: (n) => `révision dans ${days(n)}`, dueTomorrow: 'révision demain', unseen: 'pas encore vu en leçon',
    reviews: (n) => many(n, 'révision'),
    emptyTitle: 'Pas encore de mots', showMore: 'Afficher plus',
  },
  lesson: {
    prompts: {
      intro: 'Nouveau mot', chooseTr: 'Qu’est-ce que ça veut dire\u202F?', chooseTerm: 'Comment ça se dit\u202F?', trueFalse: 'Traduction\u00A0: vrai ou faux\u202F?',
      match: 'Retrouve les paires', tiles: 'Reconstitue le mot', typeTerm: 'Écris-le dans la langue que tu apprends', typeTr: 'Écris la traduction',
      fix: 'Trouve la faute et corrige-la', listenChoose: 'Qu’est-ce que tu entends\u202F?', listenType: 'Écris ce que tu entends', gap: 'Complète la phrase', speed: 'Réponds avant la sonnerie',
    },
    tilesPhrase: 'Reconstitue la phrase', useKeyboard: 'Utiliser le clavier', useLetters: 'Utiliser les lettres', useWords: 'Utiliser les mots', typeIn: (l) => `Écris en ${l.toLowerCase()}`,
    check: 'Vérifier', goOn: 'Continuer', gotIt: 'C’est noté', yes: 'Vrai', no: 'Faux', placeholder: 'Ta réponse',
    right: 'Bonne réponse\u202F!', rightShort: ['Super\u202F!', 'Exact\u202F!', 'Bien joué\u202F!', 'Parfait\u202F!'], wrong: 'Pas tout à fait', answer: 'Bonne réponse\u00A0:', means: 'Sens\u00A0:',
    typo: 'Il y a une coquille. Ça s’écrit\u00A0:', accent: 'Attention aux accents\u00A0:', article: 'N’oublie pas l’article\u00A0:', wrongArticle: 'Le mot est juste, pas l’article\u00A0:',
    otherWord: 'C’est un autre mot de ta liste. Bonne réponse\u00A0:', dontKnow: 'Je ne sais plus', cantListen: 'Je ne peux pas écouter',
    cantListenNote: 'Pas d’exercices d’écoute dans cette leçon', retryNote: 'On reprend les erreurs', combo: (n) => `${n} d’affilée\u202F!`,
    knowIt: 'Je le connais déjà', again: 'On le revoit sous un autre angle', remember: 'Pour bien le retenir', yourNote: 'Ton astuce\u00A0:',
    fixTap: 'Touche le mot qui cloche', fixWrite: 'Que faut-il écrire\u202F?', sure: 'Je parie\u202F!', unsure: 'Je crois', house: (n, m) => `Maison ${n} sur ${m}`, onAir: 'À l’antenne', pot: 'Boutons gagnés',
    scenario: { route: 'La tournée de Bretzel', edit: 'Les épreuves de Rature', haggle: 'Marchandage avec Margot', radio: 'Murmure à l’antenne' },
    quitTitle: 'Quitter la leçon\u202F?', stay: 'Rester', quit: 'Quitter', speedStart: 'C’est parti', speedInfo: (n, s) => `${words(n)}, ${many(s, 'seconde')}`,
    speedResult: (a, b) => `Bonnes réponses\u00A0: ${a} sur ${b}`, timeUp: 'Temps écoulé', keys: 'Lettres', space: 'espace', erase: 'Effacer', noAudioNow: 'Le son ne s’est pas chargé',
    usage: 'C’est juste. En entier\u00A0:', form: 'C’est le bon mot. Dans ta liste\u00A0:', realWord: 'C’est un autre mot. Bonne réponse\u00A0:',
    appeal: 'Ma réponse est juste aussi', appealed: 'Accepté. Ajouté aux réponses\u00A0:',
    quitText: 'Tes réponses sont gardées. Jusqu’à minuit, tu peux reprendre la leçon là où elle s’est arrêtée\u202F; les XP et la série comptent une fois la leçon terminée.', quitEmpty: 'Aucune réponse pour l’instant, donc rien à perdre.',
    trueAnswer: 'En fait, ça veut dire\u00A0:', pairsMissed: 'Toutes les paires y sont, avec un faux pas',
  },
  result: {
    title: 'Leçon terminée\u202F!', perfect: 'Zéro faute\u202F!', rough: 'Jusqu’au bout\u202F!', xp: 'XP', accuracy: 'Précision', time: 'Temps',
    parts: { lesson: 'pour la leçon', remembered: 'pour les mots retrouvés au bon moment', perfect: 'pour le sans-faute', speed: 'pour la vitesse' },
    wordsTitle: 'Tes mots sont plus solides', wordsTitleRough: 'Où en sont tes mots', fresh: 'nouveau', back: 'bientôt de retour',
    haggle: 'Gagné chez Margot', repaired: 'Ta série est de retour\u202F!', repairLeft: (n) => `Encore ${many(n, 'leçon')} pour retrouver ta série`, tired: 'Ces mots ont déjà été révisés aujourd’hui, laisse-les dormir. Demain, ils rapporteront de nouveau tous leurs XP.',
    returns: (n) => (n <= 0 ? 'revient aujourd’hui' : n === 1 ? 'revient demain' : `revient dans ${days(n)}`), more: 'Encore une leçon', home: 'Je m’arrête là', earned: 'Tes gains',
    stubborn: { title: (w) => `«\u00A0${w}\u00A0» a du mal à rentrer`, sub: (n) => `déjà oublié ${n} fois… on essaie autrement, peut-être\u202F?`, example: 'Choisir une phrase', note: 'Inventer une astuce', noteHint: 'Ça ressemble à… Ça sonne comme… Ça me rappelle…', compare: 'À ne pas confondre', snooze: 'Mettre en pause pendant un mois', snoozed: 'Le mot prend un mois de repos', saved: 'Astuce enregistrée', noPhrases: 'j’ai pas trouvé de phrase avec ce mot… mais une astuce, ça aide aussi, invente la tienne' },
    streakFirst: 'Ta série commence\u202F!',
    streakLabel: (n) => only(n, 'jour d’affilée', 'jours d’affilée'),
    streakTomorrow: 'Une leçon demain, et ta série grandit encore',
    goal: 'Objectif du jour', goalDone: 'Objectif du jour atteint\u202F!', quests: 'Quêtes du jour', reward: 'Récompense', achievement: 'Nouveau trophée\u202F!', checkpointDone: 'Unité terminée\u202F!',
  },
  quests: {
    title: 'Quêtes du jour', sub: (t) => `encore ${t}`, finished: 'Quête du jour accomplie\u202F!', all: 'Les trois ensemble comptent pour le trophée «\u00A0Commerce équitable\u00A0»',
    names: {
      xp: (n) => `Gagne ${n} XP`, due: (n) => `Souviens-toi de ${words(n)} à réviser`, accuracy: () => 'Termine une leçon avec au moins 90\u202F% de précision',
      add: (n) => `Ajoute ${many(n, 'nouveau mot', 'nouveaux mots')}`, typing: (n) => `Écris ${many(n, 'bonne réponse', 'bonnes réponses')}`, listening: (n) => `Reconnais ${words(n)} à l’oreille`,
      combo: (n) => `Réponds juste ${n} fois d’affilée`, lessons: (n) => `Termine ${many(n, 'leçon')}`, learn: (n) => `Découvre ${many(n, 'nouveau mot', 'nouveaux mots')}`,
    },
    why: {
      xp: 'Un peu chaque jour vaut mieux que beaucoup une fois par mois', due: 'Un mot retrouvé le bon jour s’accroche mieux', accuracy: 'Rien ne presse, cherche bien',
      add: 'Les leçons ont besoin de provisions', typing: 'Écrire, c’est plus dur, mais ça reste mieux', listening: 'Les oreilles apprennent aussi',
      combo: 'Garde le fil, une réponse à la fois', lessons: 'Le deuxième passage fixe le premier', learn: 'Les nouveaux mots attendent leur tour',
    },
    hm: (h, m) => (h ? `${h}\u00A0h ${m}\u00A0min` : `${m}\u00A0min`), achievements: 'Trophées',
  },
  ach: {
    bestStreak: ['Par tous les temps', (n) => `Fais ta leçon ${days(n)} d’affilée`],
    learned: ['Gros dictionnaire', (n) => `Fais passer ${words(n)} au niveau «\u00A0Tient bon\u00A0»`],
    added: ['Sacoche pleine', (n) => `Ajoute ${words(n)}`],
    perfect: ['Copie propre', (n) => `Termine ${many(n, 'leçon')} sans faute`],
    typed: ['Belle plume', (n) => `Écris ${many(n, 'bonne réponse', 'bonnes réponses')}`],
    listened: ['Oreille fine', (n) => `Reconnais ${words(n)} à l’oreille`],
    rescued: ['Retrouvailles', (n) => `Retrouve ${many(n, 'mot oublié', 'mots oubliés')}`],
    sprints: ['Pattes rapides', (n) => `Termine ${many(n, 'sprint')}`],
    questDays: ['Commerce équitable', (n) => `Accomplis toutes les quêtes du jour ${n} fois`],
    courses: ['Polyglotte', (n) => `Apprends ${many(n, 'langue')} (au moins cinq mots vus par langue)`],
  },
  achLevel: (a, b) => `${a} sur ${b}`, achMax: 'Tous les niveaux atteints',
  shop: {
    window: 'La vitrine de la semaine', windowLeft: (n) => `change dans ${days(n)}`, sets: { detective: 'Détective', pirate: 'Pirate', wizard: 'Sorcier' }, seasons: { winter: 'Hiver', spring: 'Printemps', summer: 'Été', autumn: 'Automne' },
    rooms: 'Décors', roomsText: 'Chacun t’accueille chez lui, directement sur ton parcours', home: 'À la maison', bargain: 'moins cher cette semaine', roomNames: { dog: 'Le centre de tri de Bretzel', cat: 'La bibliothèque de Rature', fox: 'La place du marché de Margot', hedgehog: 'Le studio de Murmure' },
    title: 'L’échoppe de Margot', freeze: 'Gel de série', freezeText: 'S’active tout seul si tu manques un jour. Deux en réserve au maximum.', have: (n, m) => `Tu en as ${n} sur ${m}`,
    full: 'Réserve pleine', outfits: 'Garde-robe', outfitsText: 'Ce que tu achètes va à n’importe lequel des quatre', buy: 'Acheter', wear: 'Mettre', off: 'Enlever', owned: 'Acheté',
    items: { bow: 'Nœud papillon', scarf: 'Écharpe', shades: 'Lunettes noires', party: 'Chapeau de fête', flower: 'Marguerite', beanie: 'Bonnet à pompon', medal: 'Médaille', crown: 'Couronne', deerstalker: 'Casquette de détective', monocle: 'Monocle', tie: 'Cravate', tricorn: 'Tricorne', patch: 'Cache-œil', compass: 'Boussole', wizard: 'Chapeau de sorcier', stars: 'Lunettes en étoile', cloak: 'Cape', earmuffs: 'Cache-oreilles', lights: 'Guirlande lumineuse', wreath: 'Couronne de fleurs', ladybird: 'Coccinelle', straw: 'Chapeau de paille', hearts: 'Lunettes en cœur', leaves: 'Couronne de feuilles', acorn: 'Gland de chêne' },
    how: 'Comment gagner des boutons', howText: 'Avec l’objectif du jour, les quêtes, les coffres du parcours et les trophées.', need: (n) => `Il manque ${buttons(n)}`,
  },
  me: {
    album: 'L’histoire', albumText: 'Une nouvelle scène s’ouvre à la fin de chaque unité', albumNext: (n) => `Encore ${many(n, 'scène')} à venir`, sceneNew: 'Nouvelle scène',
    friend: 'Série à deux', friendText: 'Invite quelqu’un. Le jour compte quand vos deux leçons sont faites.', friendInvite: 'Inviter quelqu’un', friendMessage: 'On apprend des mots ensemble sur Wordtails\u202F? Chaque jour où nos deux leçons sont faites, notre série grandit.', friendDone: (n) => `${n} a fait sa leçon aujourd’hui`, friendWaits: (n) => `${n} n’a pas encore fait sa leçon`, friendLeave: 'Quitter', friendLeaveTitle: 'Quitter la série à deux\u202F?', friendLeaveText: 'Elle s’arrêtera pour vous deux. Ta propre série continue.', friendDays: (n) => only(n, 'jour à deux', 'jours à deux'),
    title: 'Profil', streakDays: (n) => only(n, 'jour de série', 'jours de série'), best: 'record', xp: 'XP en tout', learned: (n) => only(n, 'mot qui tient bon', 'mots qui tiennent bon'), stats: 'En chiffres', week: 'Ces dernières semaines', legendDone: 'leçon faite', legendFrozen: 'gel',
    weekdays: ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'], settings: 'Réglages', team: 'L’équipe', accuracy: 'précision',
  },
  settings: {
    title: 'Réglages', lang: 'Langue de l’appli', theme: 'Thème', themes: { auto: 'Comme Telegram', light: 'Clair', dark: 'Sombre' }, goal: 'Objectif du jour',
    sound: 'Sons', soundText: 'Un signal pour les bonnes et les mauvaises réponses', listening: 'Exercices d’écoute', listeningText: 'À désactiver si tu fais souvent tes leçons sans casque',
    reminder: 'Rappels', reminderText: 'Un par jour au maximum, et seulement si l’objectif du jour n’est pas atteint', hour: 'Heure', tz: (z) => `Fuseau horaire\u00A0: ${z}`,
    exportTitle: 'Exporter mes mots', exportText: 'Le bot envoie un tableau dans la discussion', exportGo: 'Envoyer', exportDone: 'Le tableau est dans la discussion',
    needStart: 'Le bot ne peut pas écrire en premier. Ouvre la discussion avec lui et appuie sur «\u00A0Démarrer\u00A0».',
  },
  streak: {
    best: (n) => `record\u00A0: ${days(n)}`, repairTitle: 'Ta série peut revenir', repairText: (n, today) => `Termine ${many(n, 'leçon')} avant la fin de la journée${today ? '' : ' de demain'} et ton ancienne série revient.`,
    backTitle: 'Quelle joie de te revoir\u202F!', stillKnow: (n, m) => `Toujours en mémoire\u00A0: ${words(n)} sur ${num(m)}`, waiting: (n) => n === 0 ? 'Rien à réviser pour l’instant.' : `${many(n, 'mot attend sa révision', 'mots attendent leur révision')}. ${n <= 8 ? 'Une seule leçon suffit.' : 'On commence par les plus faciles.'}`, easyLesson: 'Une leçon facile pour reprendre', lostShort: (n) => `Ta dernière série\u00A0: ${days(n)}. Les mots, eux, sont restés.`,
    title: 'Série', savedTitle: 'Série sauvée', lostTitle: 'Ta série s’est arrêtée', lost: 'Voilà combien de temps elle a duré. Les mots appris, eux, sont toujours là.',
    saved: (n) => `${many(n, 'gel utilisé', 'gels utilisés')}. La série continue.`,
    freezes: (n) => many(n, 'gel en réserve', 'gels en réserve'), today: 'La leçon du jour est faite', notYet: 'Pas encore de leçon aujourd’hui', goal: (a, b) => `${a} sur ${b} XP` },
  bot: {
    name: 'Wordtails', menu: 'Apprendre', open: 'Ouvrir Wordtails',
    short: 'Les mots de tes films, livres et conversations, en leçons courtes. Quatre amis à moustaches, une série de jours à tenir.',
    description: 'Salut\u202F! Ici, on apprend tes mots à toi, pas la liste de quelqu’un d’autre.\n\nAjoute un mot croisé dans un film, un livre ou une conversation. Bretzel, Rature, Margot et Murmure en font un petit jeu et te le rapportent le jour où tu commencerais à l’oublier.\n\nAppuie sur «\u00A0Démarrer\u00A0» et Bretzel te fera visiter les lieux.',
    start: (name) => `${name ? `Salut, ${name}\u202F!` : 'Salut\u202F!'} Moi, c’est Bretzel, le facteur.\n\nC’est tout simple\u00A0: tu m’envoies les mots que tu veux apprendre, et moi, je te les redemande jusqu’à ce que ça rentre. N’importe quels mots, d’un film, d’un livre, comme tu veux.\n\nLes leçons sont courtes, deux ou trois minutes. Appuie sur le bouton, je te montre\u202F!`,
    help: 'Alors, voilà comment ça marche\u00A0:\n\n1. T’ouvres l’appli et tu choisis une langue.\n2. Tu m’envoies des mots, directement ici si tu veux\u00A0: «\u00A0awkward\u00A0», «\u00A0awkward - gênant\u00A0» ou carrément toute une liste.\n3. Tu fais des leçons, ça prend deux ou trois minutes. Après, les mots reviennent quand c’est le moment de les réviser.\n\nSi t’as pas atteint l’objectif du jour, je t’envoie un rappel, mais un seul par jour, en général le soir. Si ça t’embête, tu peux couper les rappels avec /remind ou dans les réglages.\n\nBretzel',
    other: 'Oups, les images et les messages vocaux, je les comprends pas encore\u202F! Écris-moi le mot, et je l’ajoute.',
    words: {
      added: (w, tr) => `${says(w, tr)}\n\nHop, dans la sacoche\u202F!`,
      known: (w, tr) => `${says(w, tr)}\n\nCelui-là, tu l’as déjà\u202F!`, knownMore: (w, tr) => `${says(w, tr)}\n\nTu l’avais déjà, celui-là, j’ai juste ajouté la nouvelle traduction\u202F!`,
      corrected: (a, b) => `Y avait une faute de frappe dans «\u00A0${a}\u00A0», je crois, alors j’ai mis «\u00A0${b}\u00A0».`,
      list: (n, l) => `C’est bon, j’ai ajouté ${words(n)}\u202F! Cours\u00A0: ${l.toLowerCase()}.`,
      listKnown: (n) => n === 1 ? 'Mais tu l’as déjà, ce mot\u202F!' : `Mais tu les as déjà, ces ${words(n)}\u202F!`, listNone: 'Ah mince, j’ai trouvé aucune traduction, alors j’ai rien ajouté. Envoie-les comme ça\u00A0: mot - traduction.',
      alsoKnown: (n) => `Et dans le lot, y avait aussi ${words(n)} que t’avais déjà.`, noTranslation: (l) => `J’ai pas trouvé de traduction pour\u00A0: ${l}. Renvoie-moi ça avec la traduction\u00A0: mot - traduction.`,
      pick: (l) => `Oh, y a plusieurs mots, là\u202F! J’ajoute lequel\u202F? Je garde aussi la phrase, comme exemple.\n\nChoisis en dessous, ou réponds à ce message avec un autre mot.\n\nCours\u00A0: ${l.toLowerCase()}.`,
      pickOwn: (l) => `Oh, y a plusieurs mots, là, et ils sont tous dans ta langue\u202F! J’ajoute lequel\u202F? Je le traduis aussi.\n\nChoisis en dessous, ou réponds à ce message avec un autre mot.\n\nCours\u00A0: ${l.toLowerCase()}.`,
      whole: 'Le tout', more: 'Prendre encore un mot', keep: (w) => `Garder «\u00A0${w}\u00A0»`, chooseWord: 'Lequel, alors\u202F? Choisis un autre mot, ou réponds à ce message avec le tien.',
      noAnswer: (w) => `Mince, j’ai pas pu traduire «\u00A0${w}\u00A0», le traducteur répond pas. Réessaie plus tard, ou envoie-le avec la traduction\u00A0: mot - traduction.`,
      sentences: (l) => `Attends, là, y a plusieurs mots par ligne\u00A0:\n${l}\n\nEnvoie-moi une ligne à la fois, et on choisira quoi prendre.`,
      picked: (w, tr) => `${says(w, tr)}\n\nHop, dans la sacoche, et la phrase aussi\u202F!`,
      unknown: (w) => `J’ai cherché partout, j’ai pas trouvé de traduction pour «\u00A0${w}\u00A0». Renvoie-le avec la traduction, comme ça\u00A0: mot - traduction.`,
      noCourse: 'Ah, mais on a pas encore choisi de langue\u202F! Ouvre l’appli, ça prend une minute. Et après, renvoie-moi ça, parce que là, j’ai rien gardé.', nothing: 'Euh, je vois pas de nouveau mot, là. Envoie-moi un mot, une paire «\u00A0mot - traduction\u00A0» ou toute une liste.',
      other: 'Autre traduction', course: 'Autre cours', remove: 'Retirer', undoList: 'Retirer ces mots', back: 'Retour',
      chooseTranslation: 'Tu veux quelle traduction\u202F? Choisis-en une, ou réponds à ce message avec la tienne.', chooseCourse: (w) => `Je le mets dans quel cours, «\u00A0${w}\u00A0»\u202F?`,
      changed: (w, tr) => `${says(w, tr)}\n\nVoilà, c’est changé\u202F!`, moved: (_w, l, text) => `C’est bon, je l’ai déplacé\u202F! Cours\u00A0: ${l.toLowerCase()}.\n\n${text}`,
      removed: (w) => `C’est bon, j’ai enlevé «\u00A0${w}\u00A0».`, undone: (n) => `D’accord, j’ai enlevé ${words(n)}.`, gone: 'Ça, c’est déjà enlevé.',
      quiz: {
        dog: (w) => `Tiens, au fait\u202F! «\u00A0${w}\u00A0», ça veut dire quoi, déjà\u202F?`,
        cat: (w) => `Bon, une question. Ça veut dire quoi, «\u00A0${w}\u00A0»\u202F?`,
        fox: (w) => `Allez, vite, «\u00A0${w}\u00A0», c’est quoi\u202F?`,
        hedgehog: (w) => `et «\u00A0${w}\u00A0»… ça veut dire quoi, tu te souviens\u202F?`,
      },
      quizRight: {
        dog: (w, tr) => `${says(w, tr)} Ouais, tu t’en souviens\u202F! Bon, une leçon, maintenant\u202F?`,
        cat: (w, tr) => `${says(w, tr)} Oui, c’est ça. Tu fais aussi une leçon\u202F?`,
        fox: (w, tr) => `${says(w, tr)} Ah, tu vois, tu le sais\u202F! Et une petite leçon, ça te dit\u202F?`,
        hedgehog: (w, tr) => `${says(w, tr)} oui, c’est ça… on fait une leçon\u202F?`,
      },
      quizWrong: {
        dog: (w, tr) => `${says(w, tr)} Pas grave, tu le reverras en leçon. On y va\u202F?`,
        cat: (w, tr) => `${says(w, tr)} C’est rien, on reverra ça en leçon.`,
        fox: (w, tr) => `${says(w, tr)} Bah, on te le redemandera\u202F! Allez, une leçon\u202F?`,
        hedgehog: (w, tr) => `${says(w, tr)} c’est pas grave… une leçon, peut-être\u202F?`,
      },
      yes: 'C’est parti', no: 'Pas maintenant', linkGone: 'Mince, ce lien marche plus du tout. Demandes-en un nouveau\u202F!',
      friendAsk: (n) => `${n || 'Quelqu’un'} veut apprendre avec toi\u202F! Ça s’appelle une série à deux\u00A0: un jour compte quand t’as fait une leçon et l’autre personne aussi. Elle verra juste ton nom et si t’as fait une leçon aujourd’hui, rien d’autre. Alors, ça te dit\u202F?`,
      friendYes: (n) => `Et voilà, ${n ? `${n} et toi, vous avez` : 'vous avez'} une série à deux\u202F! Elle est dans ton profil.`,
      friendNo: 'D’accord\u202F! Si tu changes d’avis, le lien marche deux semaines en tout.', friendSelf: 'Mais c’est ton lien à toi\u202F! Une série à deux, faut être deux, alors envoie-le à quelqu’un.', friendBusy: 'Ah mince, ça marche pas\u00A0: on peut avoir qu’une seule série à deux, et y en a déjà une, chez toi ou chez l’autre. Si c’est chez toi, tu peux la quitter dans ton profil.',
      sharedAsk: (n, count, l, sample) => `${n || 'Quelqu’un'} t’envoie ${words(count)}\u202F! Cours\u00A0: ${l.toLowerCase()}.\n\n${sample}\n\nAlors, je ${count === 1 ? 'l’ajoute' : 'les ajoute'}\u202F?`, sharedYes: 'Ajouter', sharedNo: 'D’accord, j’ajoute rien. Si tu changes d’avis, le lien marche deux semaines en tout.',
      failed: 'Oups, y a un truc qui a pas marché. Renvoie-moi ça un peu plus tard.', slow: 'Attends, attends, j’arrive pas à suivre\u202F! Laisse-moi une minute.', full: 'J’arrive plus à fermer ma sacoche, y a déjà 5\u202F000 mots dedans\u202F! Va en supprimer dans l’appli, ceux que tu connais depuis longtemps.',
      alreadyLearning: (w) => `«\u00A0${w}\u00A0», tu l’as déjà eu en leçon, alors d’ici, je peux pas l’enlever. Ça se fait dans l’appli, dans ta liste de mots.`, old: 'Ce bouton est trop vieux, il marche plus. Renvoie-moi le mot\u202F!',
    },
    week: (lessons, grown, hard) => `Salut\u202F! Alors, ta semaine\u00A0: ${many(lessons, 'leçon')}${grown ? `, et ${words(grown)} que tu connais mieux maintenant` : ''}\u202F!${hard ? `\n\nCelui que t’as le plus oublié, c’est ${hard.term} (${hard.translation}). T’inquiète, on va l’apprendre\u202F!` : '\n\nEt pas un seul mot vraiment dur, cool\u202F!'}\n\nOn fait une leçon\u202F?`,
    remindOff: 'D’accord, j’arrête les rappels. Si tu changes d’avis, envoie /remind, et je recommence.',
    remindOn: (h) => `Ça marche\u202F! Je t’envoie un rappel vers ${h.replace(/^0?(\d+):00/, '$1\u00A0h').replace(':', ' h ')} si l’objectif du jour est pas atteint. Pour arrêter, renvoie /remind.`,
    commands: { start: 'Ouvrir l’appli', help: 'Comment ça marche', remind: 'Activer ou couper les rappels' },
    go: 'Faire ma leçon',
    exported: (l) => `${l}\u00A0: tiens, tous tes mots sont là\u202F! C’est un tableau, ça s’ouvre partout. Tu peux aussi recopier les lignes dans l’appli.\n\nBretzel`,
  },
}
