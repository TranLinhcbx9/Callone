import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: ['Where is the train station?', 'Sorry, how can I get to the station?', 'Can you show me the way to the railway station?'],
    unsure: ['Excuse me.', 'Is this the train station?', 'Excuse me, where is the bus station?'],
    no: ["Excuse me, where's the train from?"],
    allowedWrong: [{ en: 'Excuse me, where the station is?', reason: 'Chỉ sai trật tự từ, người nghe vẫn hiểu là hỏi ga.' }],
  },
  {
    match: ['Is it far?', 'Is it very far from here?', 'How far is it?'],
    unsure: ['Is it close?', 'How long does it take?', 'Can I walk there?'],
    no: ['Is it open right now?', "Is it open today?"],
    allowedWrong: [{ en: 'Does it far from here?', reason: 'Chỉ sai trợ động từ, vẫn rõ là hỏi xa không.' }],
  },
  {
    match: ['I turn left at the bank?', 'So turn left when I get to the bank, right?', 'So left at the bank, right?'],
    unsure: ['So I turned left at the bank, right?', 'At the bank, right?', 'So I turn left, right?'],
    no: ['So you left the bank, right?', 'So I turn right at the bank?'],
  },
  {
    match: ['Is there an ATM?', 'Is there any cash machine near here?', 'Where can I get some cash?'],
    unsure: ['Is there a bank near there?', 'Is the ATM working?', 'Near there?'],
    allowedWrong: [{ en: 'Have an ATM near there?', reason: 'Chỉ sai cách mở câu hỏi, ý tìm ATM vẫn rõ.' }],
  },
  {
    match: ['Thanks!', 'Thank you very much for your help.', "Oh, that's really helpful.", "I can't thank you enough."],
    unsure: ['Okay, bye.', 'Great, thank you for asking me.', 'Goodbye.'],
    no: ['No problem, happy to help.', "You're welcome."],
  },
]
