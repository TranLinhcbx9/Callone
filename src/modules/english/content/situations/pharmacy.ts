import type { Situation } from '@/modules/english/content/types'

export const pharmacy: Situation = {
  id: 'pharmacy',
  group: 'daily',
  title: 'Ở nhà thuốc',
  goal: 'Kể được triệu chứng và hiểu cách uống thuốc.',
  setting: 'Bạn bị đau đầu và rát họng từ sáng, ghé nhà thuốc.',
  partnerName: 'Dược sĩ',
  level: 2,
  icon: 'health',
  hue: 112,
  turns: [
    {
      partner: { en: 'Hello. What can I do for you?', vi: 'Chào bạn. Bạn cần gì?' },
      cue: 'hỏi mua thuốc đau đầu',
      reply: { en: 'Do you have something for a headache?', vi: 'Bạn có thuốc gì trị đau đầu không?' },
      wrong: [
        { en: 'Do you have a headache?', why: 'Câu này hỏi dược sĩ có bị đau đầu không.' },
        { en: 'Do you have something for a toothache?', why: 'Toothache là đau răng, đau đầu là headache.' },
      ],
    },
    {
      partner: { en: 'How long have you had it?', vi: 'Bạn bị bao lâu rồi?' },
      cue: 'từ sáng nay',
      reply: { en: 'Since this morning.', vi: 'Từ sáng nay.' },
      wrong: [
        { en: 'For this morning.', why: 'For đi với khoảng thời gian; mốc bắt đầu thì dùng since.' },
        { en: 'Until this morning.', why: 'Until là "cho đến": thành ra sáng nay đã hết đau.' },
      ],
    },
    {
      partner: { en: 'Do you have a fever?', vi: 'Bạn có sốt không?' },
      cue: 'không sốt, chỉ đau họng',
      reply: { en: 'No, just a sore throat.', vi: 'Không, chỉ đau họng thôi.' },
      wrong: [
        { en: 'No, just a sore tooth.', why: 'Tooth là răng, câu này là đau răng.' },
        { en: 'Yes, I have a high fever.', why: 'Câu này là bị sốt cao.' },
      ],
    },
    {
      partner: { en: 'Are you allergic to any medicine?', vi: 'Bạn có dị ứng thuốc nào không?' },
      cue: 'theo mình biết thì không',
      reply: { en: 'No, not that I know of.', vi: 'Theo mình biết thì không.' },
      wrong: [
        { en: "No, I don't know any medicine.", why: 'Câu này là mình không biết loại thuốc nào.' },
        { en: "Yes, I'm allergic to penicillin.", why: 'Câu này là có dị ứng.' },
      ],
    },
    {
      partner: { en: 'Take one of these every six hours, after meals.', vi: 'Cứ sáu tiếng uống một viên, sau bữa ăn.' },
      cue: 'hỏi lại: uống sau khi ăn, đúng không',
      reply: { en: 'So I take it after eating, right?', vi: 'Vậy là ăn xong mới uống, đúng không?' },
      wrong: [
        { en: 'So I take it before eating, right?', why: 'Before là trước khi ăn.' },
        { en: 'So I took it after eating, right?', why: 'Took là đã uống rồi, trong khi bạn chưa uống.' },
      ],
    },
    {
      partner: { en: "That's right. No more than four a day.", vi: 'Đúng rồi. Một ngày không quá bốn viên.' },
      cue: 'hỏi thuốc có gây buồn ngủ không',
      reply: { en: 'Will it make me sleepy?', vi: 'Thuốc này có làm mình buồn ngủ không?' },
      wrong: [
        { en: 'Will it make me hungry?', why: 'Hungry là đói bụng, buồn ngủ là sleepy.' },
        { en: 'Will it make me to sleep?', why: 'Sai ngữ pháp: sau make me không có to.' },
      ],
    },
  ],
  closing: { en: "No, it shouldn't. Feel better soon!", vi: 'Không đâu. Chúc bạn mau khỏe!' },
  phrases: [
    {
      id: 'pharmacy/headache',
      en: 'Do you have something for a headache?',
      vi: 'Bạn có thuốc gì trị đau đầu không?',
      cue: 'Bạn hỏi mua thuốc ở quầy',
      note: 'Something for... là thuốc hay đồ để trị cái gì đó.',
      alt: ['Have you got anything for a headache?'],
    },
    {
      id: 'pharmacy/since-morning',
      en: "I've had it since this morning.",
      vi: 'Mình bị từ sáng nay.',
      cue: 'Dược sĩ hỏi bạn bị bao lâu rồi',
      note: 'Since đi với mốc bắt đầu, for đi với khoảng thời gian.',
      alt: ['It started this morning.'],
      orders: ["Since this morning I've had it."],
    },
    {
      id: 'pharmacy/sore-throat',
      en: 'I have a sore throat.',
      vi: 'Mình bị đau họng.',
      cue: 'Bạn kể triệu chứng ở cổ',
      alt: ['My throat hurts.'],
    },
    {
      id: 'pharmacy/not-that-i-know',
      en: 'No, not that I know of.',
      vi: 'Theo mình biết thì không.',
      cue: 'Người ta hỏi bạn có dị ứng thuốc không',
      note: 'Dùng khi nghĩ là không nhưng không dám chắc hẳn.',
      alt: ["I don't think so."],
    },
    {
      id: 'pharmacy/sleepy',
      en: 'Will it make me sleepy?',
      vi: 'Thuốc này có làm mình buồn ngủ không?',
      cue: 'Uống xong bạn còn phải lái xe',
      alt: ['Does it cause drowsiness?'],
    },
  ],
  tip: {
    title: 'for hay since',
    explain: 'Khoảng thời gian dùng for, mốc bắt đầu dùng since.',
    wrong: "I've had it since two days.",
    right: "I've had it for two days.",
  },
}
