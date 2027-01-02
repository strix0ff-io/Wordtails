// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in lines.ts: friends who answer each other.
export const story: Story = {
  letter: { title: 'Une lettre sans adresse', lines: [
    ['dog', 'worry', 'Rature, regarde, une lettre\u202F! Elle était au fond de ma sacoche, et y a pas écrit pour qui c’est\u202F!'],
    ['cat', 'think', 'Elle est là depuis longtemps\u202F?'],
    ['dog', 'idle', 'Aucune idée\u202F! On l’ouvre\u202F?'],
    ['cat', 'idle', 'Ah non. Elle est pas à nous. Garde-la pour l’instant, quelqu’un la cherche peut-être.'],
  ] },
  headphones: { title: 'Le casque', lines: [
    ['fox', 'think', 'Murmure, tu l’enlèves, des fois, ce casque\u202F? Tu dors avec, ou quoi\u202F?'],
    ['hedgehog', 'worry', 'non… enfin, des fois. je m’endors, et ça tourne encore'],
    ['fox', 'idle', 'Et y a quoi, là-dedans\u202F? Fais écouter\u202F!'],
    ['hedgehog', 'think', 'c’est… rien de spécial. je te raconterai une autre fois, d’accord\u202F?'],
  ] },
  pencil: { title: 'Le crayon rouge', lines: [
    ['dog', 'happy', 'Oh, il est beau, ce crayon\u202F! Tu l’as eu où, Rature\u202F?'],
    ['cat', 'idle', 'C’est ma prof de français qui me l’a donné. Elle corrigeait mes cahiers avec.'],
    ['dog', 'worry', 'Tes cahiers\u202F?! Attends, tu faisais des fautes\u202F?'],
    ['cat', 'think', 'Vingt-trois, dans une seule dictée. Et tu le dis à personne.'],
  ] },
  button: { title: 'Pas à vendre', lines: [
    ['hedgehog', 'think', 'il coûte combien, ce bouton\u202F? celui qui est tout seul, là…'],
    ['fox', 'worry', 'Celui-là\u202F? Ah non, celui-là, je le vends pas\u202F!'],
    ['hedgehog', 'worry', 'oh, pardon… je croyais que tout était à vendre'],
    ['fox', 'idle', 'Mais t’excuse pas\u202F! C’est juste que c’est mon tout premier. On me l’a donné quand j’ai appris mon premier mot.'],
  ] },
  handwriting: { title: 'L’écriture', lines: [
    ['cat', 'think', 'J’ai regardé ta lettre, celle sans adresse. Juste l’enveloppe, je l’ai pas ouverte.'],
    ['dog', 'cheer', 'Et alors\u202F?! Y a quoi\u202F?'],
    ['cat', 'idle', 'Au dos, y a écrit «\u00A0coucou…\u00A0». Sans majuscule, et avec trois petits points.'],
    ['dog', 'think', 'Trois petits points… Attends, qui écrit comme ça, chez nous\u202F?'],
    ['hedgehog', 'worry', 'oh… faut que j’y aille, j’ai laissé un truc sur le feu…'],
  ] },
  postcards: { title: 'Les cartes postales', lines: [
    ['fox', 'think', 'Bretzel, j’ai déjà quarante cartes postales de toi\u202F! Pourquoi tu m’écris\u202F? On se voit tous les jours\u202F!'],
    ['dog', 'happy', 'Ben, et si un soir, t’es triste, et que je suis pas là\u202F? Au moins, t’as une carte à lire\u202F!'],
    ['fox', 'sad', 'Oh, arrête… J’ai une poussière dans l’œil.'],
  ] },
  thunder: { title: 'L’orage', lines: [
    ['hedgehog', 'worry', 'ça gronde, dehors… ça gronde fort…'],
    ['dog', 'cheer', 'C’est juste le tonnerre\u202F! Dis, je peux m’asseoir avec toi\u202F? Tout seul, j’ai peur\u202F!'],
    ['hedgehog', 'idle', 'toi\u202F?… ben… si t’as peur… assieds-toi…'],
    ['dog', 'happy', 'Ouf, merci\u202F! Avec toi, ça fait moins peur.'],
  ] },
  mistake: { title: 'La faute', lines: [
    ['cat', 'worry', 'Quelle horreur. J’ai laissé passer une faute, et dans une de mes notes, en plus.'],
    ['fox', 'happy', 'Mais personne va la voir, ta faute\u202F!'],
    ['cat', 'sad', 'Si, Bretzel. Il a encadré la note, et il a écrit dessous\u00A0: «\u00A0Même Rature fait des fautes\u00A0».'],
    ['fox', 'celebrate', 'Ha\u202F! Oh, donne, je veux l’accrocher chez moi\u202F!'],
    ['cat', 'idle', 'Non, je la garde. Je l’aime bien, en fait.'],
  ] },
  bell: { title: 'Une sonnette discrète', lines: [
    ['fox', 'idle', 'Murmure, je t’ai trouvé une sonnette pour ta porte\u202F! Écoute, elle fait presque pas de bruit, même toi, tu vas pas sursauter.'],
    ['hedgehog', 'worry', 'oh… c’est vrai qu’on l’entend à peine. elle coûte combien\u202F?'],
    ['fox', 'worry', 'Dis-moi coucou, bien fort, et elle est à toi\u202F! Je t’entends jamais, moi.'],
    ['hedgehog', 'happy', 'coucou… oh, c’était trop fort\u202F?'],
    ['fox', 'happy', 'Non, c’était parfait\u202F!'],
  ] },
  second: { title: 'Encore une lettre', lines: [
    ['dog', 'cheer', 'Oh, encore une lettre\u202F! Et toujours pas de nom dessus\u202F! Celle-là non plus, on peut pas l’ouvrir\u202F?'],
    ['cat', 'think', 'Celle-là, si. Elle est même pas fermée.'],
    ['dog', 'think', 'Y a un seul mot, dedans\u00A0: «\u00A0{word}\u00A0»\u202F! C’est tout\u202F!'],
    ['cat', 'idle', 'Jolie écriture. Quelqu’un qui apprend des mots aussi, peut-être\u202F?'],
  ] },
  suspects: { title: 'Les suspects', lines: [
    ['cat', 'think', 'Bon, qui écrit ces lettres\u202F? Margot, c’est toi\u202F?'],
    ['fox', 'worry', 'Moi\u202F? Mais je viendrais te le dire, c’est plus simple\u202F! Je vais quand même pas acheter des enveloppes\u202F!'],
    ['cat', 'idle', 'Oui, logique. Bretzel\u202F?'],
    ['dog', 'worry', 'Non, c’est pas moi\u202F! Moi, j’aurais signé\u202F! Et j’aurais mis l’adresse, je suis facteur, quand même\u202F!'],
    ['cat', 'think', 'D’accord. Et Murmure, pourquoi il dit rien depuis ce matin\u202F?'],
  ] },
  tape: { title: 'Dans le casque', lines: [
    ['hedgehog', 'worry', 'bon, d’accord, tenez… mais vous rigolez pas, hein\u202F?'],
    ['dog', 'think', 'Hé, mais c’est moi qui rigole, là\u202F! Et ça, c’est Margot\u202F? Elle crie sur qui\u202F?'],
    ['cat', 'worry', 'Attends, c’est moi qui ronronne\u202F? Quoi, tout le monde entend ça\u202F?'],
    ['hedgehog', 'idle', 'je vous enregistre, des fois… le soir, tout seul, c’est un peu long. je mets ça, et c’est comme si vous étiez là'],
    ['fox', 'sad', 'Et voilà, j’ai encore une poussière dans l’œil…'],
  ] },
  confession: { title: 'L’aveu', lines: [
    ['hedgehog', 'worry', 'les lettres… c’était moi. je voulais vous écrire à tous, et je savais pas quoi mettre sur l’enveloppe'],
    ['hedgehog', 'sad', 'enfin, je peux pas mettre «\u00A0à tous ceux que j’aime\u00A0»… ça se livre comment, ça\u202F?'],
    ['dog', 'celebrate', 'Comment ça, comment\u202F? Je suis facteur, moi\u202F! T’écris ça, et je distribue\u202F!'],
    ['cat', 'idle', 'C’est très bien, comme adresse. On aurait compris que c’était pour nous.'],
  ] },
  answer: { title: 'La réponse', lines: [
    ['fox', 'cheer', 'Allez, on répond à Murmure\u202F! Mais un seul mot chacun, sinon on y est encore cette nuit\u202F!'],
    ['dog', 'happy', 'Moi, j’écris «\u00A0câlin\u00A0»\u202F! Je peux le mettre huit fois\u202F?'],
    ['cat', 'think', 'Une fois, ça suffit, Bretzel. Bon, moi, je mets «\u00A0ensemble\u00A0».'],
    ['fox', 'happy', 'Et moi, «\u00A0gratuit\u00A0»\u202F! J’ai jamais écrit ça de ma vie\u202F!'],
    ['hedgehog', 'celebrate', 'j’ai lu… merci. je peux rester avec vous, aujourd’hui\u202F? sans le casque'],
  ] },
  sign: { title: 'L’enseigne', lines: [
    ['fox', 'think', 'Bon, qui a corrigé mon enseigne\u202F? Hier, y avait écrit «\u00A0Échope\u00A0», et maintenant, c’est «\u00A0Échoppe\u00A0»\u202F!'],
    ['cat', 'idle', 'Tiens. J’avais pas remarqué.'],
    ['fox', 'happy', 'Ben voyons, pas remarqué\u202F! C’est au crayon rouge, hein\u202F!'],
    ['cat', 'think', 'Plein de gens ont un crayon rouge. En tout cas, maintenant, c’est juste.'],
  ] },
  sick: { title: 'Un jour sans Bretzel', lines: [
    ['dog', 'sad', 'Oh, je crois que je suis malade… Et les lettres, alors\u202F?'],
    ['cat', 'cheer', 'On s’en occupe. Toi, tu restes au lit.'],
    ['fox', 'cheer', 'Et tu bois du thé\u202F! Les lettres pour le marché, je les prends, j’y vais de toute façon\u202F!'],
    ['hedgehog', 'cheer', 'j’en ai déjà livré trois… et une fois, j’ai même sonné. tout seul'],
    ['dog', 'happy', 'Tout seul\u202F? Sérieux\u202F? Bravo, Murmure\u202F!'],
  ] },
  goodDog: { title: '«\u00A0Pour un bon chien\u00A0»', lines: [
    ['dog', 'think', 'Y a un colis, là, avec écrit «\u00A0Pour un bon chien\u00A0»\u202F! C’est pour qui, ça\u202F?'],
    ['cat', 'idle', 'Bretzel, on a qu’un seul chien, ici.'],
    ['fox', 'happy', 'Mais ouvre, à la fin\u202F! J’ai mis des heures à faire ce nœud\u202F!'],
    ['dog', 'celebrate', 'Moi\u202F? C’est vraiment pour moi\u202F? Oh, une nouvelle sacoche\u202F! Avec une poche pour chacun de vous\u202F! Je vais pleurer\u202F!'],
  ] },
  address: { title: 'L’adresse', lines: [
    ['dog', 'think', 'Vous vous souvenez de la toute première lettre, celle sans adresse\u202F? Je l’ai toujours sur moi, je l’ai jamais ouverte\u202F!'],
    ['hedgehog', 'idle', 'ben ouvre-la… y a écrit dedans pour qui c’est'],
    ['cat', 'think', 'Donne, je lis. «\u00A0merci d’être là… c’est plus sympa d’apprendre des mots avec toi. “{word}”, maintenant, je le sais aussi\u00A0».'],
    ['fox', 'happy', 'Oh, y a encore un truc, en bas\u202F! «\u00A0pour la personne qui est en train de lire ça\u00A0»\u202F!'],
    ['dog', 'celebrate', 'Mais alors, c’est pour toi\u202F! Tiens, prends\u202F! Ouais, je l’ai enfin livrée\u202F!'],
  ] },
  day7: { title: 'Sept jours', lines: [
    ['dog', 'celebrate', 'Hé, ça fait sept jours de suite\u202F! Une semaine entière\u202F!'],
    ['cat', 'happy', 'Une semaine, déjà\u202F? J’ai pas vu le temps passer.'],
    ['fox', 'cheer', 'Bon, et on reste là à rien faire\u202F? J’ai une tarte\u202F!'],
    ['hedgehog', 'happy', 'oh, une tarte… à quoi\u202F?'],
  ] },
  day30: { title: 'Trente jours', lines: [
    ['cat', 'celebrate', 'Attendez, ça fait déjà un mois\u202F?'],
    ['dog', 'celebrate', 'Un mois\u202F! Trente jours\u202F! Ouaiiis\u202F!'],
    ['hedgehog', 'celebrate', 'ouais… non mais vraiment, c’est beaucoup'],
    ['fox', 'celebrate', 'Ah ben oui\u202F! Bon, qui va chercher le gâteau\u202F?'],
  ] },
  day50: { title: 'Cinquante jours', lines: [
    ['fox', 'celebrate', 'Cinquante jours\u202F! Murmure, mets de la musique\u202F!'],
    ['hedgehog', 'happy', 'attends… j’ai un morceau, là. c’est moi qui l’ai écrit, en fait'],
    ['dog', 'celebrate', 'C’est toi\u202F? Trop bien\u202F! Allez, on danse\u202F!'],
  ] },
  day100: { title: 'Cent jours', lines: [
    ['dog', 'celebrate', 'Cent\u202F! Cent jours\u202F! Vous y croyez, vous\u202F?!'],
    ['cat', 'celebrate', 'Honnêtement, j’ai du mal.'],
    ['fox', 'celebrate', 'Allez, je ferme\u202F! On va fêter ça\u202F!'],
    ['hedgehog', 'celebrate', 'attendez, j’enlève mon casque… voilà, on y va'],
  ] },
  day200: { title: 'Deux cents jours', lines: [
    ['hedgehog', 'celebrate', 'deux cents jours… ça fait plus de six mois'],
    ['cat', 'happy', 'Oui, j’ai compté aussi. C’est beaucoup.'],
    ['fox', 'celebrate', 'Ah ça, oui\u202F! Moi, en six mois, j’ai même pas réussi à poser une étagère\u202F!'],
    ['dog', 'celebrate', 'Bon, on fête ça ou quoi\u202F? J’ai vu un gâteau, là-bas\u202F!'],
  ] },
  day365: { title: 'Une année entière', lines: [
    ['dog', 'celebrate', 'Un an\u202F! Un an entier, tu te rends compte\u202F?!'],
    ['fox', 'celebrate', 'Eh ben\u202F! Et t’en as pas marre de nous\u202F?'],
    ['hedgehog', 'celebrate', 'ben, t’es toujours là… donc non, je crois'],
    ['cat', 'celebrate', 'Félicitations. Je mets une virgule, parce qu’on continue demain,'],
  ] },
}
