import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

export const answers: readonly TurnAnswers[] = [
  {
    reply: "Excuse me, where's the train station?",
    accept: [
      'Excuse me, how do I get to the train station?',
      'Sorry, could you tell me the way to the station?',
      "Excuse me, I'm looking for the train station.",
      'Hi, do you know where the train station is?',
      'Excuse me, which way is the station?',
    ],
    ideas: [
      ['train station', 'railway station', 'the station'],
      [
        'where',
        'which way',
        'how do|can|could i get',
        'how to get',
        'way to',
        'directions to',
        'looking for',
        'trying to find|get',
        'need|want to get|find',
        'can|could you tell|show me',
      ],
    ],
    wrong: [
      { pattern: 'train from', why: 'Where is the train from là hỏi tàu từ đâu tới, không hỏi ga ở đâu.' },
      { pattern: 'bus station', why: 'Bus station là bến xe buýt. Ga tàu là train station.' },
      { pattern: 'police station', why: 'Police station là đồn công an. Ga tàu là train station.' },
      { pattern: 'gas station', why: 'Gas station là cây xăng. Ga tàu là train station.' },
    ],
    question: true,
  },
  {
    reply: 'Is it far from here?',
    accept: ['Is it a long way?', 'Is it far to walk?', 'Is it a long walk from here?', 'Is that very far?'],
    // Không nhận "Is it close?": câu sau của máy mở đầu bằng "No", nghe sẽ thành "không gần".
    ideas: [['far', 'long way', 'long walk']],
    wrong: [{ pattern: 'open', why: 'Open là mở cửa. Hỏi xa hay gần thì dùng far.' }],
    question: true,
  },
  {
    reply: 'So I turn left at the bank, right?',
    accept: [
      'So at the bank I turn left, right?',
      'So I go left at the bank, right?',
      'So I take a left at the bank?',
      'Left at the bank, is that right?',
      "So it's a left at the bank, yeah?",
    ],
    ideas: [
      [
        'turn left',
        'go left',
        'take a left',
        'make a left',
        'left turn',
        'left at the bank',
        'is it left',
        'it is left',
        'then left',
      ],
      ['bank'],
    ],
    wrong: [
      { pattern: 'turned left', why: 'Turned là đã rẽ rồi, trong khi bạn chưa đi: dùng turn.' },
      { pattern: 'you left', why: 'You left the bank nghĩa là "bạn đã rời ngân hàng". Rẽ trái là turn left.' },
      { pattern: 'turn right', why: 'Turn right là rẽ phải, người ta chỉ bạn rẽ trái.' },
      { pattern: 'go right', why: 'Go right là rẽ phải, người ta chỉ bạn rẽ trái.' },
      { pattern: 'take a right', why: 'Take a right là rẽ phải, người ta chỉ bạn rẽ trái.' },
      { pattern: 'make a right', why: 'Make a right là rẽ phải, người ta chỉ bạn rẽ trái.' },
    ],
    question: true,
  },
  {
    reply: 'Is there an ATM near there?',
    accept: [
      'Is there a cash machine near there?',
      'Is there an ATM nearby?',
      "Do you know if there's an ATM around there?",
      'Where can I find an ATM around there?',
    ],
    ideas: [['atm', 'cash machine', 'cashpoint', 'get some|any cash', 'withdraw money|cash', 'take out money|cash']],
    wrong: [
      { pattern: 'working', why: 'Is it working là hỏi máy có chạy không. Hỏi có hay không thì dùng Is there.' },
    ],
    question: true,
  },
  {
    reply: 'Great, thanks for your help.',
    accept: [
      'Thank you so much.',
      'Perfect, I really appreciate it.',
      "That's very helpful, thank you.",
      "Cheers, you've been a great help.",
      "Brilliant, thanks. You're very kind.",
    ],
    ideas: [
      [
        'thanks',
        'thank',
        'cheers',
        'appreciate',
        'very|so|really helpful',
        'that is helpful',
        'that helps',
        'great|big help',
        'kind of you',
        'lifesaver',
        'life saver',
        'can not thank you enough',
      ],
    ],
    wrong: [
      { pattern: 'for asking', why: 'Thank you for asking là cảm ơn vì được hỏi thăm, mà bạn mới là người hỏi.' },
      { pattern: 'happy to help', why: 'Happy to help là câu của người giúp nói, không phải người được giúp.' },
      { pattern: 'no problem', why: 'No problem là câu đáp lại lời cảm ơn. Bạn mới là người cần cảm ơn.' },
      { pattern: 'you are welcome', why: "You're welcome là câu đáp lại lời cảm ơn. Bạn mới là người cần cảm ơn." },
    ],
  },
]
