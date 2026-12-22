// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in the lines: Bagel shouts, Inky ends every sentence, Fira haggles, Hush whispers.
export const story: Story = {
  letter: { title: 'A letter to nobody', lines: [
    ['dog', 'worry', "There's a letter at the bottom of my bag! No address, no name, no stamp!"],
    ['cat', 'think', 'Then the sender is absent-minded. Or very careful.'],
    ['dog', 'idle', "A postman without an address is a tail without a dog! I'll carry it till I find the door!"],
    ['cat', 'idle', 'Do not crease it. That is good paper.'],
  ] },
  headphones: { title: 'Headphones', lines: [
    ['fox', 'think', 'Hush, darling, do you take those off at night? I could do you a nice case!'],
    ['hedgehog', 'worry', 'no... i mean yes... i mean i sleep quietly...'],
    ['fox', 'idle', "What's playing in there, anyway?"],
    ['hedgehog', 'think', "it's... private. can i tell you later?.."],
  ] },
  pencil: { title: 'The red pencil', lines: [
    ['dog', 'happy', 'Inky, what a handsome pencil! Where did you get it?'],
    ['cat', 'idle', 'A present. From my teacher. She had used most of it up on my homework.'],
    ['dog', 'worry', 'You?! Made mistakes?!'],
    ['cat', 'think', 'Twenty-three in a single dictation. Tell no one. It is a secret and a record.'],
  ] },
  button: { title: 'Not for sale', lines: [
    ['hedgehog', 'think', 'fira... how much is that button? the one in its own jar...'],
    ['fox', 'worry', "That one? That one's not for sale."],
    ['hedgehog', 'worry', 'but you said everything was for sale...'],
    ['fox', 'idle', "Everything but the first. I got it for the very first word I didn't forget!"],
  ] },
  handwriting: { title: 'Handwriting', lines: [
    ['cat', 'think', "I have examined your letter. From the outside. One does not open other people's post."],
    ['dog', 'cheer', 'And? And?!'],
    ['cat', 'idle', 'There is one word on the back. “hi”. In lower case. Followed by three dots.'],
    ['dog', 'think', 'Three dots... Now who do we know that uses three dots?!'],
    ['hedgehog', 'worry', "oh... i should go... i've got a tape running..."],
  ] },
  postcards: { title: 'Postcards', lines: [
    ['fox', 'think', "Bagel, I've got forty of your postcards under my counter! Why write when we meet every day?"],
    ['dog', 'happy', "In case it's evening and you're sad and I'm not around! You pull one out, and there I am!"],
    ['fox', 'sad', 'Oh, get away with you... Something in my eye. Market dust.'],
  ] },
  thunder: { title: 'Thunder', lines: [
    ['hedgehog', 'worry', "it's rumbling out there... a lot..."],
    ['dog', 'cheer', "That's just the sky moving furniture! Can I sit with you? I'm scared on my own!"],
    ['hedgehog', 'idle', "you are?.. well... if you're scared... sit down..."],
    ['dog', 'happy', "Thank you! You're a very brave hedgehog!"],
  ] },
  mistake: { title: 'The misprint', lines: [
    ['cat', 'worry', 'A catastrophe. I have missed a typo. In my own note.'],
    ['fox', 'happy', "Who'd ever notice, darling!"],
    ['cat', 'sad', 'Bagel. He framed it. The caption reads “Inky is only human”.'],
    ['fox', 'celebrate', "Ha! I'd pay good buttons for that frame!"],
    ['cat', 'idle', 'It is not for sale. I have asked to keep it.'],
  ] },
  bell: { title: 'The quiet bell', lines: [
    ['fox', 'idle', 'Here, Hush. A doorbell. Rings so softly that only friends can hear it.'],
    ['hedgehog', 'worry', 'what do i owe you?..'],
    ['fox', 'worry', 'One “good morning”. Out loud.'],
    ['hedgehog', 'happy', 'good morning... oh. it came out...'],
    ['fox', 'happy', "Then we're even! Keep the change!"],
  ] },
  second: { title: 'The second letter', lines: [
    ['dog', 'cheer', "Another one! No address again! And it's rustling!"],
    ['cat', 'think', 'The envelope is not sealed. Reading is therefore permitted.'],
    ['dog', 'think', "There's just one word inside: “{word}”!"],
    ['cat', 'idle', 'A good word. Written with care. Somebody is learning along with us.'],
  ] },
  suspects: { title: 'The suspects', lines: [
    ['cat', 'think', 'Let the questioning begin. Fira, are you writing letters without an address?'],
    ['fox', 'worry', 'Me? And waste a stamp? What do you take me for!'],
    ['cat', 'idle', 'Convincing. Bagel?'],
    ['dog', 'worry', "It wasn't me! I'd have written everything! Twice! And drawn a map!"],
    ['cat', 'think', 'That leaves one. And he is being silent very loudly.'],
  ] },
  tape: { title: 'What the headphones play', lines: [
    ['hedgehog', 'worry', 'all right... have a listen. just for a bit...'],
    ['dog', 'think', "But that's... me! I'm laughing! And that's Fira telling off a price tag!"],
    ['cat', 'worry', 'And my purring. I was certain nobody had heard that.'],
    ['hedgehog', 'idle', "i record you all... when it's too quiet on my own, i press play, and then it isn't..."],
    ['fox', 'sad', 'That market dust again...'],
  ] },
  confession: { title: 'A confession', lines: [
    ['hedgehog', 'worry', 'the letters... they were mine. i wanted to write to everybody at once...'],
    ['hedgehog', 'sad', "but there's no such address as “everyone i'm fond of”..."],
    ['dog', 'celebrate', "There is! There is now! I'm the postman and I say so!"],
    ['cat', 'idle', 'From the point of view of spelling, an impeccable address.'],
  ] },
  answer: { title: 'The reply', lines: [
    ['fox', 'cheer', "We're writing back to Hush! One word each, short and from the heart!"],
    ['dog', 'happy', 'Mine is “hug”! Can I have it eight times?'],
    ['cat', 'think', 'Mine is “here”. Proofread. No errors.'],
    ['fox', 'happy', "And mine is “free”. He'll know what that cost me!"],
    ['hedgehog', 'celebrate', 'i read it... may i go without headphones today?..'],
  ] },
  sign: { title: 'The sign', lines: [
    ['fox', 'think', 'Who fixed my sign last night? Yesterday it said “Stahl”, today it says “Stall”!'],
    ['cat', 'idle', 'I have no idea. The wind, presumably.'],
    ['fox', 'happy', 'A wind with a red pencil?'],
    ['cat', 'think', 'A literate wind. One meets so few of them these days.'],
  ] },
  sick: { title: 'A day without Bagel', lines: [
    ['dog', 'sad', 'Atchoo! Paws like jelly, nose all dry... But what about the post?!'],
    ['cat', 'cheer', 'Stay in bed. Today we deliver. I am proceeding alphabetically.'],
    ['fox', 'cheer', "And I'll do the market! No delivery charge. Hardly any!"],
    ['hedgehog', 'cheer', 'i took three letters... and once i rang the doorbell myself...'],
    ['dog', 'happy', "I'm the healthiest ill dog in the world!"],
  ] },
  goodDog: { title: '“To a good dog”', lines: [
    ['dog', 'think', "Here's a parcel that says “To a good dog”! Who could that be?!"],
    ['cat', 'idle', 'I have consulted the list of good dogs. It has one entry.'],
    ['fox', 'happy', 'Open it already, darling! That bow took me half a day!'],
    ['dog', 'celebrate', "A new bag! With a pocket for each of you! I'm going to cry and then lick everybody!"],
  ] },
  address: { title: 'The address', lines: [
    ['dog', 'think', 'Remember the very first letter with no address? I never opened it!'],
    ['hedgehog', 'idle', "you can now... i know who it's for..."],
    ['cat', 'think', "I shall read it out. “Thank you for coming. Words sound different with you around. Take '{word}', for instance.”"],
    ['fox', 'happy', "And there's an address after all, down here: “To whoever is reading this right now”!"],
    ['dog', 'celebrate', 'Delivered! In person! The most important letter of my life!'],
  ] },
  day7: { title: 'Seven days', lines: [
    ['dog', 'celebrate', 'A week! A whole week in a row! I ticked off every single door!'],
    ['cat', 'happy', 'Seven days. That is no longer a whim. That is a habit.'],
    ['fox', 'cheer', "Drinks are on me! It's tea! Cheap, but it's hot!"],
    ['hedgehog', 'happy', 'i recorded us being happy... it goes on as track seven...'],
  ] },
  day30: { title: 'Thirty days', lines: [
    ['cat', 'celebrate', 'Thirty days. I am closing the notepad and opening a proper ledger.'],
    ['dog', 'celebrate', "A month! I've worn out two pairs of soles and I'd do it again!"],
    ['hedgehog', 'celebrate', 'i said hooray in a normal voice today... did you hear?..'],
    ['fox', 'celebrate', 'We heard you, darling! The whole market heard you!'],
  ] },
  day50: { title: 'Fifty days', lines: [
    ['fox', 'celebrate', 'Fifty! Round here that gets you a chair, a cuppa and a queue for autographs!'],
    ['hedgehog', 'happy', "fifty days... i made a tune out of them. it's short, but it skips..."],
    ['dog', 'celebrate', "Let's dance! I'll lead! Mind the tail!"],
  ] },
  day100: { title: 'One hundred days', lines: [
    ['dog', 'celebrate', "A hundred! I counted on my paws, then on stamps, then on other people's paws!"],
    ['cat', 'celebrate', 'One hundred days. I am standing up. I hardly ever stand up.'],
    ['fox', 'celebrate', "I'm closing the stall to celebrate! First time ever, so remember the date!"],
    ['hedgehog', 'celebrate', 'i took my headphones off... i want to hear this one for real...'],
  ] },
  day200: { title: 'Two hundred days', lines: [
    ['hedgehog', 'celebrate', "two hundred... it's like a hundred, twice. but warmer..."],
    ['cat', 'happy', 'I have begun a book about you. So far it has required no corrections.'],
    ['fox', 'celebrate', "Bags I sell the first edition!"],
    ['dog', 'celebrate', "And I'll deliver it! To every address! And to everyone without one!"],
  ] },
  day365: { title: 'A whole year', lines: [
    ['dog', 'celebrate', "A year! We've seen spring, summer, autumn, winter and that one enormous puddle!"],
    ['fox', 'celebrate', "Best customer I've had all year, and I'm not even haggling!"],
    ['hedgehog', 'celebrate', 'i played the first tape and then today\'s... you sound surer now...'],
    ['cat', 'celebrate', 'Three hundred and sixty-five days. I shall not put a full stop here. This calls for a comma,'],
  ] },
}
