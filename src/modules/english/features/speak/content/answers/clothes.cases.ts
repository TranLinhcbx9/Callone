import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: ['Just looking.', "I'm only browsing, thank you.", 'No, not really, just looking.', "I'm not looking for anything in particular."],
    unsure: ['No, thanks.'],
    no: ["I'm looking for a jacket, thanks.", "I'm looking for a shirt."],
    allowedWrong: [{ en: "I'm just look, thanks.", reason: 'Thiếu đuôi -ing, ý vẫn là chỉ xem thôi.' }],
  },
  {
    match: ['Can I try it on?', 'Could I try that on, please?', 'I want to try this jacket on.', 'Can I use the fitting room?'],
    unsure: ['This jacket, please.', 'Can you try this jacket on?'],
    no: ['Actually, can I buy this jacket online?', 'Is it cheaper online?'],
  },
  {
    match: ['Medium.', "I'm usually a medium.", "I'm an M.", 'Size medium, please.'],
    unsure: ['Medium or large.', "I don't know."],
    no: ["I'm a middle.", "I'm twenty-five.", "I'm a large."],
  },
  {
    match: [
      "It's too tight. Can I have a larger one?",
      "It doesn't fit. Do you have a bigger size?",
      "It's not big enough. Have you got a large?",
    ],
    unsure: ["It's a bit tight.", 'Do you have a bigger one?', "It's a bit tight. Do you have a more big one?"],
    no: ["It's a bit loose. Do you have a bigger one?", "It's too big. Do you have a smaller one?"],
  },
  {
    match: ['How much is it?', 'How much does this jacket cost?', 'Can you tell me the price?'],
    unsure: ['I like this one.', 'Is it cheap?', 'How much are those shoes?'],
    no: ['I like this one. How many is it?', 'I like this one. How big is it?'],
  },
  {
    match: ['Yes, please.', "I'll take this one.", 'Okay, I will get it.'],
    unsure: ["Yes, I'll take it off.", "Yes, I'll bring it.", "Yes, but it's a bit expensive.", "I'm not sure."],
    no: ['No, thank you.', "I'll leave it, thanks."],
  },
]
