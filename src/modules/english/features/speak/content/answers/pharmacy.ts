import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

export const answers: readonly TurnAnswers[] = [
  {
    reply: 'Do you have something for a headache?',
    accept: [
      'Have you got anything for a headache?',
      'Can I get some headache pills, please?',
      'I need something for a headache.',
      'My head hurts. What can I take?',
    ],
    ideas: [
      ['headache|headaches|migraine', 'head ache', 'head hurts', 'pain in my head', 'for my head'],
      [
        'something|anything|medicine|medication|pills|pill|tablets|painkiller|painkillers|aspirin|paracetamol',
        'what can|should i take',
      ],
    ],
    wrong: [
      { pattern: 'do you have a headache', why: 'Câu này hỏi dược sĩ có đau đầu không. Hỏi mua thì nói something for a headache.' },
      { pattern: 'toothache', why: 'Toothache là đau răng. Đau đầu là headache.' },
      { pattern: 'stomachache', why: 'Stomachache là đau bụng. Đau đầu là headache.' },
      { pattern: 'stomach ache', why: 'Stomach ache là đau bụng. Đau đầu là headache.' },
    ],
    question: true,
  },
  {
    reply: 'Since this morning.',
    accept: [
      "I've had it since this morning.",
      'It started this morning.',
      'Since I woke up.',
      'Just since this morning.',
    ],
    ideas: [
      [
        'this morning', 'since morning', 'since the morning', 'since today', 'just today', 'all day', 'all morning',
        'since i woke|got', 'when i woke|got up', 'woke up with', 'few hours', 'couple of hours',
      ],
    ],
    wrong: [
      { pattern: 'until|till this morning', why: 'Until là "cho đến". Đau từ sáng tới giờ thì dùng since.' },
      { pattern: 'yesterday', why: 'Yesterday là hôm qua, bạn mới đau từ sáng nay.' },
      { pattern: 'days', why: 'Days là nhiều ngày, bạn mới đau từ sáng nay.' },
      { pattern: 'week|weeks', why: 'Week là tuần, bạn mới đau từ sáng nay.' },
    ],
    doubt: ['for this morning', 'will'],
  },
  {
    reply: 'No, just a sore throat.',
    accept: [
      'No, but my throat hurts.',
      'No fever, just a sore throat.',
      'No, I only have a sore throat.',
      "I don't have a fever, but my throat is sore.",
    ],
    ideas: [
      [
        'sore throat', 'throat hurts|hurt|hurting', 'throat is sore|hurting|painful', 'throat is a bit sore',
        'just|only my|the throat', 'throat is a little sore', 'throat feels sore', 'pain in my throat', 'throat ache', 'painful throat',
      ],
    ],
    wrong: [
      { pattern: 'tooth|toothache', why: 'Tooth là răng. Họng là throat.' },
      { pattern: 'high fever', why: 'Câu này là bị sốt cao, trong khi bạn không sốt.' },
      { pattern: 'i have a fever', why: 'Câu này là có sốt, trong khi bạn không sốt.' },
      { pattern: 'yes i do', why: 'Yes, I do là có sốt, trong khi bạn không sốt.' },
    ],
    doubt: ['yes', 'yeah', 'fever', 'temperature'],
    ignore: [
      'no fever|temperature', 'do not have a fever|temperature', 'do not think i have a fever|temperature',
      'do not think so', 'do not just|only|but',
    ],
  },
  {
    reply: 'No, not that I know of.',
    accept: ["I don't think so.", 'Not as far as I know.', "No, I'm not.", "No, I'm not allergic to anything."],
    ideas: [
      [
        'no|nope|none|never', 'not that i know', 'not as far as i know', 'not as far as i am aware', 'not that i am aware', 'not to my knowledge',
        'do not think so', 'do not believe so', 'do not think i am', 'i am not', 'not allergic',
        'no i do not', 'not have any|an allergy|allergies',
      ],
    ],
    wrong: [
      { pattern: 'yes|yeah i am', why: 'Yes, I am là có dị ứng, trong khi bạn muốn nói là không.' },
      { pattern: 'yes|yeah i do', why: 'Yes, I do là có, trong khi bạn muốn nói là không.' },
      { pattern: 'yes|yeah i have', why: 'Yes, I have là có, trong khi bạn muốn nói là không.' },
    ],
    doubt: ['yes', 'yeah', 'do not want|need|like'],
  },
  {
    reply: 'So I take it after eating, right?',
    accept: [
      'After meals, right?',
      'So I should take it after I eat?',
      'So, after food, is that right?',
      'I take one after each meal, yes?',
    ],
    ideas: [
      [
        'after eating|food|meals|meal|breakfast|lunch|dinner', 'after i eat|eaten', 'after i have eaten',
        'after i have a meal', 'after having a meal', 'once i have eaten', 'when i have eaten',
      ],
    ],
    wrong: [
      { pattern: 'before eating|food|meals|meal|i', why: 'Before là trước. Sau khi ăn thì dùng after.' },
      { pattern: 'empty stomach', why: 'On an empty stomach là lúc bụng đói, ngược với lời dặn.' },
      { pattern: 'took', why: 'Took là đã uống rồi. Hỏi cách uống thì dùng take.' },
    ],
    question: true,
  },
  {
    reply: 'Will it make me sleepy?',
    accept: [
      'Does it cause drowsiness?',
      'Will this make me drowsy?',
      'Is it going to make me sleepy?',
      'Could it make me feel tired?',
    ],
    ideas: [['sleepy|drowsy|drowsiness|sleepiness|tired', 'fall asleep', 'make me sleep']],
    wrong: [{ pattern: 'hungry', why: 'Hungry là đói bụng. Buồn ngủ là sleepy.' }],
    // Kể mình đang buồn ngủ thì chưa phải là hỏi về thuốc.
    doubt: ['i am'],
    question: true,
  },
]
