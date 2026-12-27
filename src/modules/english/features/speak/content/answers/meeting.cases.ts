import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: [
      "Hello, I'm Minh. It's a pleasure to meet you.",
      'My name is Minh, nice to meet you Anna.',
      "Nice meeting you, I'm Minh.",
    ],
    unsure: ["Hi, I'm Minh.", 'Hello Anna.', "Hi, you're Minh. Nice to meet you."],
    allowedWrong: [{ en: 'Hi, my name Minh. Nice to meet you.', reason: 'Chỉ thiếu is, ý vẫn đúng.' }],
  },
  {
    match: ["I'm from Viet Nam.", 'Um, I come from Vietnam, from Hanoi.', 'Originally from Vietnam.'],
    unsure: ['Yes, I am.', 'From here.', "I'm going to Vietnam next week."],
    no: ["I'm not from Vietnam.", "I'm from Japan."],
    allowedWrong: [{ en: 'I come from Vietnamese.', reason: 'Dùng nhầm Vietnamese thay cho Vietnam, ý vẫn rõ.' }],
  },
  {
    match: ["I'm an accountant at a small company.", 'I work as an accountant, actually.', 'Accounting.'],
    unsure: ["I'm a teacher.", 'I want to be an accountant.', "I'm looking for an accountant.", 'I work in an office.'],
    no: ["I'm doing fine, thanks.", "I'm not an accountant."],
    allowedWrong: [{ en: "I'm accountant.", reason: 'Chỉ thiếu an, ý vẫn đúng.' }],
  },
  {
    match: ['For two weeks.', 'Just a couple weeks so far.', 'I got here two weeks ago.', 'About a fortnight.'],
    unsure: ['A while.', 'Yes, I have.', 'In two weeks.'],
    no: ['Two months.', 'About two years now.'],
    allowedWrong: [{ en: 'Since two weeks.', reason: 'Sai giới từ, ý vẫn là được hai tuần.' }],
  },
  {
    match: [
      "Yeah, I'm loving it. Everyone is lovely.",
      'I like it a lot, the people are very kind.',
      "So far it's amazing. Such friendly people.",
      'Very much! Everyone is so nice.',
    ],
    unsure: ['Yes, I love it.', 'People are friendly.', "Yes, I'd love to."],
    no: ["No, I don't like it. People aren't friendly.", 'The people here are unfriendly.'],
    allowedWrong: [
      { en: 'Yes, I am enjoy it. People are friendly.', reason: 'Sai dạng động từ sau am, ý vẫn đúng.' },
    ],
  },
  {
    match: [
      'It was lovely to meet you, see you soon.',
      'Good talking to you. Catch you later.',
      'I enjoyed our chat. Have a good one!',
      'It was fun to talk. See you later, Anna.',
    ],
    unsure: ['See you!', 'It was great talking to you.', "What's your name?"],
    no: ['How do you do? Nice to meet you.'],
    allowedWrong: [{ en: 'It was great talk to you. See you!', reason: 'Sai dạng talk thành talking, ý vẫn đúng.' }],
  },
]
