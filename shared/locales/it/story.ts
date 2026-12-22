// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in the lines: Tarallo shouts, Macchia says "Lei" and ends every sentence, Fira haggles, Bisbiglio whispers.
export const story: Story = {
  letter: { title: 'Senza indirizzo', lines: [
    ['dog', 'worry', "In fondo alla borsa c'è una lettera! Niente indirizzo, niente nome, niente francobollo!"],
    ['cat', 'think', 'Allora il mittente è distratto. O molto prudente.'],
    ['dog', 'idle', 'Un postino senza indirizzo è una coda senza cane! Me la porto dietro finché non trovo la porta!'],
    ['cat', 'idle', 'Non la sgualcisca. È buona carta.'],
  ] },
  headphones: { title: 'Le cuffie', lines: [
    ['fox', 'think', 'Bisbiglio, tesoro, ma almeno di notte te le togli? Ti faccio un bel prezzo su una custodia!'],
    ['hedgehog', 'worry', 'no… cioè sì… cioè, dormo piano…'],
    ['fox', 'idle', 'E che cosa suona, lì dentro?'],
    ['hedgehog', 'think', "è… una cosa mia. posso dirtelo un'altra volta…?"],
  ] },
  pencil: { title: 'La matita rossa', lines: [
    ['dog', 'happy', "Macchia, che bella matita! Chi te l'ha data?"],
    ['cat', 'idle', "Un regalo. Della mia maestra. L'aveva consumata quasi tutta sui miei quaderni."],
    ['dog', 'worry', 'Tu?! Facevi errori?!'],
    ['cat', 'think', 'Ventitré in un solo dettato. Non lo dica a nessuno. È un segreto ed è un record.'],
  ] },
  button: { title: 'Non è in vendita', lines: [
    ['hedgehog', 'think', 'Fira… quanto viene quel bottone? quello da solo, nel barattolo…'],
    ['fox', 'worry', 'Quello? Quello non è in vendita.'],
    ['hedgehog', 'worry', 'ma avevi detto che qui si vende tutto…'],
    ['fox', 'idle', "Tutto, tranne il primo. Me l'hanno dato per la primissima parola che non ho dimenticato!"],
  ] },
  handwriting: { title: 'La grafia', lines: [
    ['cat', 'think', 'Ho esaminato la Sua lettera. Da fuori. La posta altrui non si apre.'],
    ['dog', 'cheer', 'E allora? E allora?!'],
    ['cat', 'idle', "Sul retro c'è una sola parola: «ciao». Con la minuscola. E tre puntini."],
    ['dog', 'think', 'Tre puntini… Ma chi è, tra noi, che mette sempre tre puntini?!'],
    ['hedgehog', 'worry', 'oh… io vado… ho lasciato un nastro che gira…'],
  ] },
  postcards: { title: 'Cartoline', lines: [
    ['fox', 'think', 'Tarallo, ho quaranta tue cartoline sotto il banco! Perché scrivi, se ci vediamo tutti i giorni?'],
    ['dog', 'happy', 'Metti che una sera sei triste e io non ci sono! Ne tiri fuori una, e ci sono!'],
    ['fox', 'sad', "Ma va' là… Mi è entrato qualcosa nell'occhio. Polvere di mercato."],
  ] },
  thunder: { title: 'Il temporale', lines: [
    ['hedgehog', 'worry', 'fuori tuona… tuona tanto…'],
    ['dog', 'cheer', 'È solo il cielo che sposta i mobili! Posso sedermi vicino a te? Da solo ho paura!'],
    ['hedgehog', 'idle', 'tu…? beh… se hai paura… siediti…'],
    ['dog', 'happy', 'Grazie! Sei un riccio coraggiosissimo!'],
  ] },
  mistake: { title: 'Il refuso', lines: [
    ['cat', 'worry', 'Una catastrofe. Mi è sfuggito un refuso. In un mio biglietto.'],
    ['fox', 'happy', 'Ma chi vuoi che se ne accorga, tesoro!'],
    ['cat', 'sad', "Tarallo. L'ha incorniciato. Sotto ha scritto: «Anche Macchia ha la sua macchia»."],
    ['fox', 'celebrate', 'Ah! Per un quadretto così tirerei fuori i bottoni buoni!'],
    ['cat', 'idle', 'Non è in vendita. Ho chiesto di tenerlo io.'],
  ] },
  bell: { title: 'Il campanello', lines: [
    ['fox', 'idle', 'Tieni, Bisbiglio. Un campanello per la porta. Suona così piano che lo sentono solo gli amici.'],
    ['hedgehog', 'worry', 'quanto ti devo…?'],
    ['fox', 'worry', 'Un «buongiorno». Ad alta voce.'],
    ['hedgehog', 'happy', 'buongiorno… oh. mi è uscito…'],
    ['fox', 'happy', 'Allora siamo pari! E il resto non lo do!'],
  ] },
  second: { title: 'La seconda lettera', lines: [
    ['dog', 'cheer', "Un'altra! Sempre senza indirizzo! E dentro fruscia qualcosa!"],
    ['cat', 'think', 'La busta non è sigillata. Dunque leggere è permesso.'],
    ['dog', 'think', "C'è una parola sola: «{word}»!"],
    ['cat', 'idle', 'Bella parola. Scritta con cura. Qualcuno sta imparando insieme a noi.'],
  ] },
  suspects: { title: 'I sospettati', lines: [
    ['cat', 'think', 'Cominciamo gli interrogatori. Fira, è Lei che scrive lettere senza indirizzo?'],
    ['fox', 'worry', 'Io? E sprecare così un francobollo? Ma per chi mi hai presa!'],
    ['cat', 'idle', 'Convincente. Tarallo?'],
    ['dog', 'worry', 'Non sono stato io! Io avrei scritto tutto! Due volte! E ci avrei disegnato la mappa!'],
    ['cat', 'think', 'Ne resta uno. E sta zitto a voce altissima.'],
  ] },
  tape: { title: 'Che cosa suona', lines: [
    ['hedgehog', 'worry', 'va bene… ascoltate. però solo un pochino…'],
    ['dog', 'think', 'Ma questo… sono io! Che rido! E questa è Fira che litiga con un cartellino!'],
    ['cat', 'worry', 'E le mie fusa. Ero certa che non le avesse sentite nessuno.'],
    ['hedgehog', 'idle', "vi registro… quando sono solo e c'è troppo silenzio, schiaccio un tasto… e non c'è più…"],
    ['fox', 'sad', 'Di nuovo questa polvere di mercato…'],
  ] },
  confession: { title: 'La confessione', lines: [
    ['hedgehog', 'worry', 'le lettere… ero io. volevo scrivere a tutti insieme…'],
    ['hedgehog', 'sad', 'ma sulle buste non esiste un indirizzo come «a tutti quelli a cui voglio bene»…'],
    ['dog', 'celebrate', 'Esiste! Da adesso esiste! Il postino sono io, e dico di sì!'],
    ['cat', 'idle', "Dal punto di vista dell'ortografia, un indirizzo impeccabile."],
  ] },
  answer: { title: 'La risposta', lines: [
    ['fox', 'cheer', 'Rispondiamo a Bisbiglio! Una parola a testa, corta e di cuore!'],
    ['dog', 'happy', 'La mia è «abbraccio»! Posso scriverla otto volte?'],
    ['cat', 'think', 'La mia è «qui». Senza accento. Ho verificato.'],
    ['fox', 'happy', 'E la mia è «gratis». Lui lo sa, quanto mi costa!'],
    ['hedgehog', 'celebrate', "l'ho letta… oggi posso stare senza cuffie…?"],
  ] },
  sign: { title: "L'insegna", lines: [
    ['fox', 'think', "Chi mi ha corretto l'insegna stanotte? Ieri c'era scritto «Botega», oggi «Bottega»!"],
    ['cat', 'idle', 'Non ne ho idea. Il vento, suppongo.'],
    ['fox', 'happy', 'Un vento con la matita rossa?'],
    ['cat', 'think', 'Un vento che conosce le doppie. Ne soffiano così pochi.'],
  ] },
  sick: { title: 'Un giorno senza Tarallo', lines: [
    ['dog', 'sad', 'Etciù! Ho le zampe molli e il naso asciutto… E la posta?!'],
    ['cat', 'cheer', 'Resti a letto. Oggi consegniamo noi. Procedo in ordine alfabetico.'],
    ['fox', 'cheer', 'E io faccio il mercato! Consegna gratuita. Quasi!'],
    ['hedgehog', 'cheer', 'io ho portato tre lettere… e una volta ho suonato io il campanello…'],
    ['dog', 'happy', 'Sono il malato più sano del mondo!'],
  ] },
  goodDog: { title: '«A un bravo cane»', lines: [
    ['dog', 'think', "C'è un pacco con scritto «A un bravo cane»! Chi sarà mai?!"],
    ['cat', 'idle', "Ho consultato l'elenco dei bravi cani. Contiene un nome solo."],
    ['fox', 'happy', 'E aprilo, tesoro! Per quel fiocco ci ho messo mezza giornata!'],
    ['dog', 'celebrate', 'Una borsa nuova! Con una tasca per ognuno di voi! Adesso piango e poi vi lecco tutti!'],
  ] },
  address: { title: "L'indirizzo", lines: [
    ['dog', 'think', "Vi ricordate la prima lettera, quella senza indirizzo? Non l'ho mai aperta!"],
    ['hedgehog', 'idle', 'adesso puoi… so per chi è…'],
    ['cat', 'think', 'Leggo. «Grazie di esserci. Con te le parole suonano in un altro modo. Per esempio “{word}”.»'],
    ['fox', 'happy', "E l'indirizzo c'è, qua sotto: «A chi sta leggendo proprio adesso»!"],
    ['dog', 'celebrate', 'Consegnata! A mano! La lettera più importante della mia vita!'],
  ] },
  day7: { title: 'Sette giorni', lines: [
    ['dog', 'celebrate', 'Una settimana! Tutta di fila! Ho spuntato ogni singola porta!'],
    ['cat', 'happy', "Sette giorni. Non è più un capriccio. È un'abitudine."],
    ['fox', 'cheer', 'Offro io da bere! Tè! Costa poco, ma scotta che è un piacere!'],
    ['hedgehog', 'happy', 'ci ho registrati mentre facevamo festa… sarà la traccia numero sette…'],
  ] },
  day30: { title: 'Trenta giorni', lines: [
    ['cat', 'celebrate', 'Trenta giorni. Chiudo il taccuino e apro un registro vero.'],
    ['dog', 'celebrate', 'Un mese! Ho consumato quattro suole e lo rifarei subito!'],
    ['hedgehog', 'celebrate', 'oggi ho detto «evviva» con la voce normale… avete sentito…?'],
    ['fox', 'celebrate', 'Sentito, tesoro! Ti ha sentito tutto il mercato!'],
  ] },
  day50: { title: 'Cinquanta giorni', lines: [
    ['fox', 'celebrate', "Cinquanta! Da me una cosa così vale una sedia, un caffè e la fila di gente che ti chiede l'autografo!"],
    ['hedgehog', 'happy', 'cinquanta giorni… ne ho fatto una melodia. è corta, ma saltella…'],
    ['dog', 'celebrate', 'Si balla! Guido io! Occhio alla coda!'],
  ] },
  day100: { title: 'Cento giorni', lines: [
    ['dog', 'celebrate', 'Cento! Li ho contati sulle mie zampe, poi sui francobolli, poi sulle zampe degli altri!'],
    ['cat', 'celebrate', 'Cento giorni. Mi alzo in piedi. Non mi alzo quasi mai.'],
    ['fox', 'celebrate', 'Chiudo la bottega per festeggiare! È la prima volta, segnatevi la data!'],
    ['hedgehog', 'celebrate', 'mi sono tolto le cuffie… questo voglio sentirlo dal vivo…'],
  ] },
  day200: { title: 'Duecento giorni', lines: [
    ['hedgehog', 'celebrate', 'duecento… è come cento, due volte. però scalda di più…'],
    ['cat', 'happy', 'Ho cominciato un libro su di Lei. Finora non ho dovuto correggere niente.'],
    ['fox', 'celebrate', 'La prima edizione la vendo io! Prenotata!'],
    ['dog', 'celebrate', "E io la consegno! A tutti gli indirizzi! E anche a chi l'indirizzo non ce l'ha!"],
  ] },
  day365: { title: 'Un anno intero', lines: [
    ['dog', 'celebrate', 'Un anno! Abbiamo visto primavera, estate, autunno, inverno e quella pozzanghera gigantesca!'],
    ['fox', 'celebrate', 'In un anno non ho avuto clientela più fedele! E guarda che non sto contrattando!'],
    ['hedgehog', 'celebrate', 'ho riascoltato la prima cassetta e poi quella di oggi… adesso hai una voce più sicura…'],
    ['cat', 'celebrate', 'Trecentosessantacinque giorni. Il punto non lo metto. Qui ci vuole una virgola,'],
  ] },
}
