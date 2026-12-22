// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in the lines: Bretzel shouts, Rature says "vous" and stops at full stops, Margot haggles, Murmure whispers.
export const story: Story = {
  letter: { title: 'Une lettre sans adresse', lines: [
    ['dog', 'worry', 'Il y a une lettre au fond de ma sacoche\u202F! Pas d’adresse, pas de nom, pas de timbre\u202F!'],
    ['cat', 'think', 'L’expéditeur est donc distrait. Ou très prudent.'],
    ['dog', 'idle', 'Un facteur sans adresse, c’est une niche sans chien\u202F! Je la garde sur moi jusqu’à ce qu’on trouve la bonne porte\u202F!'],
    ['cat', 'idle', 'Ne la froissez pas. C’est du beau papier.'],
  ] },
  headphones: { title: 'Le casque', lines: [
    ['fox', 'think', 'Murmure, mon chou, tu l’enlèves la nuit, ce casque\u202F? Je te fais un prix sur l’étui\u202F!'],
    ['hedgehog', 'worry', 'non… enfin si… enfin, je dors sans bruit…'],
    ['fox', 'idle', 'Et qu’est-ce que tu écoutes, là-dedans\u202F?'],
    ['hedgehog', 'think', 'c’est… personnel. je peux te le dire plus tard\u202F?…'],
  ] },
  pencil: { title: 'Le crayon rouge', lines: [
    ['dog', 'happy', 'Rature, quel beau crayon\u202F! Il vient d’où\u202F?'],
    ['cat', 'idle', 'Un cadeau. De ma maîtresse d’école. Elle l’avait presque entièrement usé sur mes cahiers.'],
    ['dog', 'worry', 'Toi\u202F?! Tu faisais des fautes\u202F?!'],
    ['cat', 'think', 'Vingt-trois dans une seule dictée. N’en parlez à personne. C’est un secret et un record.'],
  ] },
  button: { title: 'Pas à vendre', lines: [
    ['hedgehog', 'think', 'Margot… il coûte combien, ce bouton\u202F? celui qui est tout seul dans son bocal…'],
    ['fox', 'worry', 'Celui-là\u202F? Celui-là n’est pas à vendre.'],
    ['hedgehog', 'worry', 'mais tu dis toujours que tout est à vendre…'],
    ['fox', 'idle', 'Tout, sauf le premier. On me l’a donné pour le tout premier mot que je n’ai pas oublié\u202F!'],
  ] },
  handwriting: { title: 'L’écriture', lines: [
    ['cat', 'think', 'J’ai examiné votre lettre. De l’extérieur. On n’ouvre pas le courrier des autres.'],
    ['dog', 'cheer', 'Et\u202F? Et\u202F?!'],
    ['cat', 'idle', 'Au dos, un seul mot\u00A0: «\u00A0coucou\u00A0». Sans majuscule. Suivi de trois petits points.'],
    ['dog', 'think', 'Trois petits points… Mais qui met trois petits points, chez nous\u202F?!'],
    ['hedgehog', 'worry', 'oh… il faut que j’y aille… j’ai une bande qui tourne…'],
  ] },
  postcards: { title: 'Les cartes postales', lines: [
    ['fox', 'think', 'Bretzel, j’ai quarante cartes postales de toi sous mon comptoir\u202F! Pourquoi tu m’écris\u202F? On se voit tous les jours\u202F!'],
    ['dog', 'happy', 'Et si un soir tu as le cafard et que je ne suis pas là\u202F? Tu sors une carte, et hop, me voilà\u202F!'],
    ['fox', 'sad', 'Oh, toi, alors… J’ai une poussière dans l’œil. C’est le marché, ça.'],
  ] },
  thunder: { title: 'L’orage', lines: [
    ['hedgehog', 'worry', 'ça gronde, dehors… ça gronde beaucoup…'],
    ['dog', 'cheer', 'C’est le ciel qui déplace ses meubles\u202F! Je peux m’asseoir à côté de toi\u202F? Tout seul, j’ai peur\u202F!'],
    ['hedgehog', 'idle', 'toi\u202F?… bon… si tu as peur… assieds-toi…'],
    ['dog', 'happy', 'Merci\u202F! Tu es un hérisson très courageux\u202F!'],
  ] },
  mistake: { title: 'La coquille', lines: [
    ['cat', 'worry', 'C’est une catastrophe. J’ai laissé passer une coquille. Dans un billet de ma main.'],
    ['fox', 'happy', 'Penses-tu, mon chou\u202F! Personne ne l’aura vue\u202F!'],
    ['cat', 'sad', 'Bretzel. Il l’a encadrée. Avec une légende\u00A0: «\u00A0Rature aussi fait des ratures\u00A0».'],
    ['fox', 'celebrate', 'Ha\u202F! Je te le rachète, ce cadre\u202F! Et au prix fort\u202F!'],
    ['cat', 'idle', 'Il n’est pas à vendre. J’ai demandé à le garder.'],
  ] },
  bell: { title: 'La sonnette discrète', lines: [
    ['fox', 'idle', 'Tiens, Murmure. Une sonnette pour ta porte. Elle sonne si doucement que seuls les amis l’entendent.'],
    ['hedgehog', 'worry', 'je te dois combien\u202F?…'],
    ['fox', 'worry', 'Un «\u00A0bonjour\u00A0». À voix haute.'],
    ['hedgehog', 'happy', 'bonjour… oh. c’est sorti…'],
    ['fox', 'happy', 'Eh bien voilà, on est quittes\u202F! Je ne rends pas la monnaie\u202F!'],
  ] },
  second: { title: 'La deuxième lettre', lines: [
    ['dog', 'cheer', 'Encore une\u202F! Toujours sans adresse\u202F! Et ça bruisse, là-dedans\u202F!'],
    ['cat', 'think', 'L’enveloppe n’est pas cachetée. La lecture est donc autorisée.'],
    ['dog', 'think', 'Il n’y a qu’un mot\u00A0: «\u00A0{word}\u00A0»\u202F!'],
    ['cat', 'idle', 'Un beau mot. Écrit avec soin. Quelqu’un apprend en même temps que nous.'],
  ] },
  suspects: { title: 'Les suspects', lines: [
    ['cat', 'think', 'L’interrogatoire commence. Margot, est-ce vous qui écrivez des lettres sans adresse\u202F?'],
    ['fox', 'worry', 'Moi\u202F? Sans adresse\u202F? Et gaspiller un timbre\u202F? Tu me prends pour qui\u202F?!'],
    ['cat', 'idle', 'Convaincant. Bretzel\u202F?'],
    ['dog', 'worry', 'C’est pas moi\u202F! Moi, j’aurais tout écrit\u202F! Deux fois\u202F! Avec un plan\u202F!'],
    ['cat', 'think', 'Il n’en reste qu’un. Et son silence fait un bruit considérable.'],
  ] },
  tape: { title: 'Dans le casque', lines: [
    ['hedgehog', 'worry', 'bon… écoutez. juste un petit peu…'],
    ['dog', 'think', 'Mais c’est… moi\u202F! C’est mon rire\u202F! Et là, c’est Margot qui enguirlande une étiquette\u202F!'],
    ['cat', 'worry', 'Et mon ronronnement. J’étais certaine que personne ne l’avait entendu.'],
    ['hedgehog', 'idle', 'je vous enregistre… quand je suis seul et que c’est trop calme, j’appuie sur lecture… et c’est moins calme…'],
    ['fox', 'sad', 'Encore cette poussière du marché…'],
  ] },
  confession: { title: 'L’aveu', lines: [
    ['hedgehog', 'worry', 'les lettres… c’était moi. je voulais écrire à tout le monde en même temps…'],
    ['hedgehog', 'sad', 'mais ça n’existe pas, comme adresse\u00A0: «\u00A0à tous ceux que j’aime\u00A0»…'],
    ['dog', 'celebrate', 'Si, ça existe\u202F! Maintenant, ça existe\u202F! C’est moi le facteur, et j’autorise\u202F!'],
    ['cat', 'idle', 'Du point de vue de l’orthographe, une adresse irréprochable.'],
  ] },
  answer: { title: 'La réponse', lines: [
    ['fox', 'cheer', 'On répond à Murmure\u202F! Un mot chacun, court, et du fond du cœur\u202F!'],
    ['dog', 'happy', 'Moi, c’est «\u00A0câlin\u00A0»\u202F! Je peux l’écrire huit fois\u202F?'],
    ['cat', 'think', 'Le mien\u00A0: «\u00A0là\u00A0». Avec l’accent. J’ai vérifié.'],
    ['fox', 'happy', 'Et moi, c’est «\u00A0gratuit\u00A0». Il comprendra ce que ça m’a coûté\u202F!'],
    ['hedgehog', 'celebrate', 'j’ai lu… est-ce que je peux rester sans casque, aujourd’hui\u202F?…'],
  ] },
  sign: { title: 'L’enseigne', lines: [
    ['fox', 'think', 'Qui a corrigé mon enseigne cette nuit\u202F? Hier, c’était «\u00A0Échope\u00A0», et ce matin, «\u00A0Échoppe\u00A0»\u202F!'],
    ['cat', 'idle', 'Aucune idée. Le vent, sans doute.'],
    ['fox', 'happy', 'Un vent avec un crayon rouge\u202F?'],
    ['cat', 'think', 'Un vent qui a des lettres. Cela devient rare.'],
  ] },
  sick: { title: 'Un jour sans Bretzel', lines: [
    ['dog', 'sad', 'Atchoum\u202F! La truffe sèche, les pattes en coton… Je suis malade comme un chien\u202F! Et le courrier, alors\u202F?!'],
    ['cat', 'cheer', 'Restez au lit. Aujourd’hui, c’est nous qui livrons. Je procède par ordre alphabétique.'],
    ['fox', 'cheer', 'Et moi, je prends le marché\u202F! Livraison gratuite. Enfin, presque\u202F!'],
    ['hedgehog', 'cheer', 'j’ai porté trois lettres… et une fois, j’ai sonné moi-même…'],
    ['dog', 'happy', 'Je suis le malade le mieux portant du monde\u202F!'],
  ] },
  goodDog: { title: '«\u00A0Au bon chien\u00A0»', lines: [
    ['dog', 'think', 'Un colis où il est écrit «\u00A0Au bon chien\u00A0»\u202F! C’est pour qui, ça\u202F?!'],
    ['cat', 'idle', 'J’ai consulté la liste des bons chiens. Elle ne compte qu’un seul nom.'],
    ['fox', 'happy', 'Ouvre donc, mon chou\u202F! J’ai passé une demi-journée sur ce nœud\u202F!'],
    ['dog', 'celebrate', 'Une sacoche neuve\u202F! Avec une poche pour chacun de vous\u202F! Je vais pleurer, et après, je lèche tout le monde\u202F!'],
  ] },
  address: { title: 'L’adresse', lines: [
    ['dog', 'think', 'Vous vous rappelez la toute première lettre sans adresse\u202F? Je ne l’ai jamais ouverte\u202F!'],
    ['hedgehog', 'idle', 'maintenant, on peut… je sais pour qui elle est…'],
    ['cat', 'think', 'Je lis. «\u00A0Merci d’être là. Avec toi, les mots sonnent autrement. Par exemple\u00A0: “{word}”.\u00A0»'],
    ['fox', 'happy', 'Et l’adresse, elle est là, tout en bas\u00A0: «\u00A0À qui lit ces lignes en ce moment\u00A0»\u202F!'],
    ['dog', 'celebrate', 'Livrée\u202F! En mains propres\u202F! La lettre la plus importante de ma vie\u202F!'],
  ] },
  day7: { title: 'Sept jours', lines: [
    ['dog', 'celebrate', 'Une semaine\u202F! Une semaine entière\u202F! J’ai coché chaque porte\u202F!'],
    ['cat', 'happy', 'Sept jours. Ce n’est plus un caprice. C’est une habitude.'],
    ['fox', 'cheer', 'C’est ma tournée\u202F! De thé\u202F! Il n’est pas cher, mais il est chaud\u202F!'],
    ['hedgehog', 'happy', 'j’ai enregistré notre joie… ce sera la piste sept…'],
  ] },
  day30: { title: 'Trente jours', lines: [
    ['cat', 'celebrate', 'Trente jours. Je ferme le carnet et j’ouvre le gros cahier.'],
    ['dog', 'celebrate', 'Un mois\u202F! J’ai usé deux paires de semelles, et je n’en regrette aucune\u202F!'],
    ['hedgehog', 'celebrate', 'aujourd’hui, j’ai dit «\u00A0hourra\u00A0» d’une voix normale… vous avez entendu\u202F?…'],
    ['fox', 'celebrate', 'On t’a entendu, mon chou\u202F! Tout le marché t’a entendu\u202F!'],
  ] },
  day50: { title: 'Cinquante jours', lines: [
    ['fox', 'celebrate', 'Cinquante\u202F! Au marché, ça donne droit à une chaise, à un café et à une file pour les autographes\u202F!'],
    ['hedgehog', 'happy', 'cinquante jours… j’en ai fait une mélodie. elle est courte, mais elle sautille…'],
    ['dog', 'celebrate', 'On danse\u202F! C’est moi qui mène\u202F! Attention à ma queue\u202F!'],
  ] },
  day100: { title: 'Cent jours', lines: [
    ['dog', 'celebrate', 'Cent\u202F! J’ai compté sur mes pattes, puis sur des timbres, puis sur les pattes des autres\u202F!'],
    ['cat', 'celebrate', 'Cent jours. Napoléon s’est arrêté là. Pas vous. Je me lève. Je ne me lève presque jamais.'],
    ['fox', 'celebrate', 'Je ferme l’échoppe pour faire la fête\u202F! C’est la première fois de ma vie, notez la date\u202F!'],
    ['hedgehog', 'celebrate', 'j’ai enlevé mon casque… je veux entendre ça en vrai…'],
  ] },
  day200: { title: 'Deux cents jours', lines: [
    ['hedgehog', 'celebrate', 'deux cents… c’est comme cent, deux fois. mais en plus chaud…'],
    ['cat', 'happy', 'J’ai commencé un livre sur vous. Pour l’instant, aucune correction.'],
    ['fox', 'celebrate', 'Pas touche\u202F! La première édition, c’est moi qui la vends\u202F!'],
    ['dog', 'celebrate', 'Et moi, je la livre\u202F! À toutes les adresses\u202F! Et aussi à ceux qui n’en ont pas\u202F!'],
  ] },
  day365: { title: 'Une année entière', lines: [
    ['dog', 'celebrate', 'Un an\u202F! Ensemble, on a vu le printemps, l’été, l’automne, l’hiver et cette énorme flaque\u202F!'],
    ['fox', 'celebrate', 'En un an, je n’ai pas eu meilleure clientèle\u202F! Et là, je ne marchande même pas\u202F!'],
    ['hedgehog', 'celebrate', 'j’ai écouté la première bande, puis celle d’aujourd’hui… ta voix a pris de l’assurance…'],
    ['cat', 'celebrate', 'Trois cent soixante-cinq jours. Je ne mets pas de point. Ici, il faut une virgule,'],
  ] },
}
