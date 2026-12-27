import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: [
      'I want to book an appointment.',
      'Can I get an appointment with the dentist?',
      "I'd like an appointment for next week.",
      'Hi, could I make a booking for a check-up?',
    ],
    unsure: ['I have a toothache.', 'I have an appointment.', 'Is this the dentist?'],
    no: [
      "I'd like to cancel my appointment, please.",
      "I'd like to make a complaint, please.",
      "I'd like to reschedule my appointment.",
    ],
  },
  {
    match: [
      'Can I come in on Thursday afternoon?',
      'How about Thursday after lunch?',
      'Thursday afternoon, if possible.',
      'Are you free on Thursday at three p.m.?',
    ],
    unsure: ['Is Thursday okay?', "I can't come on Thursday afternoon.", 'I came in on Thursday afternoon.'],
    no: ['Is Tuesday afternoon okay?', 'Is Thursday morning okay?'],
  },
  {
    match: ['Yes, that works.', 'Friday at ten is perfect.', 'Okay, see you then.', 'No problem, that time is fine.'],
    unsure: ['Yes, but can we do it later?', 'Do you have anything on Monday?', 'Let me check my calendar.'],
    no: ["No, I can't make it then.", 'I work on Friday.', "Friday doesn't work for me."],
  },
  {
    match: [
      "My name's Lan, L-A-N.",
      "It's Lan, spelled L, A, N.",
      'Sure. L, A, N. Lan.',
      "I'm Minh, M, I, N, H.",
      "It's Lan: L for London, A for apple, N for nine.",
    ],
    unsure: ['My name is Lan.', "It's Lan.", 'How do you spell it?'],
    no: ["Her name is Lan. She's my friend."],
    allowedWrong: [
      { en: "It's Lan. It spell L, A, N.", reason: 'Chỉ sai ngữ pháp: vẫn nói đúng tên và đánh vần đúng.' },
    ],
  },
  {
    match: [
      "It's the number I'm calling from.",
      "It's this one.",
      "I'm calling you from it.",
      "It's the same one.",
    ],
    unsure: ["I don't have a phone.", "It's zero nine one two.", 'Can I text you?'],
    no: ["It's the one I'm calling.", "I'll call you back later."],
  },
  {
    match: [
      'Is there anything I should bring?',
      'What do I need to bring with me?',
      'Do I have to take anything with me?',
      'Should I bring my ID?',
    ],
    unsure: ['Do I need my ID?', 'Can I bring my friend?', 'Did you bring anything?'],
    no: ['Do I need to buy anything?'],
  },
]
