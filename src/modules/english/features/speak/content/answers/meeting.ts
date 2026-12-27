import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

export const answers: readonly TurnAnswers[] = [
  {
    reply: "Hi, I'm Minh. Nice to meet you.",
    accept: [
      "I'm Minh. Good to meet you.",
      "Hi, nice to meet you. I'm Minh.",
      "Hello, my name's Minh. Pleased to meet you.",
      "Hi Anna, I'm Minh. It's great to meet you.",
    ],
    ideas: [
      [
        'nice|good|great|lovely|glad|happy to meet you',
        'nice|good|great|lovely meeting you',
        'pleased|pleasure to meet you',
      ],
    ],
    doubt: ['hi you are', 'hello you are'],
  },
  {
    reply: "I'm from Vietnam.",
    accept: ['I come from Vietnam.', "I'm from Hanoi, in Vietnam.", "I'm Vietnamese.", "Vietnam. I'm from Hanoi."],
    ideas: [['vietnam', 'viet nam', 'vietnamese', 'hanoi', 'ha noi', 'ho chi minh', 'saigon', 'da nang']],
    doubt: ['want to visit', 'want to go'],
    wrong: [
      { pattern: 'going to', why: 'Going to là đang hoặc sắp đi tới đó. Nói quê thì dùng I\'m from...' },
      { pattern: 'go to', why: 'Go to là đi tới một nơi. Nói quê thì dùng I\'m from...' },
      { pattern: 'went to', why: 'Went to là đã đi tới đó. Nói quê thì dùng I\'m from...' },
      { pattern: 'japan|china|korea|thailand|laos', why: 'Đó là nước khác. Bạn đến từ Việt Nam: I\'m from Vietnam.' },
    ],
  },
  {
    reply: "I'm an accountant.",
    accept: ['I work as an accountant.', 'I work in accounting.', "I'm in accounting.", 'I do accounting.'],
    ideas: [['accountant', 'accounting', 'accountancy', 'in accounts', 'do the accounts', 'bookkeeper']],
    wrong: [
      {
        pattern: 'doing fine|good|well|okay',
        why: "I'm doing fine là đáp lời hỏi thăm sức khỏe. What do you do? là hỏi nghề.",
      },
    ],
    doubt: ['want to be', 'used to be', 'looking for'],
  },
  {
    reply: 'Just two weeks.',
    accept: ['Two weeks.', "I've been here for two weeks.", 'Only a couple of weeks.', 'About two weeks now.'],
    ideas: [['two weeks', 'couple weeks', 'fortnight']],
    ignore: ['not long', 'not that long', 'not very long'],
    wrong: [
      { pattern: 'in two weeks', why: 'In two weeks là "hai tuần nữa". Nói đã được bao lâu thì dùng for two weeks.' },
      { pattern: 'two days|months|years', why: 'Bạn mới đến được hai tuần: two weeks.' },
    ],
  },
  {
    reply: 'Yes, I love it. People are really friendly.',
    accept: [
      "I really like it. Everyone's so friendly.",
      "Yes, I'm really enjoying it. The people are so nice.",
      'I love it here. Everyone is very welcoming.',
      "It's great. Everyone's been really friendly.",
    ],
    ideas: [
      [
        'love|loving|enjoy|enjoying',
        'like it|this|here',
        'really like',
        'great',
        'happy here',
        'amazing',
        'wonderful',
        'fantastic',
        'awesome',
        'it is nice|good',
        'very much',
        'absolutely|definitely',
      ],
      [
        'friendly',
        'welcoming',
        'nice|lovely|kind people',
        'people are|is nice|kind|lovely|great',
        'everyone|everybody nice|kind|lovely|helpful',
        'everyone|everybody|people|folks|colleagues is|are nice|kind|lovely|helpful|great',
      ],
    ],
    wrong: [
      { pattern: 'unfriendly', why: 'Unfriendly là không thân thiện, ngược với ý bạn muốn nói.' },
      { pattern: 'hate', why: 'Hate là rất ghét, còn bạn đang muốn nói là rất thích.' },
    ],
    doubt: ['would love to'],
  },
  {
    reply: 'It was great talking to you. See you!',
    accept: [
      'It was nice talking to you. See you later!',
      'I really enjoyed chatting with you. See you around!',
      'Great chatting with you. Bye!',
      'Nice talking to you. Take care.',
    ],
    ideas: [
      [
        'nice|great|good|lovely|fun talking|chatting|meeting|speaking',
        'nice|great|good|lovely|fun to talk|chat|meet|speak',
        'nice|great|good|lovely talk|chat',
        'enjoyed talking|chatting|meeting',
        'enjoyed our chat|talk|conversation',
        'pleasure talking|chatting|meeting',
        'pleasure to talk|chat|meet',
      ],
      [
        'see you|ya',
        'bye',
        'goodbye',
        'catch you later|soon',
        'talk to you soon|later',
        'talk soon|later',
        'until next time',
        'take care',
        'have a good|nice|great one|day|evening',
      ],
    ],
    wrong: [
      { pattern: 'how do you do', why: 'How do you do? là lời chào lúc mới gặp, không dùng khi chia tay.' },
    ],
  },
]
