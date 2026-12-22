// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in the lines: Kringel shouts, Tinka says Sie and ends with a full stop, Fira haggles, Mucks whispers in small letters.
export const story: Story = {
  letter: { title: 'Brief ohne Adresse', lines: [
    ['dog', 'worry', 'Ganz unten in der Tasche liegt ein Brief! Keine Adresse, kein Name, keine Marke!'],
    ['cat', 'think', 'Dann ist der Absender zerstreut. Oder sehr vorsichtig.'],
    ['dog', 'idle', 'Ein Postbote ohne Adresse ist wie ein Wedeln ohne Hund! Ich trag ihn bei mir, bis ich die Tür finde!'],
    ['cat', 'idle', 'Knicken Sie ihn nicht. Das ist gutes Papier.'],
  ] },
  headphones: { title: 'Die Kopfhörer', lines: [
    ['fox', 'think', 'Mucks, Schätzchen, nimmst du die Dinger nachts mal ab? Ich hätte da ein hübsches Etui!'],
    ['hedgehog', 'worry', 'nein … also ja … also, ich schlafe leise …'],
    ['fox', 'idle', 'Was läuft da eigentlich?'],
    ['hedgehog', 'think', 'das ist … privat. darf ich’s dir später sagen …?'],
  ] },
  pencil: { title: 'Der Rotstift', lines: [
    ['dog', 'happy', 'Tinka, so ein schöner Stift! Wo hast du den her?'],
    ['cat', 'idle', 'Ein Geschenk. Von meiner Lehrerin. Sie hatte ihn an meinen Heften fast aufgebraucht.'],
    ['dog', 'worry', 'Du?! Du hast Fehler gemacht?!'],
    ['cat', 'think', 'Dreiundzwanzig in einem Diktat. Sagen Sie es niemandem. Es ist ein Geheimnis und ein Rekord.'],
  ] },
  button: { title: 'Unverkäuflich', lines: [
    ['hedgehog', 'think', 'Fira … was kostet der knopf da? der im glas, ganz für sich …'],
    ['fox', 'worry', 'Der? Der ist nicht zu verkaufen.'],
    ['hedgehog', 'worry', 'du hast doch gesagt, du verkaufst alles …'],
    ['fox', 'idle', 'Alles außer dem ersten. Den hab ich für das allererste Wort gekriegt, das ich nicht vergessen hab!'],
  ] },
  handwriting: { title: 'Die Handschrift', lines: [
    ['cat', 'think', 'Ich habe Ihren Brief ohne Adresse untersucht. Von außen. Fremde Post öffnet man nicht.'],
    ['dog', 'cheer', 'Und? Und?!'],
    ['cat', 'idle', 'Hinten steht ein einziges Wort: „hallo“. Kleingeschrieben. Und drei Punkte.'],
    ['dog', 'think', 'Drei Punkte … Wer macht denn bei uns immer drei Punkte?!'],
    ['hedgehog', 'worry', 'oh … ich muss los … bei mir läuft noch ein band …'],
  ] },
  postcards: { title: 'Postkarten', lines: [
    ['fox', 'think', 'Kringel, unter meiner Theke liegen vierzig Postkarten von dir! Warum schreibst du, wenn wir uns jeden Tag sehen?'],
    ['dog', 'happy', 'Falls du abends mal traurig bist und ich nicht da bin! Dann ziehst du eine raus, und schon bin ich da!'],
    ['fox', 'sad', 'Ach, hör auf, du … Ich hab was im Auge. Marktstaub.'],
  ] },
  thunder: { title: 'Gewitter', lines: [
    ['hedgehog', 'worry', 'da draußen grummelt es … ziemlich doll …'],
    ['dog', 'cheer', 'Das ist nur der Himmel, der rückt Möbel! Darf ich mich zu dir setzen? Allein hab ich Angst!'],
    ['hedgehog', 'idle', 'du …? na ja … wenn du angst hast … dann setz dich …'],
    ['dog', 'happy', 'Danke! Du bist ein sehr mutiger Igel!'],
  ] },
  mistake: { title: 'Der Druckfehler', lines: [
    ['cat', 'worry', 'Eine Katastrophe. Ich habe einen Tippfehler übersehen. In meiner eigenen Notiz.'],
    ['fox', 'happy', 'Den merkt doch keiner, Schätzchen!'],
    ['cat', 'sad', 'Kringel hat ihn bemerkt. Er hat ihn eingerahmt. Darunter steht: „Auch Tinka ist nur ein Mensch“.'],
    ['fox', 'celebrate', 'Ha! Für den Rahmen leg ich gute Knöpfe hin!'],
    ['cat', 'idle', 'Er ist unverkäuflich. Ich habe darum gebeten, dass er hängen bleibt.'],
  ] },
  bell: { title: 'Die leise Klingel', lines: [
    ['fox', 'idle', 'Da, Mucks. Eine Türklingel. Die ist so leise, dass nur Freunde sie hören.'],
    ['hedgehog', 'worry', 'was bin ich dir schuldig …?'],
    ['fox', 'worry', 'Ein „Guten Morgen“. Aber laut.'],
    ['hedgehog', 'happy', 'guten morgen … oh. es ist rausgekommen …'],
    ['fox', 'happy', 'Damit sind wir quitt! Wechselgeld gibt’s keins!'],
  ] },
  second: { title: 'Der zweite Brief', lines: [
    ['dog', 'cheer', 'Noch einer! Wieder ohne Adresse! Und drinnen raschelt was!'],
    ['cat', 'think', 'Der Umschlag ist nicht zugeklebt. Lesen ist demnach gestattet.'],
    ['dog', 'think', 'Da steht nur ein einziges Wort: „{word}“!'],
    ['cat', 'idle', 'Ein gutes Wort. Mit Sorgfalt geschrieben. Da lernt jemand mit uns mit.'],
  ] },
  suspects: { title: 'Die Verdächtigen', lines: [
    ['cat', 'think', 'Ich eröffne das Verhör. Fira, schreiben Sie Briefe ohne Adresse?'],
    ['fox', 'worry', 'Ich? Und die schöne Marke verschwenden? Wofür hältst du mich!'],
    ['cat', 'idle', 'Überzeugend. Kringel?'],
    ['dog', 'worry', 'Ich war’s nicht! Ich hätte alles draufgeschrieben! Doppelt! Und einen Lageplan gemalt!'],
    ['cat', 'think', 'Dann bleibt nur einer. Und der schweigt gerade sehr laut.'],
  ] },
  tape: { title: 'Was da läuft', lines: [
    ['hedgehog', 'worry', 'na gut … hört rein. aber nur kurz …'],
    ['dog', 'think', 'Das bin ja … ich! Ich lache da! Und das ist Fira, die mit einem Preisschild schimpft!'],
    ['cat', 'worry', 'Und mein Schnurren. Ich war sicher, das hätte niemand gehört.'],
    ['hedgehog', 'idle', 'ich nehme euch auf … wenn’s mir allein zu still ist, drück ich auf play, und dann ist es nicht mehr still …'],
    ['fox', 'sad', 'Schon wieder dieser Marktstaub …'],
  ] },
  confession: { title: 'Das Geständnis', lines: [
    ['hedgehog', 'worry', 'die briefe … die sind von mir. ich wollte allen auf einmal schreiben …'],
    ['hedgehog', 'sad', 'aber so eine adresse gibt es ja nicht: „an alle, die ich gernhab“ …'],
    ['dog', 'celebrate', 'Gibt es wohl! Ab jetzt! Ich bin der Postbote, ich darf das!'],
    ['cat', 'idle', 'Orthografisch eine einwandfreie Adresse.'],
  ] },
  answer: { title: 'Die Antwort', lines: [
    ['fox', 'cheer', 'Wir schreiben Mucks zurück! Jeder ein Wort, kurz und von Herzen!'],
    ['dog', 'happy', 'Meins ist „Umarmung“! Darf ich es achtmal schreiben?'],
    ['cat', 'think', 'Meines lautet „hier“. Geprüft. Keine Fehler.'],
    ['fox', 'happy', 'Und meins ist „geschenkt“! Er weiß, was mich das gekostet hat!'],
    ['hedgehog', 'celebrate', 'ich hab’s gelesen … darf ich heute mal ohne kopfhörer …?'],
  ] },
  sign: { title: 'Das Schild', lines: [
    ['fox', 'think', 'Wer war nachts an meinem Schild? Gestern stand da „Fira’s Bude“, heute steht da „Firas Bude“!'],
    ['cat', 'idle', 'Ich habe keine Ahnung. Der Apostroph wird wohl weggeweht sein.'],
    ['fox', 'happy', 'Von einem Wind mit Rotstift?'],
    ['cat', 'think', 'Ein gebildeter Wind. Man trifft so selten einen.'],
  ] },
  sick: { title: 'Ein Tag ohne Kringel', lines: [
    ['dog', 'sad', 'Hatschi! Pfoten wie Pudding, Nase ganz trocken … Und wer bringt die Post?!'],
    ['cat', 'cheer', 'Bleiben Sie liegen. Heute tragen wir aus. Ich gehe alphabetisch vor.'],
    ['fox', 'cheer', 'Und ich übernehm den Markt! Ganz ohne Zustellgebühr! Fast!'],
    ['hedgehog', 'cheer', 'ich hab drei briefe ausgetragen … und einmal sogar selbst geklingelt …'],
    ['dog', 'happy', 'Ich bin der gesündeste kranke Hund der Welt!'],
  ] },
  goodDog: { title: '„An einen guten Hund“', lines: [
    ['dog', 'think', 'Hier ist ein Paket, da steht „An einen guten Hund“! Wer kann das bloß sein?!'],
    ['cat', 'idle', 'Ich habe die Liste der guten Hunde geprüft. Sie hat einen Eintrag.'],
    ['fox', 'happy', 'Nun mach schon auf, Schätzchen! An der Schleife hab ich den halben Tag gesessen!'],
    ['dog', 'celebrate', 'Eine neue Tasche! Mit einem Fach für jeden von euch! Ich muss gleich heulen und dann alle abschlecken!'],
  ] },
  address: { title: 'Die Adresse', lines: [
    ['dog', 'think', 'Wisst ihr noch, der allererste Brief ohne Adresse? Den hab ich nie aufgemacht!'],
    ['hedgehog', 'idle', 'jetzt darfst du … ich weiß, für wen er ist …'],
    ['cat', 'think', 'Ich lese vor. „danke, dass du kommst. mit dir klingen die wörter anders. zum beispiel ‚{word}‘ …“'],
    ['fox', 'happy', 'Und da unten steht ja doch eine Adresse: „an dich, weil du das hier gerade liest“!'],
    ['dog', 'celebrate', 'Zugestellt! Persönlich! Der wichtigste Brief meines Lebens!'],
  ] },
  day7: { title: 'Sieben Tage', lines: [
    ['dog', 'celebrate', 'Eine Woche! Eine ganze Woche am Stück! Ich hab jede Tür abgehakt!'],
    ['cat', 'happy', 'Sieben Tage. Das ist keine Laune mehr. Das ist eine Gewohnheit.'],
    ['fox', 'cheer', 'Die Runde geht auf mich! Tee für alle! Der ist billig, aber heiß!'],
    ['hedgehog', 'happy', 'ich hab aufgenommen, wie wir uns freuen … das wird spur sieben …'],
  ] },
  day30: { title: 'Dreißig Tage', lines: [
    ['cat', 'celebrate', 'Dreißig Tage. Ich klappe den Notizblock zu und schlage ein dickes Heft auf.'],
    ['dog', 'celebrate', 'Ein Monat! Zwei Paar Sohlen hab ich durchgelaufen, und um keine ist es schade!'],
    ['hedgehog', 'celebrate', 'ich hab heute „hurra“ gesagt, mit normaler stimme … habt ihr’s gehört …?'],
    ['fox', 'celebrate', 'Haben wir, Schätzchen! Der ganze Markt hat’s gehört!'],
  ] },
  day50: { title: 'Fünfzig Tage', lines: [
    ['fox', 'celebrate', 'Fünfzig! Dafür gibt’s bei mir einen Stuhl, ein Tässchen Kaffee und eine Schlange für Autogramme!'],
    ['hedgehog', 'happy', 'fünfzig tage … ich hab eine melodie draus gemacht. kurz, aber sie hüpft …'],
    ['dog', 'celebrate', 'Wir tanzen! Ich führe! Achtung, hinten wedelt’s!'],
  ] },
  day100: { title: 'Hundert Tage', lines: [
    ['dog', 'celebrate', 'Hundert! Erst hab ich an den Pfoten gezählt, dann an Briefmarken, dann an fremden Pfoten!'],
    ['cat', 'celebrate', 'Hundert Tage. Ich stehe auf. Ich stehe fast nie auf.'],
    ['fox', 'celebrate', 'Heute bleibt die Bude zu, es wird gefeiert! Zum ersten Mal überhaupt, merkt euch das Datum!'],
    ['hedgehog', 'celebrate', 'ich hab die kopfhörer abgenommen … das hier will ich in echt hören …'],
  ] },
  day200: { title: 'Zweihundert Tage', lines: [
    ['hedgehog', 'celebrate', 'zweihundert … das ist wie hundert, nur zweimal. und wärmer …'],
    ['cat', 'happy', 'Ich habe ein Buch über Sie begonnen. Bislang ohne eine einzige Korrektur.'],
    ['fox', 'celebrate', 'Die erste Auflage verkauf aber ich!'],
    ['dog', 'celebrate', 'Und ich trag sie aus! An alle Adressen! Und an alle, die keine haben!'],
  ] },
  day365: { title: 'Ein ganzes Jahr', lines: [
    ['dog', 'celebrate', 'Ein Jahr! Frühling, Sommer, Herbst, Winter und diese eine riesige Pfütze, alles zusammen erlebt!'],
    ['fox', 'celebrate', 'Die treueste Kundschaft des ganzen Jahres! Und diesmal will ich dir nichts verkaufen!'],
    ['hedgehog', 'celebrate', 'ich hab das erste band gehört und dann das von heute … du klingst jetzt viel sicherer …'],
    ['cat', 'celebrate', 'Dreihundertfünfundsechzig Tage. Einen Punkt setze ich nicht. Hier gehört ein Komma hin,'],
  ] },
}
