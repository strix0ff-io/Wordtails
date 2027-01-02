// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

import type { Extra } from '../../lines/types.ts'

// Second shelf of lines: praise and comfort are heard several times in every lesson, so they run
// out first. The voices are described in lines.ts.
export const more: Extra = {
  dog: {
    correct: ['Wow!', 'Ooh, you got it!', 'Awesome!', 'I know that one too!', 'Cool, another one!', 'Nice one!', 'How do you even remember that?', 'Woohoo!', "That's what I thought too!", 'So good!', 'Yeah! Keep going!'],
    wrong: ["No no, it's all good.", 'No biggie.', 'Argh, annoying.', "I'd have forgotten that too.", "We'll have another go at the end.", 'Aw, noooo!', "It's okay, it's okay.", "Yeah, that's hard. Anyway, next!", 'Ouch! Next one!', 'Okay, not the end of the world!'],
    home: ["I wrote you a postcard! Hang on, where'd I put it?", 'So, wanna do some words? Or later?', "Fira tried to sell me an umbrella, and it was just the frame! I almost bought it!", 'My paws hurt, I walked across half the city yesterday.', 'Had to carry this huge parcel today! So heavy!', "Inky's in a mood today. I'm staying out of her way.", "Some dog barked at me again! But I'm a dog too!", 'Guess what, I learned some words yesterday too!', "Wanna go for a walk later? Weather's not too bad."],
    rescued: ['Finally! That one took us forever!', "Yay, that's the one you kept forgetting!", 'Yes! You got it in the end!'],
    late: ["Ooh, it's late! Okay, quick one!", "I'm falling asleep here. Okay, let's go!", 'Whoa, is it that late already?'],
    monday: ["Ugh, Monday! Oh well, let's go.", 'Monday, and I barely slept.'],
    hundred: ['Whoa, a hundred words on your list! A hundred!'],
    back: ["Yay, you're here! I missed you so much!", 'Heyyy! Come in, come in, tell me everything!', "Hi! Damn, it's been ages! How are you?"],
    repaired: ["Yay! Three lessons and your streak's back!", "It worked! You've got your streak back, phew!"],
    route: ["Four houses today! One word at each, and I'll ask you about each one three times.", "Wanna help me with the letters? Four houses, four words, and I'll ask you about each one three times!", "Come on, let's deliver some letters! Four houses, one word at each. I'll ask you about every word three times."],
  },
  cat: {
    correct: ['Well done. Seriously.', 'Okay, I believe you.', 'Fair enough.', "That's what I'd have said.", "Yeah, that's the one.", 'You remember that too, huh.', 'Yep.', "See, that's good.", 'Yeah, you know it.', "Can't argue with that.", 'Good.'],
    wrong: ["You're fine.", "Didn't stick. Oh well.", 'Okay, next.', 'Slipped your mind, huh?', "It'll come back to you.", "Doesn't matter.", "All right, let's keep going.", "Hm. We'll go over it again.", 'Never mind.', "Oh, come on, it's fine.", 'Yeah, hard one.'],
    home: ["I'm reading this book. It's boring, but I can't just stop now.", 'Bored? We could do some words.', 'Hang on, let me finish this page.', "I'm hungry, but I don't want to get up.", 'My back hurts. Too much sitting.', 'I should really mop the floor. Tomorrow, maybe.', "Fira's been talking non-stop. I need some quiet.", "Oh, hi. So, what's new?"],
    rescued: ['Oh, you finally remembered it.', 'Okay, you know that one now.', 'Look at that, you remembered. Took a while.'],
    late: ["It's late. Just a few words, okay?", "Can't sleep either?", "You're up late."],
    monday: ['Monday, I know. Come on.', "Yeah, Monday. I don't feel like it either."],
    hundred: ['A hundred words on your list. Not bad at all.'],
    edit: ['Every sentence has a mistake in it. Go find them.', "Someone wrote these in a hurry, there's a mistake in every sentence. Can you find them?", 'Today you look for the mistakes, and I get a break. One in every sentence.'],
  },
  fox: {
    correct: ['Of course you know it!', 'Keep going, I like this!', 'No way, you remember that too?', 'Love it!', 'There, see?', 'Boom! Well done!', 'Fantastic!', 'Ooh, lovely!', 'Ooh, yes!', 'Ha, nice!'],
    wrong: ['Anyway! Next one!', "It'll be back, you'll see!", 'Okay, okay, keep going!', 'Damn! Oh well.', "Ugh, that one! We'll learn it later.", 'That was a tough one!', "Argh! Okay, let's move on.", "Hey, it's fine, really!", "We'll get it next time!", 'Ah, happens to me too!'],
    home: ['I was so tired yesterday, I lay down and I was out.', "Nobody around today. I'm so bored!", "Why are we just sitting here? Let's do some words!", "I bought a pot and the lid doesn't fit! How does that even happen?", 'I hate getting up early! And the market opens at six.', 'Hush said hi to me first today, can you believe it?', 'Have a look at the stall later! I got some new things in.', 'Hush has new headphones. Bet they were expensive!', 'What are you doing this weekend? Come see me at the market!'],
    rescued: ["Finally! I thought we'd never get that one!", 'Yes! See, you do know it!', 'Oh, you got it! After all those tries!'],
    late: ['Still awake, darling? Me too!', 'I should be in bed! Okay, a few words.', "Stall's closed. Come on, let's go!"],
    monday: ["Ugh, Monday, don't remind me!", 'Monday! I need coffee, now!'],
    hundred: ['A hundred words on your list, wow!'],
    haggle: ["Sure about it? Tap “You bet!”: if you're right, I give you three buttons, if not, I take two!", "Not sure? Tap “I think so”: if you're right, you get one button, if not, no big deal!", "Wanna bet some buttons? If you're right, you get three, if not, I take two! Not sure? Tap “I think so”."],
  },
  hedgehog: {
    correct: ["yeah, that's right...", 'really nice', 'you really do remember...', "damn, i'd have forgotten that...", 'you just knew that...', "that's really cool", 'yay...', 'nice...', 'yes...', 'well done...'],
    wrong: ["we'll look at it again later", 'aw...', 'no, that was really hard', 'not this time...', "it's all right...", "it'll be back, don't worry", "oh... so that's the word", "it's just practice...", 'oh, damn...', "never mind... we'll try again at the end"],
    home: ["waiting for Bagel... he's late", "bit cold in here... i'm gonna go put some socks on", "Inky purrs when she reads... don't tell her i said that", "said hi to my neighbour, but they didn't hear me... oh well", 'what are you up to?', 'recorded the rain yesterday... wanna hear it?', "it's quiet today... i like it", "oh, you're here... hi"],
    rescued: ['oh, you remembered...', 'finally...', 'you got it after all... phew'],
    late: ["can't sleep...? me neither", "it's late... okay, just a bit", "so quiet... everyone's asleep"],
    monday: ["monday... i'm so sleepy", 'ugh, monday... well, okay'],
    hundred: ['a hundred words on your list... wow'],
    radio: ["it's all listening today... turn your sound on, okay?", 'just listening today... got headphones?', "this one's only listening... turn it up a bit"],
  },
}
