import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

export const answers: readonly TurnAnswers[] = [
  {
    reply: "Hi, I'd like to check in. I have a booking.",
    accept: [
      "Hello, I have a reservation. Can I check in, please?",
      "Hi, I'm here to check in. I booked a room.",
      "Good evening. I've got a booking and I'd like to check in.",
      "Hi there, checking in. I have a reservation.",
    ],
    ideas: [
      ['check in', 'checking in', 'checkin', 'check into'],
      ['booking', 'booked', 'reservation', 'reserved'],
    ],
    wrong: [
      { pattern: 'check|checking out', why: 'Check out là trả phòng, còn nhận phòng là check in.' },
      { pattern: 'like|want to book', why: 'Bạn đặt phòng rồi. Giờ chỉ cần nói I have a booking và xin check in.' },
      { pattern: 'can|could i book', why: 'Bạn đặt phòng rồi. Giờ chỉ cần nói I have a booking và xin check in.' },
      { pattern: 'cancel', why: 'Cancel là hủy, câu này thành ra muốn hủy phòng.' },
    ],
    question: true,
  },
  {
    reply: 'Of course. Here you are.',
    accept: ['Sure, here you go.', "Here's my passport.", 'Sure. Here it is.', 'No problem, here you are.'],
    ideas: [
      [
        'here you', 'here it', 'here is', 'here my', 'there you go|are', 'this is my passport', 'right here',
        'sure', 'of course', 'certainly', 'no problem', 'one second|sec|moment', 'just a second|sec|moment|minute',
      ],
    ],
    wrong: [
      { pattern: 'here i am', why: 'Here I am là "mình đây". Đưa đồ cho ai thì nói Here you are.' },
      { pattern: 'left it|my at|in|behind', why: 'Câu này nói là để quên, chưa đưa hộ chiếu.' },
      { pattern: 'left my passport', why: 'Câu này nói là để quên hộ chiếu, chưa đưa ra.' },
      { pattern: 'forgot it|my', why: 'Forgot là quên, câu này thành ra không có hộ chiếu để đưa.' },
      { pattern: 'do not have my|it', why: 'Câu này nói là không có hộ chiếu.' },
      { pattern: 'i lost', why: 'Lost là làm mất, câu này thành ra mất hộ chiếu rồi.' },
    ],
  },
  {
    reply: 'Actually, I booked three nights.',
    accept: [
      'I think it should be three nights.',
      'Sorry, I booked three nights, not two.',
      "No, it's three nights, actually.",
      'Actually, my booking is for three nights.',
    ],
    ideas: [['three nights|night', 'it is three', 'should be three', 'actually three', 'three actually', 'no three']],
    wrong: [
      { pattern: 'three people|persons|guests', why: 'Câu này nói số người. Số đêm thì nói three nights.' },
      { pattern: 'three rooms', why: 'Three rooms là ba phòng, bạn cần nói ba đêm.' },
      { pattern: 'thirteen nights', why: 'Thirteen là mười ba. Ba đêm là three nights.' },
      { pattern: 'two nights is right|correct|fine|okay|ok', why: 'Câu này đồng ý là hai đêm, trong khi bạn đặt ba đêm.' },
      { pattern: 'booked two nights', why: 'Câu này nói bạn đặt hai đêm, trong khi bạn đặt ba đêm.' },
      { pattern: 'yes that is right|correct', why: 'Câu này đồng ý với lễ tân, mà lễ tân đang đọc sai số đêm.' },
    ],
    ignore: ['not two nights', 'not two'],
  },
  {
    reply: 'What time is breakfast?',
    accept: [
      "When's breakfast?",
      'What time do you serve breakfast?',
      'When does breakfast start?',
      'Could you tell me what time breakfast is?',
    ],
    ideas: [
      ['breakfast', 'it start|starts|open|opens|served'],
      [
        'what time', 'when', 'what hours', 'which time', 'what is the time', 'how early', 'how late',
        'breakfast time|times|hours',
      ],
    ],
    wrong: [
      { pattern: 'how much is|for|does', why: 'How much là hỏi giá. Hỏi giờ thì dùng What time.' },
      { pattern: 'did you have|eat', why: 'Câu này hỏi lễ tân đã ăn gì, không phải hỏi giờ ăn sáng.' },
    ],
    question: true,
  },
  {
    reply: 'Can I get the Wi-Fi password?',
    accept: [
      "What's the Wi-Fi password?",
      'Could I have the password for the Wi-Fi?',
      'Can you tell me the Wi-Fi password, please?',
      "And what's the internet password?",
    ],
    ideas: [
      ['wi fi', 'wifi', 'internet', 'wireless', 'network'],
      ['password', 'pass word', 'passcode', 'code'],
    ],
    wrong: [
      { pattern: 'change the|my', why: 'Change là đổi. Xin mật khẩu thì nói Can I get...' },
      { pattern: 'do you forget', why: 'Câu này hỏi lễ tân có hay quên không, chưa phải xin mật khẩu.' },
    ],
    question: true,
  },
  {
    reply: "Where's the elevator?",
    accept: [
      "Where's the lift?",
      'Could you tell me where the elevator is?',
      'How do I get to the elevator?',
      'Which way is the lift?',
    ],
    ideas: [
      ['elevator|elevators|lift|lifts', 'not find the elevator|lift'],
      ['where', 'how do i get', 'how can i get', 'which way', 'show me', 'can not find'],
    ],
    wrong: [
      { pattern: 'escalator|escalators', why: 'Escalator là thang cuốn. Thang máy là elevator hoặc lift.' },
      { pattern: 'stairs', why: 'Stairs là cầu thang bộ. Thang máy là elevator hoặc lift.' },
      { pattern: 'is the elevator|lift free', why: 'Câu này hỏi đi thang máy có mất tiền không, chưa hỏi nó ở đâu.' },
    ],
    question: true,
  },
]
