import type { Situation } from '@/modules/english/content/types'

export const clothes: Situation = {
  id: 'clothes',
  group: 'food',
  title: 'Mua quần áo',
  goal: 'Hỏi mặc thử, đổi cỡ, hỏi giá và chốt mua.',
  setting: 'Bạn vào một cửa hàng quần áo, ngắm mấy chiếc áo khoác.',
  partnerName: 'Người bán',
  level: 2,
  icon: 'bag',
  hue: 262,
  turns: [
    {
      partner: { en: 'Hi! Are you looking for anything in particular?', vi: 'Chào bạn! Bạn đang tìm món gì cụ thể không?' },
      cue: 'chỉ xem thôi',
      reply: { en: "I'm just looking, thanks.", vi: 'Mình chỉ xem thôi, cảm ơn.' },
      wrong: [
        { en: "I'm looking for a jacket, thanks.", why: 'Câu này là đang tìm mua áo khoác, không phải chỉ xem.' },
        { en: "I'm just look, thanks.", why: "Sau I'm phải là looking." },
      ],
    },
    {
      partner: { en: 'No problem. Let me know if you need any help.', vi: 'Không sao. Cần gì bạn cứ gọi nhé.' },
      cue: 'xin mặc thử chiếc áo khoác này',
      reply: { en: 'Actually, can I try this jacket on?', vi: 'À, mình mặc thử áo khoác này được không?' },
      wrong: [
        { en: 'Actually, can you try this jacket on?', why: 'Câu này nhờ người bán mặc thử.' },
        { en: 'Actually, can I buy this jacket online?', why: 'Đây là hỏi mua qua mạng, không phải xin mặc thử.' },
      ],
    },
    {
      partner: { en: 'Of course. What size are you?', vi: 'Được chứ. Bạn mặc cỡ nào?' },
      cue: 'mặc cỡ vừa',
      reply: { en: "I'm a medium.", vi: 'Mình mặc cỡ vừa.' },
      wrong: [
        { en: "I'm a middle.", why: 'Cỡ vừa là medium. Middle là "ở giữa".' },
        { en: "I'm twenty-five.", why: 'Câu này nói tuổi, người ta hỏi cỡ áo.' },
      ],
    },
    {
      partner: { en: 'So, how does it fit?', vi: 'Sao, mặc có vừa không?' },
      cue: 'hơi chật, hỏi có cỡ lớn hơn không',
      reply: { en: "It's a bit tight. Do you have a bigger one?", vi: 'Hơi chật. Có cái lớn hơn không?' },
      wrong: [
        { en: "It's a bit loose. Do you have a bigger one?", why: 'Loose là rộng. Đã rộng thì không cần cái lớn hơn.' },
        { en: "It's a bit tight. Do you have a more big one?", why: 'So sánh hơn của big là bigger, không nói more big.' },
      ],
    },
    {
      partner: { en: "Here's a large. We've also got it in blue.", vi: 'Đây là cỡ lớn. Mẫu này còn có màu xanh dương nữa.' },
      cue: 'thích chiếc này rồi, hỏi giá',
      reply: { en: 'I like this one. How much is it?', vi: 'Mình thích cái này. Bao nhiêu tiền vậy?' },
      wrong: [
        { en: 'I like this one. How many is it?', why: 'How many hỏi số lượng. Hỏi giá thì dùng how much.' },
        { en: 'I like this one. How big is it?', why: 'How big là hỏi to cỡ nào, không hỏi giá.' },
      ],
    },
    {
      partner: { en: "It's forty dollars. Would you like to take it?", vi: 'Bốn mươi đô. Bạn lấy chứ?' },
      cue: 'đồng ý mua',
      reply: { en: "Yes, I'll take it.", vi: 'Vâng, mình lấy.' },
      wrong: [
        { en: "Yes, I'll take it off.", why: 'Take off là cởi ra, không phải mua.' },
        { en: "Yes, I'll bring it.", why: 'Bring là mang đến. Đồng ý mua thì nói take it.' },
      ],
    },
  ],
  closing: { en: 'Great. You can pay over here.', vi: 'Tuyệt. Bạn thanh toán ở đằng này nhé.' },
  phrases: [
    {
      id: 'clothes/just-looking',
      en: "I'm just looking, thanks.",
      vi: 'Mình chỉ xem thôi, cảm ơn.',
      cue: 'Người bán hỏi mà bạn chỉ muốn xem',
      alt: ['Just browsing, thanks.'],
      orders: ["Thanks, I'm just looking."],
    },
    {
      id: 'clothes/try-on',
      en: 'Can I try this jacket on?',
      vi: 'Mình mặc thử áo khoác này được không?',
      cue: 'Bạn thấy một chiếc áo ưng mắt',
      note: 'Try on là mặc thử. Đồ gì cũng nói được: Can I try this on?',
      alt: ['Can I try this on?'],
      orders: ['Can I try on this jacket?'],
    },
    {
      id: 'clothes/bigger-one',
      en: 'Do you have a bigger one?',
      vi: 'Có cái nào lớn hơn không?',
      cue: 'Đồ mặc thử bị chật',
      alt: ['Have you got a larger size?'],
    },
    {
      id: 'clothes/how-much',
      en: 'How much is this jacket?',
      vi: 'Áo khoác này bao nhiêu tiền?',
      cue: 'Bạn muốn biết giá trước khi mua',
      alt: ['How much does this cost?'],
    },
    {
      id: 'clothes/take-it',
      en: "I'll take it, thanks.",
      vi: 'Mình lấy cái này, cảm ơn.',
      cue: 'Bạn đã quyết định mua',
      note: 'Take ở đây nghĩa là mua, lấy.',
      alt: ["I'll get this one."],
      orders: ["Thanks, I'll take it."],
    },
  ],
  tip: {
    title: 'Jeans là số nhiều',
    explain: 'Quần có hai ống nên jeans, pants, shorts đi với these, không đi với this.',
    wrong: 'I like this jeans.',
    right: 'I like these jeans.',
  },
}
