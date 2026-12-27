import type { Situation } from '@/modules/english/content/types'

export const meeting: Situation = {
  id: 'meeting',
  group: 'meet',
  title: 'Làm quen',
  goal: 'Giới thiệu được tên, quê, nghề và chào tạm biệt.',
  setting: 'Ở một buổi gặp mặt, có người bạn chưa quen đến bắt chuyện.',
  partnerName: 'Anna',
  level: 1,
  icon: 'handshake',
  hue: 18,
  turns: [
    {
      partner: { en: "Hi! I don't think we've met. I'm Anna.", vi: 'Chào bạn! Hình như mình chưa gặp nhau. Mình là Anna.' },
      cue: 'chào lại, giới thiệu mình tên Minh',
      reply: { en: "Hi, I'm Minh. Nice to meet you.", vi: 'Chào bạn, mình là Minh. Rất vui được gặp bạn.' },
      wrong: [
        { en: "Hi, you're Minh. Nice to meet you.", why: "You're là \"bạn là\", thành ra bảo người kia tên Minh." },
        { en: 'Hi, my name Minh. Nice to meet you.', why: 'Thiếu is: phải nói my name is Minh.' },
      ],
    },
    {
      partner: { en: 'Nice to meet you too. Where are you from?', vi: 'Mình cũng rất vui. Bạn từ đâu đến?' },
      cue: 'đến từ Việt Nam',
      reply: { en: "I'm from Vietnam.", vi: 'Mình đến từ Việt Nam.' },
      wrong: [
        { en: "I'm going to Vietnam.", why: 'Going to là đang hoặc sắp đi tới đó, không nói quê.' },
        { en: 'I come from Vietnamese.', why: 'Vietnamese là người hoặc tiếng Việt, tên nước là Vietnam.' },
      ],
    },
    {
      partner: { en: 'Oh, nice! So what do you do?', vi: 'Hay quá! Thế bạn làm nghề gì?' },
      cue: 'làm kế toán',
      reply: { en: "I'm an accountant.", vi: 'Mình làm kế toán.' },
      wrong: [
        { en: "I'm doing fine, thanks.", why: 'Câu này đáp lời hỏi thăm sức khỏe. What do you do là hỏi nghề.' },
        { en: "I'm accountant.", why: 'Nói nghề của một người phải có a hoặc an: an accountant.' },
      ],
    },
    {
      partner: { en: "That's cool. How long have you been here?", vi: 'Hay đấy. Bạn đến đây được bao lâu rồi?' },
      cue: 'mới được hai tuần',
      reply: { en: 'Just two weeks.', vi: 'Mới hai tuần thôi.' },
      wrong: [
        { en: 'Since two weeks.', why: 'Since đi với mốc bắt đầu. Khoảng thời gian thì nói for two weeks.' },
        { en: 'In two weeks.', why: 'In two weeks là "hai tuần nữa", chuyện chưa xảy ra.' },
      ],
    },
    {
      partner: { en: 'Are you enjoying it so far?', vi: 'Đến giờ bạn thấy thích chứ?' },
      cue: 'rất thích, mọi người thân thiện',
      reply: { en: 'Yes, I love it. People are really friendly.', vi: 'Có, mình thích lắm. Mọi người thân thiện thật.' },
      wrong: [
        { en: "Yes, I'd love to. Thanks for asking me.", why: "I'd love to là nhận lời mời, còn đây là hỏi bạn thấy thế nào." },
        { en: 'Yes, I am enjoy it. People are friendly.', why: 'Sau am phải là enjoying, hoặc bỏ am: I enjoy it.' },
      ],
    },
    {
      partner: { en: 'Glad to hear it. Well, I should get going.', vi: 'Nghe vậy mừng quá. Thôi, mình phải đi đây.' },
      cue: 'nói chuyện rất vui, hẹn gặp lại',
      reply: { en: 'It was great talking to you. See you!', vi: 'Nói chuyện với bạn vui lắm. Hẹn gặp lại!' },
      wrong: [
        { en: 'How do you do? Nice to meet you.', why: 'Đây là lời chào lúc mới gặp, không dùng khi chia tay.' },
        { en: 'It was great talk to you. See you!', why: 'Sau great phải là talking: great talking to you.' },
      ],
    },
  ],
  closing: { en: 'See you around, Minh!', vi: 'Hẹn gặp lại nhé, Minh!' },
  phrases: [
    {
      id: 'meeting/nice-to-meet-you',
      en: "Hi, I'm Minh. Nice to meet you.",
      vi: 'Chào bạn, mình là Minh. Rất vui được gặp bạn.',
      cue: 'Bạn tự giới thiệu với người mới gặp',
      note: 'Thay Minh bằng tên của bạn.',
      alt: ["I'm Minh. Good to meet you."],
      orders: ["Hi, nice to meet you. I'm Minh."],
    },
    {
      id: 'meeting/where-from',
      en: 'Where are you from?',
      vi: 'Bạn từ đâu đến?',
      cue: 'Bạn muốn biết quê của người mới quen',
      alt: ['Where do you come from?'],
    },
    {
      id: 'meeting/what-do-you-do',
      en: 'So, what do you do?',
      vi: 'Thế bạn làm nghề gì?',
      cue: 'Bạn hỏi nghề của người mới quen',
      note: 'Cách hỏi nghề tự nhiên, không cần từ job.',
      alt: ['What do you do for work?'],
    },
    {
      id: 'meeting/been-here',
      en: "I've been here for two weeks.",
      vi: 'Mình đến đây được hai tuần rồi.',
      cue: 'Người ta hỏi bạn đến đây bao lâu rồi',
      note: "I've been here for... tính từ lúc đến cho tới bây giờ.",
      alt: ['Just two weeks.'],
      orders: ["For two weeks I've been here."],
    },
    {
      id: 'meeting/great-talking',
      en: 'It was great talking to you.',
      vi: 'Nói chuyện với bạn vui lắm.',
      cue: 'Bạn chào tạm biệt sau một lúc trò chuyện',
      alt: ['Nice talking to you.'],
    },
  ],
  tip: {
    title: 'Đừng bỏ quên am, is, are',
    explain: 'Trước from phải có động từ to be, dù tiếng Việt chỉ nói "mình từ Việt Nam".',
    wrong: 'I from Vietnam.',
    right: "I'm from Vietnam.",
  },
}
