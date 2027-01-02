// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in lines.ts: friends who answer each other.
export const story: Story = {
  letter: { title: 'Brief ohne Adresse', lines: [
    ['dog', 'worry', 'Tinka, schau mal, ein Brief! Der lag ganz unten in der Tasche, und es steht gar nicht drauf, für wen!'],
    ['cat', 'think', 'Wie lang liegt der da schon?'],
    ['dog', 'idle', 'Keine Ahnung! Machen wir ihn auf?'],
    ['cat', 'idle', 'Was? Nein. Der gehört uns doch gar nicht. Behalt ihn erst mal, vielleicht sucht ihn ja jemand.'],
  ] },
  headphones: { title: 'Die Kopfhörer', lines: [
    ['fox', 'think', 'Mucks, nimmst du die eigentlich auch mal ab? Oder schläfst du sogar damit?'],
    ['hedgehog', 'worry', 'nein … na ja, manchmal. ich schlaf ein, und die laufen noch'],
    ['fox', 'idle', 'Und was hörst du da? Lass mal hören!'],
    ['hedgehog', 'think', 'das ist … ach, nichts. erzähl ich dir ein andermal, okay?'],
  ] },
  pencil: { title: 'Der Rotstift', lines: [
    ['dog', 'happy', 'Oh, schöner Stift! Wo hast du den denn her, Tinka?'],
    ['cat', 'idle', 'Hat mir meine Lehrerin geschenkt. Damit hat sie immer meine Fehler angestrichen.'],
    ['dog', 'worry', 'Deine?! Wie, du hast Fehler gemacht?'],
    ['cat', 'think', 'Dreiundzwanzig in einem Diktat. Aber sag’s keinem.'],
  ] },
  button: { title: 'Unverkäuflich', lines: [
    ['hedgehog', 'think', 'was kostet denn der knopf da? der, der so allein liegt …'],
    ['fox', 'worry', 'Der? Nee, den verkauf ich nicht!'],
    ['hedgehog', 'worry', 'oh, entschuldige … ich dachte, du verkaufst alles'],
    ['fox', 'idle', 'Ach, da musst du dich doch nicht entschuldigen! Das ist halt mein allererster. Den hab ich gekriegt, als ich mein erstes Wort gelernt hab.'],
  ] },
  handwriting: { title: 'Die Handschrift', lines: [
    ['cat', 'think', 'Ich hab mir den Brief mal angeschaut, den ohne Adresse. Nur von außen, aufgemacht hab ich ihn nicht.'],
    ['dog', 'cheer', 'Und?! Was ist damit?'],
    ['cat', 'idle', 'Hinten steht „hallo“ drauf. Kleingeschrieben, und dahinter drei Punkte.'],
    ['dog', 'think', 'Drei Punkte … Moment mal, wer von uns schreibt denn so?'],
    ['hedgehog', 'worry', 'oh … ich muss los, ich hab noch was auf dem herd …'],
  ] },
  postcards: { title: 'Postkarten', lines: [
    ['fox', 'think', 'Kringel, das sind jetzt schon vierzig Postkarten von dir! Warum schreibst du mir denn, wir sehen uns doch jeden Tag?'],
    ['dog', 'happy', 'Na ja, falls du abends mal traurig bist und ich bin nicht da! Dann hast du wenigstens eine Karte zum Lesen.'],
    ['fox', 'sad', 'Ach, du … Ich hab was im Auge.'],
  ] },
  thunder: { title: 'Gewitter', lines: [
    ['hedgehog', 'worry', 'da draußen rumpelt’s … ganz schön laut …'],
    ['dog', 'cheer', 'Das ist doch nur der Donner! Du, darf ich mich zu dir setzen? Allein hab ich Angst!'],
    ['hedgehog', 'idle', 'du …? na ja … wenn du angst hast … setz dich …'],
    ['dog', 'happy', 'Puh, danke! Mit dir ist es gar nicht mehr so schlimm.'],
  ] },
  mistake: { title: 'Der Tippfehler', lines: [
    ['cat', 'worry', 'Das darf doch nicht wahr sein. Ich hab einen Tippfehler übersehen, auf meinem eigenen Zettel.'],
    ['fox', 'happy', 'Ach, das merkt doch keiner!'],
    ['cat', 'sad', 'Kringel hat’s gemerkt. Er hat den Zettel eingerahmt und druntergeschrieben: „Passiert sogar Tinka“.'],
    ['fox', 'celebrate', 'Ha! Oh, gib mir den, den häng ich bei mir auf!'],
    ['cat', 'idle', 'Nein, den kriegst du nicht. Der gefällt mir selber.'],
  ] },
  bell: { title: 'Die leise Klingel', lines: [
    ['fox', 'idle', 'Mucks, ich hab ’ne Türklingel für dich gefunden! Hör mal, so leise, da erschrickst nicht mal du.'],
    ['hedgehog', 'worry', 'oh … die ist wirklich leise. was kostet die denn?'],
    ['fox', 'worry', 'Sag einmal richtig laut Hallo zu mir, dann gehört sie dir! Ich hör dich sonst ja nie.'],
    ['hedgehog', 'happy', 'hallo … oh, war das zu laut?'],
    ['fox', 'happy', 'Genau richtig!'],
  ] },
  second: { title: 'Noch ein Brief', lines: [
    ['dog', 'cheer', 'Oh, noch ein Brief! Und wieder steht kein Name drauf! Den dürfen wir auch nicht aufmachen, oder?'],
    ['cat', 'think', 'Den schon. Der ist ja nicht mal zugeklebt.'],
    ['dog', 'think', 'Da steht nur ein einziges Wort drin: „{word}“! Sonst nichts!'],
    ['cat', 'idle', 'Ordentliche Schrift. Vielleicht lernt da auch jemand Wörter?'],
  ] },
  suspects: { title: 'Die Verdächtigen', lines: [
    ['cat', 'think', 'So, wer schreibt diese Briefe? Fira, bist du das?'],
    ['fox', 'worry', 'Ich? Ich komm doch einfach rüber und sag’s euch! Als ob ich extra Umschläge kaufe!'],
    ['cat', 'idle', 'Stimmt auch wieder. Kringel?'],
    ['dog', 'worry', 'Nein, ich war’s nicht! Ich hätt meinen Namen draufgeschrieben! Und die Adresse auch, ich bin doch Postbote!'],
    ['cat', 'think', 'Klar. Und warum sagt Mucks eigentlich den ganzen Tag nichts?'],
  ] },
  tape: { title: 'Was Mucks da hört', lines: [
    ['hedgehog', 'worry', 'na gut, hier … aber nicht lachen, okay?'],
    ['dog', 'think', 'Hä, das bin ja ich, ich lach da! Und ist das Fira? Wen schreit sie denn da so an?'],
    ['cat', 'worry', 'Moment, schnurr ich da? Wie, das hören alle?'],
    ['hedgehog', 'idle', 'ich nehm euch manchmal auf … abends allein ist es so still. dann mach ich das an, und ihr seid irgendwie alle da'],
    ['fox', 'sad', 'Na toll, jetzt hab ich schon wieder was im Auge …'],
  ] },
  confession: { title: 'Das Geständnis', lines: [
    ['hedgehog', 'worry', 'die briefe … die sind von mir. ich wollt euch allen auf einmal schreiben, und dann wusst ich nicht, was ich draufschreiben soll'],
    ['hedgehog', 'sad', 'ich kann ja nicht „an alle, die ich liebhab“ schreiben … wie soll man so was denn zustellen?'],
    ['dog', 'celebrate', 'Na, wie wohl! Ich bin doch Postbote! Schreib das einfach drauf, ich bring’s vorbei!'],
    ['cat', 'idle', 'Ist doch eine gute Adresse. Wir hätten schon gewusst, dass wir gemeint sind.'],
  ] },
  answer: { title: 'Die Antwort', lines: [
    ['fox', 'cheer', 'Kommt, wir schreiben Mucks zurück! Aber jeder nur ein Wort, sonst sitzen wir heute Nacht noch hier!'],
    ['dog', 'happy', 'Ich schreib „Umarmung“! Darf ich das achtmal schreiben?'],
    ['cat', 'think', 'Einmal reicht, Kringel. Dann schreib ich „zusammen“.'],
    ['fox', 'happy', 'Und ich schreib „gratis“! Das hab ich noch nie irgendwo draufgeschrieben!'],
    ['hedgehog', 'celebrate', 'ich hab’s gelesen … danke. darf ich heute bei euch sitzen? ohne kopfhörer'],
  ] },
  sign: { title: 'Das Schild', lines: [
    ['fox', 'think', 'So, wer war an meinem Schild? Gestern stand da „Wilkommen“, und jetzt „Willkommen“, mit zwei L!'],
    ['cat', 'idle', 'Ach. Ist mir gar nicht aufgefallen.'],
    ['fox', 'happy', 'Ja, klar, nicht aufgefallen! Mit Rotstift, übrigens!'],
    ['cat', 'think', 'Einen Rotstift haben viele. Hauptsache, jetzt stimmt’s.'],
  ] },
  sick: { title: 'Ein Tag ohne Kringel', lines: [
    ['dog', 'sad', 'Oje, ich glaub, ich bin krank … Und was ist mit den Briefen?'],
    ['cat', 'cheer', 'Machen wir. Du bleibst liegen.'],
    ['fox', 'cheer', 'Und trink Tee! Die Briefe für den Markt nehm ich mit, da muss ich eh hin!'],
    ['hedgehog', 'cheer', 'ich hab schon drei ausgetragen … und einmal sogar geklingelt, ganz allein'],
    ['dog', 'happy', 'Ganz allein? Echt? Mensch, Mucks, super!'],
  ] },
  goodDog: { title: '„An einen guten Hund“', lines: [
    ['dog', 'think', 'Hier ist ein Paket, da steht „An einen guten Hund“ drauf! Wer soll das denn sein?'],
    ['cat', 'idle', 'Kringel, wir haben nur einen Hund.'],
    ['fox', 'happy', 'Jetzt mach schon auf! An der Schleife hab ich den halben Tag rumgebastelt!'],
    ['dog', 'celebrate', 'Ich? Echt, für mich? Oh, eine neue Tasche! Mit einem Fach für jeden von euch! Ich heul gleich!'],
  ] },
  address: { title: 'Die Adresse', lines: [
    ['dog', 'think', 'Wisst ihr noch, der allererste Brief, der ohne Adresse? Den trag ich immer noch rum, ich hab ihn nie aufgemacht!'],
    ['hedgehog', 'idle', 'dann mach auf … innen steht, für wen er ist'],
    ['cat', 'think', 'Gib her, ich les vor. „danke, dass du da bist … mit dir macht das wörterlernen mehr spaß. ‚{word}‘ kann ich jetzt auch“.'],
    ['fox', 'happy', 'Oh, da unten steht noch was! „an die person, die das hier gerade liest“!'],
    ['dog', 'celebrate', 'Moment, das bist ja du! Hier, nimm! Juhu, doch noch zugestellt!'],
  ] },
  day7: { title: 'Sieben Tage', lines: [
    ['dog', 'celebrate', 'Hey, du lernst jetzt schon sieben Tage am Stück! Eine ganze Woche!'],
    ['cat', 'happy', 'Schon eine Woche? Das ging schnell.'],
    ['fox', 'cheer', 'Und da sitzen wir hier einfach rum? Ich hab Kuchen da!'],
    ['hedgehog', 'happy', 'oh, kuchen … was für einen?'],
  ] },
  day30: { title: 'Dreißig Tage', lines: [
    ['cat', 'celebrate', 'Moment mal, ist das schon ein Monat?'],
    ['dog', 'celebrate', 'Ein Monat! Dreißig Tage! Juhuuu!'],
    ['hedgehog', 'celebrate', 'juhu … nein, aber echt, das ist viel'],
    ['fox', 'celebrate', 'Und ob! So, wer holt die Torte?'],
  ] },
  day50: { title: 'Fünfzig Tage', lines: [
    ['fox', 'celebrate', 'Fünfzig Tage! Mucks, mach Musik an!'],
    ['hedgehog', 'happy', 'moment … ich hab da ein lied. hab ich selber gemacht, übrigens'],
    ['dog', 'celebrate', 'Selber gemacht? Cool! Los, wir tanzen!'],
  ] },
  day100: { title: 'Hundert Tage', lines: [
    ['dog', 'celebrate', 'Hundert! Hundert Tage! Hättet ihr das gedacht?!'],
    ['cat', 'celebrate', 'Ehrlich gesagt, nein.'],
    ['fox', 'celebrate', 'So, ich mach die Bude zu! Jetzt wird gefeiert!'],
    ['hedgehog', 'celebrate', 'wartet, ich nehm die kopfhörer ab … okay, gehen wir'],
  ] },
  day200: { title: 'Zweihundert Tage', lines: [
    ['hedgehog', 'celebrate', 'zweihundert tage … das ist ja mehr als ein halbes jahr'],
    ['cat', 'happy', 'Ja, hab ich auch grad ausgerechnet. Ganz schön viel.'],
    ['fox', 'celebrate', 'Das kannst du laut sagen! Ich schaff’s seit einem halben Jahr nicht, ein Regal aufzuhängen!'],
    ['dog', 'celebrate', 'Und, feiern wir jetzt? Ich hab da drüben Torte gesehen!'],
  ] },
  day365: { title: 'Ein ganzes Jahr', lines: [
    ['dog', 'celebrate', 'Ein Jahr! Du machst das jetzt schon ein ganzes Jahr!'],
    ['fox', 'celebrate', 'Wahnsinn! Und wir gehen dir immer noch nicht auf die Nerven?'],
    ['hedgehog', 'celebrate', 'na ja, du bist ja noch da … also wohl nicht'],
    ['cat', 'celebrate', 'Glückwunsch. Ich mach hier mal ein Komma, morgen geht’s ja weiter,'],
  ] },
}
