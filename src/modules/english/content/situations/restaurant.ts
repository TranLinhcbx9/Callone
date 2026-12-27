import type { Situation } from '@/modules/english/content/types'

export const restaurant: Situation = {
  id: 'restaurant',
  group: 'food',
  title: 'Ở nhà hàng',
  goal: 'Xin bàn, gọi món, khen món và tính tiền.',
  setting: 'Bạn và một người bạn vào quán ăn tối, chưa đặt bàn trước.',
  partnerName: 'Phục vụ',
  level: 1,
  icon: 'utensils',
  hue: 350,
  turns: [
    {
      partner: { en: 'Good evening. How many of you?', vi: 'Chào buổi tối. Mình đi mấy người ạ?' },
      cue: 'xin bàn cho hai người',
      reply: { en: 'A table for two, please.', vi: 'Cho mình bàn hai người.' },
      wrong: [
        { en: 'A table for twelve, please.', why: 'Twelve là mười hai, hai người là two.' },
        { en: 'A table for second, please.', why: 'Second là thứ hai trong thứ tự. Đếm người thì dùng two.' },
      ],
    },
    {
      partner: { en: 'Right this way. Can I get you something to drink?', vi: 'Mời đi lối này. Bạn uống gì trước không ạ?' },
      cue: 'trước mắt chỉ cần nước lọc',
      reply: { en: 'Just water for now, please.', vi: 'Trước mắt cho mình nước lọc thôi.' },
      wrong: [
        { en: 'No water for me, thanks.', why: 'Câu này là không lấy nước, ngược với ý bạn.' },
        { en: 'Just a waiter, please.', why: 'Waiter là người phục vụ, water mới là nước.' },
      ],
    },
    {
      partner: { en: 'Are you ready to order?', vi: 'Bạn gọi món được chưa ạ?' },
      cue: 'chưa, xin thêm vài phút',
      reply: { en: 'Not yet. Can we have a few more minutes?', vi: 'Chưa ạ. Cho bọn mình thêm vài phút nhé.' },
      wrong: [
        { en: "Yes, we're ready to order.", why: 'Câu này là đã chọn xong, trong khi bạn cần thêm thời gian.' },
        { en: 'Not yet. Can we have more few minutes?', why: 'Sai trật tự từ: phải nói a few more minutes.' },
      ],
    },
    {
      partner: { en: 'Of course. So, what would you like?', vi: 'Dạ được. Vậy bạn dùng món gì ạ?' },
      cue: 'gọi phở bò',
      reply: { en: "I'll have the beef noodle soup.", vi: 'Cho mình phở bò.' },
      wrong: [
        { en: "I'm the beef noodle soup.", why: 'Câu này là "mình là bát phở bò".' },
        { en: "I'll having the beef noodle soup.", why: "Sau I'll, động từ để nguyên: I'll have." },
      ],
    },
    {
      partner: { en: 'How is everything?', vi: 'Món ăn ổn cả chứ ạ?' },
      cue: 'rất ngon, cảm ơn',
      reply: { en: "It's delicious, thank you.", vi: 'Ngon lắm, cảm ơn bạn.' },
      wrong: [
        { en: "It's very expensive, thank you.", why: 'Expensive là đắt, không phải ngon.' },
        { en: "It's very deliciously, thank you.", why: 'Sau is dùng tính từ: delicious, không phải deliciously.' },
      ],
    },
    {
      partner: { en: 'Can I get you anything else?', vi: 'Bạn cần thêm gì nữa không ạ?' },
      cue: 'không, xin tính tiền',
      reply: { en: 'Could we have the bill, please?', vi: 'Không ạ. Tính tiền giúp bọn mình nhé.' },
      wrong: [
        { en: 'Could we have the bell, please?', why: 'Bell là cái chuông, hóa đơn là bill.' },
        { en: 'Could you pay the bill, please?', why: 'Câu này nhờ người phục vụ trả tiền.' },
      ],
    },
  ],
  closing: { en: "Certainly. I'll bring it right over.", vi: 'Vâng ạ. Mình mang ra ngay.' },
  phrases: [
    {
      id: 'restaurant/table-for-two',
      en: 'A table for two, please.',
      vi: 'Cho mình bàn hai người.',
      cue: 'Bạn vừa bước vào quán cùng một người bạn',
      alt: ['Two of us, please.'],
    },
    {
      id: 'restaurant/few-more-minutes',
      en: 'Can we have a few more minutes?',
      vi: 'Cho bọn mình thêm vài phút nhé.',
      cue: 'Chưa chọn xong mà phục vụ đã đến hỏi',
      alt: ['We need a few more minutes.'],
    },
    {
      id: 'restaurant/ill-have',
      en: "I'll have the beef noodle soup.",
      vi: 'Cho mình phở bò.',
      cue: 'Đến lúc gọi món chính',
      note: "I'll have... là cách gọi món rất tự nhiên.",
      alt: ['Can I get the beef noodle soup, please?'],
    },
    {
      id: 'restaurant/delicious',
      en: "It's really delicious, thank you.",
      vi: 'Ngon lắm, cảm ơn bạn.',
      cue: 'Phục vụ hỏi món ăn có ổn không',
      alt: ["Everything's great, thanks."],
      orders: ["Thank you, it's really delicious."],
    },
    {
      id: 'restaurant/the-bill',
      en: 'Could we have the bill, please?',
      vi: 'Tính tiền giúp bọn mình nhé.',
      cue: 'Ăn xong, bạn muốn trả tiền',
      note: 'Người Mỹ hay gọi hóa đơn ở quán ăn là check.',
      alt: ['Can we get the check, please?'],
      orders: ['Could we please have the bill?', 'Please could we have the bill?'],
    },
  ],
  tip: {
    title: 'Gọi món đừng nói I am',
    explain: 'I am là "mình là". Muốn gọi món thì nói I\'ll have hoặc Can I have.',
    wrong: "I'm chicken.",
    right: "I'll have the chicken.",
  },
}
