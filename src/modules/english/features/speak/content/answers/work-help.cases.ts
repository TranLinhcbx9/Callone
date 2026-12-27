import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: [
      'Have you got a minute to help me?',
      'Can you help me for a second?',
      "If you're not busy, could you help me?",
      'Do you have time to look at this? I need a hand.',
    ],
    unsure: ['What are you doing?', 'Can I help you?', 'I need a new computer.'],
    no: ['Is there anything I can do for you?'],
  },
  {
    match: [
      "I can't open it.",
      "It won't let me open this file.",
      "I'm unable to open this document.",
      'This file does not open.',
    ],
    unsure: ["There's something wrong with my file.", 'My computer is very slow.', 'Can you open the window?'],
    no: ['I can open this file.', "I can't find this file.", "I can't save this file."],
  },
  {
    match: [
      "Yes, but it still won't open.",
      "I tried that, but it didn't help.",
      "I did, but I'm still having the same problem.",
      'Yeah, no luck.',
      "It still doesn't work.",
    ],
    unsure: ['Yes, I did.', "It's not working.", "I'll try it now."],
    no: ['Yes, and it works fine now.', "No, I haven't had a chance to try it yet.", 'Not yet.'],
  },
  {
    match: [
      'Could you show me how to get the latest version?',
      'How can I install the newer version?',
      'Can you tell me how to upgrade it?',
      'Sorry, could you show me how to update this?',
      'Would you mind walking me through the update?',
    ],
    unsure: ['Can you update it for me?', 'I need a newer version.', "I don't know how to update it.", 'I know how to update it.'],
    no: ['Can you show me how to upload it?', 'Can you tell me when you updated it?'],
  },
  {
    match: [
      'How long is it going to take?',
      'How many minutes will it be?',
      'Is this going to take long?',
      'How long does the install take?',
    ],
    unsure: ['Is it free?', 'What time is it?', 'Do I need to restart?', 'How long is the file?'],
    no: ['How much will it cost?', 'How often does it happen?', "What's the price?"],
  },
  {
    match: [
      "You're a lifesaver!",
      'Thanks a lot, Ben.',
      'I owe you a coffee.',
      "I couldn't have done it without you.",
    ],
    unsure: ['Okay.', "Thanks, you're a lifeguard.", 'Thanks for nothing.', 'See you tomorrow.'],
    no: ["Sorry, you're too late."],
  },
]
