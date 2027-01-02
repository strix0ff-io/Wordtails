// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in lines.ts: friends who answer each other.
export const story: Story = {
  letter: { title: 'Senza indirizzo', lines: [
    ['dog', 'worry', "Macchia, guarda, una lettera! Era in fondo alla borsa, e non c'è scritto per chi è!"],
    ['cat', 'think', 'E da quanto sta lì?'],
    ['dog', 'idle', 'Boh, non ne ho idea! La apriamo?'],
    ['cat', 'idle', 'Ma no, scherzi? Non è nostra. Per ora tienila tu, magari qualcuno la sta cercando.'],
  ] },
  headphones: { title: 'Le cuffie', lines: [
    ['fox', 'think', 'Bisbiglio, ma tu le cuffie non te le togli mai? Ci dormi pure?'],
    ['hedgehog', 'worry', 'no… cioè, a volte. mi addormento e restano accese'],
    ['fox', 'idle', 'E che ascolti? Dai, fammi sentire!'],
    ['hedgehog', 'think', "mah… niente di che. te lo dico un'altra volta, va bene?"],
  ] },
  pencil: { title: 'La matita rossa', lines: [
    ['dog', 'happy', "Uh, che bella matita! Macchia, dove l'hai presa?"],
    ['cat', 'idle', "Me l'ha regalata la mia maestra. Ci correggeva i miei quaderni."],
    ['dog', 'worry', 'I tuoi?! Ma perché, facevi errori?'],
    ['cat', 'think', 'Ventitré in un dettato. Non dirlo a nessuno.'],
  ] },
  button: { title: 'Non è in vendita', lines: [
    ['hedgehog', 'think', 'quanto costa quel bottone? quello lì da solo…'],
    ['fox', 'worry', 'Quello? No, quello non lo vendo!'],
    ['hedgehog', 'worry', 'ah, scusa… pensavo che vendessi tutto'],
    ['fox', 'idle', "Ma di che ti scusi! È che quello è il mio primo bottone. Me l'hanno dato quando ho imparato la prima parola."],
  ] },
  handwriting: { title: 'La calligrafia', lines: [
    ['cat', 'think', "Ho dato un'occhiata a quella lettera, quella senza indirizzo. Solo da fuori, non l'ho aperta."],
    ['dog', 'cheer', "E allora?! Che c'è scritto?"],
    ['cat', 'idle', "Dietro c'è scritto «ciao…». Tutto minuscolo, e con tre puntini."],
    ['dog', 'think', 'Tre puntini… Aspetta, ma chi è che scrive così?'],
    ['hedgehog', 'worry', "oh… io vado, ho lasciato l'acqua sul fuoco…"],
  ] },
  postcards: { title: 'Le cartoline', lines: [
    ['fox', 'think', 'Tarallo, di cartoline tue ne ho già quaranta! Ma perché mi scrivi, se ci vediamo tutti i giorni?'],
    ['dog', 'happy', 'E se una sera sei triste e io non ci sono? Almeno ti leggi una cartolina!'],
    ['fox', 'sad', "Ma smettila… Mi è entrato qualcosa nell'occhio."],
  ] },
  thunder: { title: 'Il temporale', lines: [
    ['hedgehog', 'worry', 'fuori tuona… tuona forte…'],
    ['dog', 'cheer', 'Ma è solo un tuono! Senti, posso stare qui con te? Da solo ho paura!'],
    ['hedgehog', 'idle', 'tu…? beh… se hai paura… siediti…'],
    ['dog', 'happy', 'Ah, grazie! Con te fa meno paura.'],
  ] },
  mistake: { title: 'Un errore', lines: [
    ['cat', 'worry', 'Che disastro. Mi è scappato un errore, e proprio in un biglietto mio.'],
    ['fox', 'happy', 'Ma chi vuoi che se ne accorga!'],
    ['cat', 'sad', "Tarallo. L'ha incorniciato, e sotto ci ha scritto: «Anche Macchia sbaglia»."],
    ['fox', 'celebrate', 'Ah ah! Dammelo, che lo appendo in bottega!'],
    ['cat', 'idle', 'No, lo tengo io. Mi piace.'],
  ] },
  bell: { title: 'Il campanello', lines: [
    ['fox', 'idle', 'Bisbiglio, ti ho trovato un campanello per la porta! Senti, suona pianissimo, non ti spaventi neanche tu.'],
    ['hedgehog', 'worry', 'oh… è vero, suona piano. quanto costa?'],
    ['fox', 'worry', 'Tu salutami, ma bello forte, ed è tuo! Che non ti sento mai.'],
    ['hedgehog', 'happy', 'ciao… oh, era troppo forte?'],
    ['fox', 'happy', 'Era perfetto!'],
  ] },
  second: { title: "Un'altra lettera", lines: [
    ['dog', 'cheer', "Oh, un'altra lettera! E anche qui non c'è scritto per chi è! Neanche questa si può aprire, vero?"],
    ['cat', 'think', 'Questa sì. Non è neanche chiusa.'],
    ['dog', 'think', "C'è una parola sola: «{word}»! E basta!"],
    ['cat', 'idle', 'Bella calligrafia. Sarà qualcun altro che impara le parole?'],
  ] },
  suspects: { title: 'I sospettati', lines: [
    ['cat', 'think', 'Allora, chi le scrive queste lettere? Fira, sei tu?'],
    ['fox', 'worry', 'Io? Ma se ho qualcosa da dire, vengo e lo dico! Figurati se mi metto a comprare le buste!'],
    ['cat', 'idle', 'In effetti. Tarallo?'],
    ['dog', 'worry', "No, no, io no! Io avrei firmato! E l'indirizzo ce l'avrei messo, faccio il postino!"],
    ['cat', 'think', 'Giusto. E Bisbiglio, perché è tutto il giorno che non parla?'],
  ] },
  tape: { title: "Che c'è nelle cuffie", lines: [
    ['hedgehog', 'worry', 'va bene, ecco… però non ridete, ok?'],
    ['dog', 'think', "Ehi, ma sono io che rido! E questa che urla è Fira? Ma con chi ce l'ha?"],
    ['cat', 'worry', 'Aspetta, queste sono le mie fusa? Ma quindi le sentono tutti?'],
    ['hedgehog', 'idle', 'ogni tanto vi registro… la sera da solo mi annoio. allora vi riascolto, e sembra che siate tutti qui'],
    ['fox', 'sad', "Ecco, mi è entrato di nuovo qualcosa nell'occhio…"],
  ] },
  confession: { title: 'La confessione', lines: [
    ['hedgehog', 'worry', 'le lettere… le ho scritte io. volevo scrivere a tutti insieme, e non sapevo cosa mettere sulla busta'],
    ['hedgehog', 'sad', 'mica posso scriverci «a tutti quelli a cui voglio bene»… come si fa a consegnarla?'],
    ['dog', 'celebrate', 'Come si fa? Ma se faccio il postino! Tu scrivi così, e io la porto!'],
    ['cat', 'idle', "È un indirizzo normalissimo. L'avremmo capito che era per noi."],
  ] },
  answer: { title: 'La risposta', lines: [
    ['fox', 'cheer', 'Rispondiamo a Bisbiglio! Però una parola a testa, se no facciamo notte!'],
    ['dog', 'happy', 'Io scrivo «abbraccio»! Posso scriverlo otto volte?'],
    ['cat', 'think', 'Una basta, Tarallo. Io allora scrivo «insieme».'],
    ['fox', 'happy', 'E io «gratis»! Mai scritto in vita mia!'],
    ['hedgehog', 'celebrate', "ho letto… grazie. oggi posso stare un po' con voi? senza cuffie"],
  ] },
  sign: { title: "L'insegna", lines: [
    ['fox', 'think', "Allora, chi mi ha corretto l'insegna? Ieri c'era scritto «Botega», e adesso «Bottega»!"],
    ['cat', 'idle', 'Ma dai. Non ci avevo fatto caso.'],
    ['fox', 'happy', 'Sì, certo, non ci avevi fatto caso! È corretta con la matita rossa, sai?'],
    ['cat', 'think', "Ce l'hanno in tanti, una matita rossa. Almeno adesso è giusta."],
  ] },
  sick: { title: 'Un giorno senza Tarallo', lines: [
    ['dog', 'sad', 'Uffa, mi sa che sono malato… E le lettere?'],
    ['cat', 'cheer', 'Le portiamo noi. Tu stai a letto.'],
    ['fox', 'cheer', 'E bevi il tè! Quelle del mercato le porto io, tanto ci devo andare!'],
    ['hedgehog', 'cheer', 'io ne ho già portate tre… e una volta ho anche suonato il campanello, da solo'],
    ['dog', 'happy', 'Da solo? Ma dai! Bisbiglio, sei stato bravissimo!'],
  ] },
  goodDog: { title: '«A un bravo cane»', lines: [
    ['dog', 'think', "C'è un pacco, e sopra c'è scritto «A un bravo cane»! E chi sarà?"],
    ['cat', 'idle', "Tarallo, di cani qui ce n'è uno solo."],
    ['fox', 'happy', 'Ma aprilo, dai! Per quel fiocco ci ho messo mezza giornata!'],
    ['dog', 'celebrate', 'È per me? Davvero? Oh, una borsa nuova! Con una tasca per ognuno di voi! Adesso piango!'],
  ] },
  address: { title: "L'indirizzo", lines: [
    ['dog', 'think', "Vi ricordate la primissima lettera, quella senza indirizzo? Ce l'ho ancora qui, non l'ho mai aperta!"],
    ['hedgehog', 'idle', "e aprila… dentro c'è scritto per chi è"],
    ['cat', 'think', "Da' qua, leggo io. «grazie che ci sei… con te è più bello imparare le parole. adesso so anche “{word}”»."],
    ['fox', 'happy', "Uh, qui sotto c'è scritto ancora qualcosa! «a chi sta leggendo in questo momento»!"],
    ['dog', 'celebrate', "Ma allora è per te! Tieni! Evviva, alla fine l'ho consegnata!"],
  ] },
  day7: { title: 'Sette giorni', lines: [
    ['dog', 'celebrate', 'Ehi, è una settimana che studi tutti i giorni! Una settimana!'],
    ['cat', 'happy', "Già una settimana? Non me n'ero neanche accorta."],
    ['fox', 'cheer', 'E che ci facciamo qui seduti? Ho fatto una crostata!'],
    ['hedgehog', 'happy', 'oh, la crostata… con che marmellata?'],
  ] },
  day30: { title: 'Trenta giorni', lines: [
    ['cat', 'celebrate', 'Un attimo, è già un mese?'],
    ['dog', 'celebrate', 'Un mese! Trenta giorni! Evvivaaa!'],
    ['hedgehog', 'celebrate', 'evviva… no, davvero, sono tanti'],
    ['fox', 'celebrate', 'Eh, direi! Allora, chi va a prendere la torta?'],
  ] },
  day50: { title: 'Cinquanta giorni', lines: [
    ['fox', 'celebrate', "Cinquanta giorni! Bisbiglio, metti un po' di musica!"],
    ['hedgehog', 'happy', "un attimo… ho una canzone qui. cioè, l'ho scritta io"],
    ['dog', 'celebrate', "L'hai scritta tu? Che forte! Dai, si balla!"],
  ] },
  day100: { title: 'Cento giorni', lines: [
    ['dog', 'celebrate', 'Cento! Cento giorni! Ma vi rendete conto?!'],
    ['cat', 'celebrate', 'Sinceramente no.'],
    ['fox', 'celebrate', 'Basta, chiudo la bottega! Andiamo a festeggiare!'],
    ['hedgehog', 'celebrate', 'aspettate, mi tolgo le cuffie… ecco, andiamo'],
  ] },
  day200: { title: 'Duecento giorni', lines: [
    ['hedgehog', 'celebrate', 'duecento giorni… sono più di sei mesi'],
    ['cat', 'happy', "Sì, ho fatto il conto anch'io. Sono tanti."],
    ['fox', 'celebrate', 'Eccome! Io in sei mesi non ho neanche montato una mensola!'],
    ['dog', 'celebrate', 'E quindi si festeggia, no? Di là ho visto una torta!'],
  ] },
  day365: { title: 'Un anno intero', lines: [
    ['dog', 'celebrate', 'Un anno! Un anno intero, ma ci pensi?!'],
    ['fox', 'celebrate', 'Mamma mia! E non ne hai ancora abbastanza di noi?'],
    ['hedgehog', 'celebrate', 'beh, se sei ancora qui… mi sa di no'],
    ['cat', 'celebrate', 'Complimenti. Ci metto una virgola, tanto domani si continua,'],
  ] },
}
