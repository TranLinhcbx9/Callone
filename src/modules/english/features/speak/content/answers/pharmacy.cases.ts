import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: [
      'Can I have some painkillers for a headache?',
      'I need some medicine for my headache.',
      'What can I take for a headache?',
      "I've got a headache. Do you have anything for it?",
    ],
    unsure: ['I have a headache.', 'Do you have any painkillers?', 'I need some medicine.'],
    no: ['Do you have a headache?', 'Do you have something for a toothache?', 'I want something for a stomach ache.'],
  },
  {
    match: [
      'This morning.',
      "I've had it since I got up.",
      'Just a few hours.',
      'I woke up with it.',
    ],
    unsure: ['Not long.', 'Until this morning.', 'For this morning.', 'It will start this morning.'],
    no: ['For two days.', 'Since yesterday.', 'About a week.'],
  },
  {
    match: [
      'no fever but a sore throat',
      "I don't have a fever, but my throat hurts.",
      'No, only my throat is sore.',
      'Nope, just a sore throat.',
      'No, just a headache and a sore throat.',
      "No, I don't, only my throat hurts.",
    ],
    unsure: ['yes, just a sore throat', 'I have a temperature and a sore throat.', "No, I don't.", 'Just a headache.'],
    no: ['No, just a sore tooth.', 'Yes, I have a high fever.', "I don't have a sore throat."],
  },
  {
    match: [
      'No.',
      "No, I'm not allergic to any medicine.",
      "I don't think I am.",
      "Not that I'm aware of.",
      "Not as far as I'm aware.",
    ],
    unsure: ["I don't know.", "I'm not sure.", "No, I don't know any medicine."],
    no: ["Yes, I'm allergic to penicillin.", 'Yes, I am.', 'Yes, I do.'],
  },
  {
    match: [
      'After eating, right?',
      'So I take them after a meal?',
      'So after I have eaten, is that right?',
      'I should take it after breakfast and dinner, right?',
    ],
    unsure: ['How many should I take?', 'Can I take it with water?', 'So every six hours?'],
    no: ['So I take it before eating, right?', 'On an empty stomach, right?', 'Before meals?'],
  },
  {
    match: [
      'Will I feel sleepy?',
      'Does this medicine make you drowsy?',
      'Will I get tired after taking it?',
      'Is it going to make me fall asleep?',
    ],
    unsure: ['Can I drive after taking it?', 'Does it have any side effects?', "It won't make me sleepy, will it?", "I'm very sleepy today."],
    no: ['Will it make me hungry?'],
    allowedWrong: [{ en: 'Will it make me to sleep?', reason: 'Chỉ thừa chữ to, ý hỏi vẫn là thuốc có gây buồn ngủ không.' }],
  },
]
