import type { Situation } from '@/modules/english/content/types'

/** Bài mẫu: chuẩn chất lượng cho các bài tình huống khác. */
export const coffee: Situation = {
  id: 'coffee',
  group: 'food',
  title: 'Gọi đồ uống',
  goal: 'Gọi được một ly mang đi và trả tiền.',
  setting: 'Bạn đứng ở quầy một quán cà phê, muốn mua mang đi.',
  partnerName: 'Nhân viên',
  level: 1,
  icon: 'coffee',
  hue: 62,
  turns: [
    {
      partner: { en: 'Hi there! What can I get for you?', vi: 'Chào bạn! Bạn dùng gì ạ?' },
      cue: 'gọi một ly cà phê đá',
      reply: { en: 'Can I have an iced coffee, please?', vi: 'Cho mình một ly cà phê đá nhé.' },
      wrong: [
        { en: 'Can you have an iced coffee, please?', why: 'Hỏi nhân viên có uống được không, không phải gọi món cho mình.' },
        { en: 'I like iced coffee very much.', why: 'Đây là khen, chưa gọi món.' },
      ],
    },
    {
      partner: { en: 'Sure. What size would you like?', vi: 'Vâng. Bạn lấy cỡ nào?' },
      cue: 'cỡ nhỏ',
      reply: { en: 'A small one, please.', vi: 'Cho mình cỡ nhỏ.' },
      wrong: [
        { en: 'Just a little, please.', why: 'A little là "một chút", không phải cỡ ly.' },
        { en: 'Yes, I would.', why: 'Người ta hỏi cỡ nào, không hỏi có hay không.' },
      ],
    },
    {
      partner: { en: 'For here or to go?', vi: 'Bạn uống ở đây hay mang đi?' },
      cue: 'mang đi',
      reply: { en: 'To go, please.', vi: 'Mình mang đi.' },
      wrong: [
        { en: 'For here, please.', why: 'Câu này là uống tại quán.' },
        { en: "I'm going now.", why: 'Câu này là "mình đi đây".' },
      ],
    },
    {
      partner: { en: 'Would you like sugar?', vi: 'Bạn có lấy đường không?' },
      cue: 'ít đường thôi',
      reply: { en: 'Just a little, please.', vi: 'Cho mình một chút thôi.' },
      wrong: [
        { en: 'No sugar, thanks.', why: 'Câu này là không lấy đường.' },
        { en: 'A small one, please.', why: 'Small nói cỡ ly, không nói lượng đường.' },
      ],
    },
    {
      partner: { en: 'Anything else?', vi: 'Bạn còn gọi gì nữa không?' },
      cue: 'vậy thôi, cảm ơn',
      reply: { en: "No, that's it, thanks.", vi: 'Không, vậy thôi, cảm ơn.' },
      wrong: [
        { en: 'Me too, thanks.', why: 'Me too là "mình cũng vậy", không trả lời câu hỏi còn gọi gì nữa không.' },
        { en: "You're welcome.", why: 'Câu này để đáp lời cảm ơn.' },
      ],
    },
    {
      partner: { en: "That's three fifty, please.", vi: 'Của bạn hết ba đô rưỡi.' },
      cue: 'hỏi trả thẻ được không',
      reply: { en: 'Can I pay by card?', vi: 'Mình trả bằng thẻ được không?' },
      wrong: [
        { en: 'Can I have your card?', why: 'Câu này xin thẻ của nhân viên.' },
        { en: 'How much is the card?', why: 'Câu này hỏi giá tấm thẻ.' },
      ],
    },
  ],
  closing: { en: "Of course. Here's your coffee. Enjoy!", vi: 'Được chứ. Cà phê của bạn đây. Chúc ngon miệng!' },
  phrases: [
    {
      id: 'coffee/can-i-have',
      en: 'Can I have an iced coffee, please?',
      vi: 'Cho mình một ly cà phê đá nhé.',
      cue: 'Bạn đang gọi món ở quầy',
      note: 'Can I have... dùng để gọi gần như mọi thứ.',
      alt: ['Could I get an iced coffee, please?'],
      orders: ['Can I please have an iced coffee?', 'Please can I have an iced coffee?'],
    },
    {
      id: 'coffee/small-one',
      en: 'A small one, please.',
      vi: 'Cho mình cỡ nhỏ.',
      cue: 'Người ta hỏi bạn lấy cỡ nào',
      note: 'One thay cho đồ uống vừa nhắc tới.',
      alt: ['Small, please.'],
    },
    {
      id: 'coffee/to-go',
      en: 'To go, please.',
      vi: 'Mình mang đi.',
      cue: 'Người ta hỏi uống ở đây hay mang đi',
      note: 'Ở Anh người ta hay nói takeaway.',
      alt: ['Takeaway, please.'],
    },
    {
      id: 'coffee/thats-it',
      en: "No, that's it, thanks.",
      vi: 'Không, vậy thôi, cảm ơn.',
      cue: 'Người ta hỏi còn gọi gì nữa không',
      alt: ["That's all, thank you."],
      orders: ["No, thanks, that's it."],
    },
    {
      id: 'coffee/pay-by-card',
      en: 'Can I pay by card?',
      vi: 'Mình trả bằng thẻ được không?',
      cue: 'Đến lúc trả tiền',
      alt: ['Do you take cards?'],
    },
  ],
  tip: {
    title: 'Đừng quên a và an',
    explain: 'Đồ đếm được, một cái thì có a hoặc an đứng trước.',
    wrong: 'Can I have sandwich?',
    right: 'Can I have a sandwich?',
  },
}
