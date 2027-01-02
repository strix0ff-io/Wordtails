// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Story } from '../../story/index.ts'

// The same voices as in lines.ts: friends who answer each other.
export const story: Story = {
  letter: { title: 'A letter with no address', lines: [
    ['dog', 'worry', "Inky, look, a letter! It was at the bottom of my bag, and it doesn't say who it's for!"],
    ['cat', 'think', "How long's it been in there?"],
    ['dog', 'idle', 'No idea! Should we open it?'],
    ['cat', 'idle', "What? No. It's not ours. Just hang on to it, maybe someone's looking for it."],
  ] },
  headphones: { title: 'Headphones', lines: [
    ['fox', 'think', 'Hush, do you ever take those off? Do you sleep in them or what?'],
    ['hedgehog', 'worry', "no... well, sometimes. i fall asleep and they're still playing"],
    ['fox', 'idle', 'So what are you listening to? Let me hear!'],
    ['hedgehog', 'think', "it's... nothing much. i'll tell you some other time, okay?"],
  ] },
  pencil: { title: 'The red pencil', lines: [
    ['dog', 'happy', "Ooh, nice pencil! Where'd you get that, Inky?"],
    ['cat', 'idle', 'My teacher gave it to me. She used it on all my homework.'],
    ['dog', 'worry', 'Yours?! Wait, you made mistakes?'],
    ['cat', 'think', "Twenty-three in one spelling test. Don't tell anyone."],
  ] },
  button: { title: 'Not for sale', lines: [
    ['hedgehog', 'think', 'how much is that button? the one on its own over there...'],
    ['fox', 'worry', "That one? No, I'm not selling that!"],
    ['hedgehog', 'worry', 'oh, sorry... i thought everything was for sale'],
    ['fox', 'idle', "What are you sorry for? It's just, that's my very first one. I got it when I learned my first word."],
  ] },
  handwriting: { title: 'Handwriting', lines: [
    ['cat', 'think', "I had a look at that letter, the one with no address. Just the outside, I didn't open it."],
    ['dog', 'cheer', 'And?! What does it say?'],
    ['cat', 'idle', "There's a “hi...” on the back. Small h, and three dots."],
    ['dog', 'think', 'Three dots... Wait, who do we know that writes like that?'],
    ['hedgehog', 'worry', 'oh... i have to go, i left the kettle on...'],
  ] },
  postcards: { title: 'Postcards', lines: [
    ['fox', 'think', "Bagel, I've got forty postcards from you now! Why do you keep writing, we see each other every day!"],
    ['dog', 'happy', "Well, what if you're sad one evening and I'm not there! Then at least you've got a postcard to read!"],
    ['fox', 'sad', "Oh, stop it... I've got something in my eye."],
  ] },
  thunder: { title: 'Thunder', lines: [
    ['hedgehog', 'worry', "it's rumbling out there... really loud..."],
    ['dog', 'cheer', "That's just thunder! Hey, can I sit with you? I'm scared on my own!"],
    ['hedgehog', 'idle', "you are...? well... if you're scared... sit down..."],
    ['dog', 'happy', "Phew, thanks! It's not so scary with you here."],
  ] },
  mistake: { title: 'A typo', lines: [
    ['cat', 'worry', 'This is awful. I missed a typo, and in my own note.'],
    ['fox', 'happy', "Oh, who's gonna notice!"],
    ['cat', 'sad', 'Bagel did. He framed it and wrote “Inky makes mistakes too” underneath.'],
    ['fox', 'celebrate', 'Ha! Ooh, give it to me, I want it on my wall!'],
    ['cat', 'idle', "No, you can't have it. I kind of like it."],
  ] },
  bell: { title: 'A quiet doorbell', lines: [
    ['fox', 'idle', "Hush, I found you a doorbell! Listen, it's so quiet, even you won't jump."],
    ['hedgehog', 'worry', 'oh... it really is quiet. how much is it?'],
    ['fox', 'worry', "Just say hi to me, nice and loud, and it's yours! I can never hear you."],
    ['hedgehog', 'happy', 'hi... oh, was that too loud?'],
    ['fox', 'happy', 'Just right!'],
  ] },
  second: { title: 'Another letter', lines: [
    ['dog', 'cheer', "Oh, another letter! And no name on it again! We can't open this one either, can we?"],
    ['cat', 'think', "This one we can. It's not even sealed."],
    ['dog', 'think', "There's just one word in here: “{word}”! That's it!"],
    ['cat', 'idle', "Neat handwriting. Maybe it's someone else who's learning words?"],
  ] },
  suspects: { title: 'The suspects', lines: [
    ['cat', 'think', "Okay, who's writing these letters? Fira, is it you?"],
    ['fox', 'worry', "Me? I'd just come over and tell you! Like I'm gonna go and buy envelopes!"],
    ['cat', 'idle', 'Yeah, makes sense. Bagel?'],
    ['dog', 'worry', "No, not me! I'd have signed them! And put an address on, I'm a postman!"],
    ['cat', 'think', "Right. So why's Hush been so quiet all day?"],
  ] },
  tape: { title: 'What Hush listens to', lines: [
    ['hedgehog', 'worry', "okay, fine, here... just don't laugh, all right?"],
    ['dog', 'think', "Hey, that's me laughing! And is that Fira? Who's she yelling at?"],
    ['cat', 'worry', 'Wait, is that me purring? What, can everyone hear that?'],
    ['hedgehog', 'idle', "i record you guys sometimes... it gets lonely in the evenings. i put it on and it's like you're all here"],
    ['fox', 'sad', "Great, now I've got something in my eye again..."],
  ] },
  confession: { title: 'A confession', lines: [
    ['hedgehog', 'worry', "the letters... that was me. i wanted to write to all of you at once, and i didn't know what to put on the envelope"],
    ['hedgehog', 'sad', "i mean, i can't just write “to everyone i love”... how would you even deliver that?"],
    ['dog', 'celebrate', "What do you mean, how? I'm a postman! Just write that, I'll deliver it!"],
    ['cat', 'idle', "It's a perfectly good address. We'd have known it was for us."],
  ] },
  answer: { title: 'Writing back', lines: [
    ['fox', 'cheer', "Let's write back to Hush! Just one word each though, or we'll be here all night!"],
    ['dog', 'happy', "I'm writing “hug”! Can I write it eight times?"],
    ['cat', 'think', "Once is enough, Bagel. I'll write “together”, then."],
    ['fox', 'happy', "And I'm writing “free”! I've never put that on anything before!"],
    ['hedgehog', 'celebrate', 'i read them... thank you. can i sit with you all today? without the headphones'],
  ] },
  sign: { title: 'The sign', lines: [
    ['fox', 'think', 'Okay, who fixed my sign? Yesterday it said “Stal”, and now it says “Stall”!'],
    ['cat', 'idle', "Huh. I didn't even notice."],
    ['fox', 'happy', "Yeah, right, you didn't notice! It's in red pencil, you know!"],
    ['cat', 'think', "Lots of people have a red pencil. At least it's correct now."],
  ] },
  sick: { title: 'A day without Bagel', lines: [
    ['dog', 'sad', "Ugh, I think I'm sick... But what about the letters?"],
    ['cat', 'cheer', "We'll take them. You stay in bed."],
    ['fox', 'cheer', "And drink some tea! I'll take the ones for the market, I'm going there anyway!"],
    ['hedgehog', 'cheer', "i've already done three... and i even rang a doorbell once, by myself"],
    ['dog', 'happy', 'By yourself? No way! Hush, good job!'],
  ] },
  goodDog: { title: '“To a good dog”', lines: [
    ['dog', 'think', "There's a parcel here, it says “To a good dog”! Who's that, then?"],
    ['cat', 'idle', "Bagel, we've only got one dog."],
    ['fox', 'happy', 'Just open it already! That bow took me half the day!'],
    ['dog', 'celebrate', "Me? It's really for me? Oh, a new bag! With a pocket for each of you! I'm gonna cry!"],
  ] },
  address: { title: 'The address', lines: [
    ['dog', 'think', "Remember the very first letter, the one with no address? I've still got it on me, I never even opened it!"],
    ['hedgehog', 'idle', "so open it... it says inside who it's for"],
    ['cat', 'think', "Give it here, I'll read it. “thanks for being here... learning words is more fun with you. i know ‘{word}’ now too”."],
    ['fox', 'happy', "Oh, there's more down here! “to whoever's reading this right now”!"],
    ['dog', 'celebrate', "Wait, that's you! Here, take it! Yay, I finally delivered it!"],
  ] },
  day7: { title: 'Seven days', lines: [
    ['dog', 'celebrate', "Hey, that's seven days in a row now! A whole week!"],
    ['cat', 'happy', "A week already? Wow, I didn't even notice."],
    ['fox', 'cheer', "So why are we just sitting here? I've got pie!"],
    ['hedgehog', 'happy', 'ooh, pie... what kind?'],
  ] },
  day30: { title: 'Thirty days', lines: [
    ['cat', 'celebrate', 'Wait, is that a month already?'],
    ['dog', 'celebrate', 'A month! Thirty days! Woohoo!'],
    ['hedgehog', 'celebrate', "woohoo... no, but really, that's a lot"],
    ['fox', 'celebrate', "It sure is! Okay, who's getting the cake?"],
  ] },
  day50: { title: 'Fifty days', lines: [
    ['fox', 'celebrate', 'Fifty days! Hush, put some music on!'],
    ['hedgehog', 'happy', "one sec... i've got this one song. i wrote it myself, actually"],
    ['dog', 'celebrate', "You wrote it? Cool! Come on, let's dance!"],
  ] },
  day100: { title: 'One hundred days', lines: [
    ['dog', 'celebrate', 'A hundred! A hundred days! Can you believe it?!'],
    ['cat', 'celebrate', 'Not really, to be honest.'],
    ['fox', 'celebrate', "That's it, I'm closing the stall! Let's go celebrate!"],
    ['hedgehog', 'celebrate', "wait, let me take my headphones off... okay, let's go"],
  ] },
  day200: { title: 'Two hundred days', lines: [
    ['hedgehog', 'celebrate', "two hundred days... that's more than half a year"],
    ['cat', 'happy', "Yeah, I worked that out too. It's a lot."],
    ['fox', 'celebrate', "I know! I've been meaning to put up a shelf for half a year!"],
    ['dog', 'celebrate', 'So are we celebrating or what? I saw a cake over there!'],
  ] },
  day365: { title: 'A whole year', lines: [
    ['dog', 'celebrate', "A year! A whole year!"],
    ['fox', 'celebrate', "Wow! And you're not sick of us yet?"],
    ['hedgehog', 'celebrate', "well, you're still here... so i guess not"],
    ['cat', 'celebrate', "Congratulations. I'm putting a comma here, because we're carrying on tomorrow,"],
  ] },
}
