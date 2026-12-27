import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

/** Mọi chữ cái trừ a và i, vì hai chữ đó cũng là từ thường. */
const LETTER = 'b|c|d|e|f|g|h|j|k|l|m|n|o|p|q|r|s|t|u|v|w|x|y|z'
/** Hai chữ cái liền nhau: nhận mọi cách đánh vần, không buộc đúng một cái tên. */
const SPELLING = `${LETTER} a|i|${LETTER}`
/** Đánh vần kèm từ gợi: "L for London". */
const SPELLING_BY_WORD = `${LETTER} for|as|like`

export const answers: readonly TurnAnswers[] = [
  {
    reply: "I'd like to make an appointment, please.",
    accept: [
      'Can I book an appointment, please?',
      'Hi, I need to see a dentist.',
      "I'd like to schedule an appointment.",
      'Could I make an appointment for a check-up?',
    ],
    ideas: [
      ['appointment|appointments|booking|checkup', 'a check up', 'see a|the dentist', 'a visit'],
      [
        'make|book|schedule|arrange|get', 'set up', 'need a|an', 'like a|an', 'want a|an', 'can|could i have a|an',
        'like|want|need to see',
      ],
    ],
    wrong: [
      { pattern: 'cancel', why: 'Cancel là hủy lịch. Đặt lịch mới thì nói make an appointment.' },
      { pattern: 'reschedule', why: 'Reschedule là dời lịch đã có. Bạn đang đặt lịch mới.' },
      { pattern: 'change my appointment', why: 'Câu này xin đổi lịch đã có. Bạn đang đặt lịch mới.' },
      { pattern: 'complaint|complain', why: 'Complaint là lời phàn nàn. Lịch hẹn là appointment.' },
    ],
    question: true,
  },
  {
    reply: 'Is Thursday afternoon okay?',
    accept: [
      'Can I come on Thursday afternoon?',
      'Do you have anything on Thursday afternoon?',
      'How about Thursday afternoon?',
      'Would Thursday afternoon work?',
    ],
    ideas: [
      ['thursday'],
      ['afternoon', 'after lunch', 'after twelve|one|two|three|four', 'one|two|three|four|five p m'],
    ],
    wrong: [
      { pattern: 'tuesday', why: 'Tuesday là thứ Ba. Thứ Năm là Thursday.' },
      { pattern: 'thursday morning', why: 'Morning là buổi sáng, bạn đang muốn hẹn buổi chiều: afternoon.' },
      { pattern: 'i came', why: 'Came là đã đến rồi. Xin hẹn thì hỏi Can I come...?' },
    ],
    question: true,
  },
  {
    reply: 'That works for me.',
    accept: ["That's fine with me.", 'Yes, Friday at ten is good.', 'Sounds good, thanks.', 'Sure, I can make it then.'],
    ideas: [
      [
        'yes|yeah|yep|sure|fine|okay|ok|good|great|perfect|alright|lovely|works', 'all right', 'that will work',
        'that would work', 'that will do', 'can make it', 'can do', 'i will be there', 'see you', 'suits me',
        'no problem', 'not a problem', 'take it', 'book it',
      ],
    ],
    wrong: [
      { pattern: 'can not make it', why: 'Can\'t make it là không đến được, thành ra từ chối giờ hẹn.' },
      { pattern: 'not work', why: 'Câu này là giờ đó không được, trong khi bạn muốn đồng ý.' },
      { pattern: 'i work on', why: 'Work ở đây thành "đi làm". Đồng ý giờ hẹn thì nói That works for me.' },
    ],
    doubt: ['but', 'instead', 'another', 'earlier', 'later'],
  },
  {
    reply: "It's Lan. That's L, A, N.",
    accept: [
      'My name is Lan, L, A, N.',
      "Sure, it's Lan. L-A-N.",
      "Lan. That's spelled L, A, N.",
      "I'm Lan, spelled L, A, N.",
    ],
    ideas: [[SPELLING, SPELLING_BY_WORD]],
    wrong: [{ pattern: 'her|his name', why: 'Her name và his name là tên người khác. Tên mình thì nói My name is...' }],
  },
  {
    reply: "It's the one I'm calling from.",
    accept: [
      "It's this number.",
      "The number I'm calling from.",
      'You can use this number.',
      "It's the same number I'm calling on.",
    ],
    ideas: [
      [
        'calling from', 'calling on', 'one i am calling from', 'number i am calling from', 'one i am calling on', 'number i am calling on', 'i called from',
        'this number', 'this one', 'this phone', 'same number|one', 'number on your screen', 'number i am using',
        'one i am using', 'one i am on',
      ],
    ],
    wrong: [
      { pattern: 'one|number i am calling', why: 'Thiếu from thì thành số bạn đang gọi đến, tức số phòng khám.' },
      { pattern: 'call you back', why: 'Câu này hẹn gọi lại sau, chưa cho số điện thoại.' },
    ],
  },
  {
    reply: 'Do I need to bring anything?',
    accept: [
      'Should I bring anything?',
      'Is there anything I need to bring?',
      'What should I bring?',
      'Do I have to bring anything with me?',
    ],
    ideas: [
      ['bring', 'take anything|something', 'take with me'],
      ['anything', 'something', 'what', 'do i need', 'do i have to', 'should i'],
    ],
    wrong: [
      { pattern: 'buy', why: 'Buy là mua. Mang theo là bring.' },
      { pattern: 'did you bring', why: 'Câu này hỏi lễ tân đã mang gì chưa. Hỏi về mình thì nói Do I need to bring...?' },
    ],
    question: true,
  },
]
