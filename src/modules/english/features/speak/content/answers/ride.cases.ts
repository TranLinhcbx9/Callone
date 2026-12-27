import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: ['Yes.', "Yeah, that's right.", 'Yep, I am.', "Hi, it's me."],
    unsure: ["Yes, it's mine.", 'Yes, I do.', "No, I'm not.", 'Hello.'],
  },
  {
    match: ['International, please.', 'The international terminal, thanks.', 'Yes, I need the international departures.'],
    unsure: ['Yes, please.', 'Yes, an international ticket, please.', 'I just arrived from an international flight.'],
    no: ["Yes, I'm coming from the airport.", 'The domestic terminal, please.'],
  },
  {
    match: ['The faster one, please.', 'Whichever is quicker.', "If it's faster, sure."],
    unsure: ['Yes, please.', 'Is it faster?', 'Up to you.'],
    no: ['Whichever is cheaper.', 'The cheapest way, please.'],
  },
  {
    match: ['How long will it take?', 'How much longer?', 'Are we almost there?'],
    unsure: ['How far is it?', 'How long have you been driving?', 'Is the traffic bad?'],
    no: ['How much more will it cost?', 'How much does it cost?'],
  },
  {
    match: ['Can you turn on the air conditioner?', 'Could you turn the air con on?', 'Can we get some AC, please?'],
    unsure: ["It's really hot in here.", 'Can you open the window?', 'Can you open the AC, please?', 'Can you open the air conditioning?'],
    no: ['Could you turn off the AC, please?'],
  },
  {
    match: ['Can you open the trunk?', 'Could you pop the boot, please?', 'Open the trunk, please.', 'Would you mind opening the back?'],
    unsure: ['Can you open the back door?', 'My bags, please.', 'The trunk, please.'],
    no: ['Could you open the truck, please?', 'Could I leave my bag in the trunk?'],
  },
]
