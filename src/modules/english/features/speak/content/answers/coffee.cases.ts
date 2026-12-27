import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: ["Um, I'd like a cold coffee please", 'i want one ice coffee', 'not hot, iced coffee please'],
    unsure: ['coffee please', 'can you have an iced coffee please', 'I like iced coffee very much.'],
    no: ['can I have a hot coffee', 'iced tea please', "I don't want an iced coffee"],
  },
  {
    match: ['the small one thanks', 'can I get a small', 'Not a big one, a small one.'],
    unsure: ['yes please', 'this one', 'Why not, a small one', 'why not a small one', "I don't mind, small"],
    no: ['a large one please', 'medium'],
  },
  {
    match: ["I'll take it away", 'not for here, to go', "I'd like to take it with me."],
    unsure: ["I'm going now", 'I have to go.'],
    no: ['for here please', 'no, not to go'],
  },
  {
    match: ['no, just a little', 'not a lot', 'Just a bit, thanks a lot.'],
    unsure: ['yes please', 'a small one please', "No I don't. Just a little", "no I don't just a little"],
    no: ['no sugar thanks', 'a lot of sugar'],
  },
  {
    match: ["no, I'm good", 'nothing else', "That's everything, thank you."],
    unsure: ['yes', 'okay', "You're welcome."],
    no: ['me too thanks', 'yes, one more'],
  },
  {
    match: ['do you accept credit card', 'is it okay to pay with card', 'Could I pay with my card, please?'],
    unsure: ['can I not pay by card', 'Card, please.'],
    no: ['how much is it', 'can I pay cash', 'can I have your card'],
  },
]
