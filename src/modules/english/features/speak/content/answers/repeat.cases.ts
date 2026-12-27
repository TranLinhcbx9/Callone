import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: [
      'Sorry, what did you say?',
      'Can you say that one more time?',
      'I missed that, could you repeat it?',
      "I didn't understand. Can you say that again?",
    ],
    unsure: ['Sorry.', 'Can I say that again?', 'What time is it?'],
    allowedWrong: [{ en: 'Sorry, could you said that again?', reason: 'Sai dạng động từ sau could, ý vẫn đúng.' }],
  },
  {
    match: ['Slower, please.', 'Can you slow down?', 'Not so fast, please.', 'Would you mind speaking a bit more slowly?'],
    unsure: ['Can you say that again?', 'Sorry, what?', "Please don't slow down.", "You're speaking too slowly."],
    no: ['Could you speak louder, please?', 'Can you talk faster?'],
    allowedWrong: [
      { en: 'Could you speak a bit slow down, please?', reason: 'Ghép thừa từ, ý vẫn là nhờ nói chậm.' },
    ],
  },
  {
    match: ['Just to check, is it Thursday?', 'You said Thursday, right?', 'Do you mean Thursday?', "So that's Thursday, correct?"],
    unsure: ['Thursday.', 'Did you say ten?'],
    no: ['Did you say Tuesday?', 'Is it Friday?', 'What day is it?'],
    allowedWrong: [{ en: 'Did you said Thursday?', reason: 'Sai dạng động từ sau did, ý vẫn đúng.' }],
  },
  {
    match: [
      'What is a standup?',
      'Stand-up? What does that mean?',
      'Sorry, what exactly is a stand-up?',
      'Can you explain the stand-up thing?',
    ],
    unsure: ['What does that mean?', 'Is there a stand-up?', 'What time is the stand-up?'],
    no: ['How do you spell stand-up?'],
    allowedWrong: [{ en: 'What means stand-up?', reason: 'Thiếu does, ý vẫn là hỏi nghĩa.' }],
  },
  {
    match: [
      'Oh, I get it now, thank you.',
      "Okay, that's clear. Cheers.",
      'Thank you for explaining it.',
      'Makes sense, thanks.',
    ],
    unsure: ['Thanks.', 'I see.', "I don't understand.", 'I can see you. Thank you.'],
    allowedWrong: [{ en: 'Oh, I see. Thanks for explain.', reason: 'Thiếu đuôi -ing, ý vẫn đúng.' }],
  },
  {
    match: [
      'Yes please, thanks a lot.',
      'That would be amazing.',
      "Could you send them to me? That'd be great.",
      "Yeah, that'd help a lot.",
    ],
    unsure: ['Maybe later.', "I don't know.", "Sure, I'll email you the details."],
    no: ['No, thanks.', "No need, I've got it.", "I'll email you."],
  },
]
