// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// English has several correct spellings for many words. They must not count as typos, let alone as other words.

export const CONTRACTIONS: Record<string, string> = {
  dont: 'do not', doesnt: 'does not', didnt: 'did not', isnt: 'is not', arent: 'are not', wasnt: 'was not', werent: 'were not', hasnt: 'has not', havent: 'have not', hadnt: 'had not',
  cant: 'can not', cannot: 'can not', wont: 'will not', wouldnt: 'would not', couldnt: 'could not', shouldnt: 'should not', mustnt: 'must not', neednt: 'need not',
  im: 'i am', ive: 'i have', youre: 'you are', youve: 'you have', youll: 'you will', theyre: 'they are', theyve: 'they have', theyll: 'they will', weve: 'we have',
  hes: 'he is', shes: 'she is', its: 'it is', thats: 'that is', whats: 'what is', theres: 'there is', lets: 'let us',
}
const PAIRS: Record<string, string> = {
  grey: 'gray', programme: 'program', tyre: 'tire', pyjamas: 'pajamas', cosy: 'cozy', sceptical: 'skeptical', doughnut: 'donut', moustache: 'mustache', plough: 'plow', mum: 'mom',
  ageing: 'aging', judgement: 'judgment', fulfil: 'fulfill', skilful: 'skillful', enrol: 'enroll', jewellery: 'jewelry', aeroplane: 'airplane', aluminium: 'aluminum', cheque: 'check',
}

const american = (w: string) =>
  PAIRS[w] ?? w
    .replace(/^([a-z]{2,})our(?=(s|ed|ing|ful|less|ite|able|hood|ly)?$)/, '$1or')
    .replace(/^([a-z]{3,})is(e|es|ed|er|ing|ation|ations)$/, '$1iz$2')
    .replace(/^([a-z]{2,})ys(e|es|ed|ing)$/, '$1yz$2')
    .replace(/^([a-z]{2,}[tb])re(s?)$/, '$1er$2')
    .replace(/^([a-z]{2,})ogue(s?)$/, '$1og$2')
    .replace(/^(def|off|lic|pret)ence(s?)$/, '$1ense$2')
    .replace(/^([a-z]{4,})ll(ed|ing|er|ers)$/, '$1l$2')

/** One spelling for "colour" and "color", "don't" and "do not". Expects normalised text. */
export const sameEnglish = (s: string): string => s.split(' ').map((w) => CONTRACTIONS[w] ?? american(w)).join(' ')
