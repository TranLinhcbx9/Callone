import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

export const answers: readonly TurnAnswers[] = [
  {
    reply: "Yes, that's me.",
    accept: ["Yep, that's me.", "Yeah, I'm Minh.", "That's right, I'm Minh.", 'Hi, yes, I am.'],
    ideas: [['yes', 'yeah', 'yep', 'yup', 'sure', 'correct', 'right', 'that is me', 'it is me', 'i am']],
    wrong: [
      { pattern: 'mine', why: 'Mine là "của mình". Nhận mình là ai thì nói That\'s me.' },
      { pattern: 'yes i do', why: 'Người ta hỏi bằng Are you nên đáp Yes, I am, không đáp I do.' },
      { pattern: 'not me', why: "That's not me là \"không phải mình\", trong khi đúng là bạn đặt xe." },
      { pattern: 'i am not', why: "I'm not là \"mình không phải\", trong khi đúng là bạn đặt xe." },
    ],
  },
  {
    reply: 'Yes, the international terminal, please.',
    accept: [
      'Yes, international departures, please.',
      "That's right. The international terminal, please.",
      "Yeah, I'm flying international.",
      'Yes, could you drop me at the international terminal?',
    ],
    ideas: [['international']],
    wrong: [
      { pattern: 'domestic', why: 'Domestic là nội địa. Quốc tế là international.' },
      { pattern: 'from the airport', why: 'From the airport là "từ sân bay", còn bạn đang đi ra sân bay.' },
      { pattern: 'ticket', why: 'Ticket là vé. Bạn chỉ cần nói chỗ muốn xuống: terminal.' },
    ],
    // Vừa bay về thì là đi hướng ngược lại.
    doubt: ['arrived', 'home'],
  },
  {
    reply: 'Whichever is faster.',
    accept: [
      'Whatever is quicker.',
      'Whichever way is faster, please.',
      'Just take the fastest route.',
      "Yes, if it's quicker.",
    ],
    ideas: [['faster', 'fastest', 'quicker', 'quickest', 'fast', 'quick', 'less time']],
    wrong: [
      { pattern: 'whoever', why: 'Whoever chỉ người. Chọn đường thì dùng whichever.' },
      { pattern: 'cheaper', why: 'Cheaper là rẻ hơn. Nhanh hơn là faster.' },
      { pattern: 'cheapest', why: 'Cheapest là rẻ nhất. Bạn cần đường nhanh: fastest.' },
      { pattern: 'slower', why: 'Slower là chậm hơn, ngược với faster.' },
    ],
    // Hỏi ngược lại "cao tốc có nhanh hơn không" thì chưa phải là đã chọn.
    doubt: ['is it', 'is that', 'is the highway', 'which one'],
  },
  {
    reply: 'How much longer will it take?',
    accept: [
      'How long until we get there?',
      'How much longer is it?',
      'How long will it take to get there?',
      'When will we get there?',
      "Do you know how long it'll take?",
    ],
    ideas: [
      [
        'how much longer',
        'how long',
        'how much more time',
        'how many more minutes',
        'how many minutes',
        'how soon',
        'what time will we',
        'when will we',
        'are we nearly|almost there',
      ],
    ],
    wrong: [
      { pattern: 'how long have you', why: 'How long have you là hỏi tài xế đã làm việc đó bao lâu rồi.' },
      { pattern: 'cost', why: 'Cost là hỏi tiền. Hỏi thời gian thì dùng How much longer will it take.' },
    ],
    question: true,
  },
  {
    reply: 'Could you turn on the AC, please?',
    accept: [
      'Could you turn the AC on, please?',
      'Can you switch on the air conditioning?',
      'Would you mind turning on the AC?',
      'Could we have the AC on, please?',
      "It's a bit hot. Can you put the air con on?",
    ],
    ideas: [
      [
        'turn|turning|switch|put on',
        'turn|turning|switch|put ac|aircon|it on',
        'turn|turning|switch|put a c on',
        'turn|turning|switch|put air con|conditioner|conditioning on',
        'have|get ac|aircon on',
        'have|get a c on',
        'have|get air con|conditioning on',
        'have|get some ac|aircon|air',
        'turn|switch up',
      ],
      ['ac', 'a c', 'aircon', 'air con', 'air conditioner', 'air conditioning', 'some air'],
    ],
    wrong: [
      { pattern: 'turn off', why: 'Turn off là tắt đi. Bật lên là turn on.' },
      { pattern: 'switch off', why: 'Switch off là tắt đi. Bật lên là switch on.' },
      { pattern: 'ac off', why: 'Off là tắt. Bạn muốn bật: turn the AC on.' },
    ],
    // "Open the AC" dùng sai từ nhưng người nghe vẫn đoán được: không nói là lệch ý.
    doubt: ['open the ac|aircon|air', 'open the a c'],
    question: true,
  },
  {
    reply: 'Could you open the trunk, please?',
    accept: [
      'Could you pop the trunk, please?',
      'Can you open the trunk for me?',
      'Would you mind opening the boot?',
      'Could you unlock the trunk so I can grab my bags?',
    ],
    ideas: [
      ['open', 'opening', 'pop', 'popping', 'unlock', 'unlocking'],
      ['trunk', 'boot', 'open|opening|pop|popping the back'],
    ],
    doubt: ['back door|window|seat'],
    wrong: [
      { pattern: 'truck', why: 'Truck là xe tải. Cốp xe là trunk.' },
      { pattern: 'leave my bag|bags', why: 'Leave my bag là để túi lại, trong khi bạn cần lấy hành lý ra.' },
      { pattern: 'close the trunk', why: 'Close là đóng lại. Bạn cần mở: open.' },
      { pattern: 'shut the trunk', why: 'Shut là đóng lại. Bạn cần mở: open.' },
    ],
    question: true,
  },
]
