import type { Situation } from '@/modules/english/content/types'

export const directions: Situation = {
  id: 'directions',
  group: 'travel',
  title: 'Hỏi đường',
  goal: 'Hỏi được đường đến ga và nhắc lại cho chắc.',
  setting: 'Bạn đang ở một thành phố lạ, muốn ra ga tàu. Bạn chặn một người đi đường để hỏi.',
  partnerName: 'Người qua đường',
  level: 1,
  icon: 'map',
  hue: 112,
  turns: [
    {
      cue: 'mở lời, hỏi ga tàu ở đâu',
      reply: { en: "Excuse me, where's the train station?", vi: 'Xin lỗi, ga tàu ở đâu ạ?' },
      wrong: [
        { en: "Excuse me, where's the train from?", why: 'Câu này hỏi tàu từ đâu tới, không hỏi ga ở đâu.' },
        { en: 'Excuse me, where the station is?', why: 'Sai trật tự từ: câu hỏi phải là where is rồi mới đến the station.' },
      ],
    },
    {
      partner: { en: 'Go straight, then turn left at the bank.', vi: 'Bạn đi thẳng rồi rẽ trái ở chỗ ngân hàng.' },
      cue: 'hỏi từ đây đến đó có xa không',
      reply: { en: 'Is it far from here?', vi: 'Từ đây đến đó có xa không?' },
      wrong: [
        { en: 'Is it open right now?', why: 'Câu này hỏi bây giờ có mở cửa không, không hỏi xa hay gần.' },
        { en: 'Does it far from here?', why: 'Sai ngữ pháp: far là tính từ nên hỏi bằng Is it, không dùng Does it.' },
      ],
    },
    {
      partner: { en: 'No, about five minutes on foot.', vi: 'Không, đi bộ chừng năm phút.' },
      cue: 'nhắc lại cho chắc: đến ngân hàng thì rẽ trái',
      reply: { en: 'So I turn left at the bank, right?', vi: 'Vậy là đến ngân hàng thì rẽ trái, đúng không?' },
      wrong: [
        { en: 'So I turned left at the bank, right?', why: 'Turned là đã rẽ rồi, trong khi bạn chưa đi.' },
        { en: 'So you left the bank, right?', why: 'Left ở đây là "rời đi": câu này hỏi người ta vừa rời ngân hàng à.' },
      ],
    },
    {
      partner: { en: "Yes, that's right. You can't miss it.", vi: 'Đúng rồi. Dễ thấy lắm.' },
      cue: 'hỏi gần đó có cây ATM không',
      reply: { en: 'Is there an ATM near there?', vi: 'Gần đó có cây ATM không?' },
      wrong: [
        { en: 'Is the ATM working?', why: 'Câu này hỏi cây ATM có chạy không, chưa hỏi gần đó có hay không.' },
        { en: 'Have an ATM near there?', why: 'Sai ngữ pháp: hỏi ở đâu đó có gì không thì dùng Is there, không dùng Have.' },
      ],
    },
    {
      partner: { en: "There's one inside the station.", vi: 'Trong ga có một cái.' },
      cue: 'cảm ơn người ta đã giúp',
      reply: { en: 'Great, thanks for your help.', vi: 'Tốt quá, cảm ơn bạn đã giúp.' },
      wrong: [
        { en: 'Great, thank you for asking me.', why: 'Câu này cảm ơn vì được hỏi, mà bạn mới là người hỏi.' },
        { en: 'No problem, happy to help.', why: 'Đây là câu của người giúp nói, không phải người được giúp.' },
      ],
    },
  ],
  closing: { en: "You're welcome. Have a good one!", vi: 'Không có gì. Chúc bạn một ngày vui!' },
  phrases: [
    {
      id: 'directions/where-is-station',
      en: "Excuse me, where's the train station?",
      vi: 'Xin lỗi, ga tàu ở đâu ạ?',
      cue: 'Chặn người đi đường để hỏi ga',
      note: 'Mở đầu bằng Excuse me rồi mới hỏi.',
      alt: ['Excuse me, how do I get to the train station?'],
    },
    {
      id: 'directions/is-it-far',
      en: 'Is it far from here?',
      vi: 'Từ đây đến đó có xa không?',
      cue: 'Bạn đang cân nhắc đi bộ hay gọi xe',
      alt: ['Is it a long way?'],
    },
    {
      id: 'directions/turn-left',
      en: 'So I turn left at the bank, right?',
      vi: 'Vậy là đến ngân hàng thì rẽ trái, đúng không?',
      cue: 'Nhắc lại đường vừa được chỉ',
      note: 'Thêm right ở cuối để người ta xác nhận.',
      orders: ['So at the bank I turn left, right?'],
    },
    {
      id: 'directions/is-there-atm',
      en: 'Is there an ATM near here?',
      vi: 'Gần đây có cây ATM không?',
      cue: 'Bạn cần rút tiền mặt',
      note: 'Is there... dùng để hỏi quanh đây có thứ gì không.',
      alt: ['Is there a cash machine near here?'],
    },
    {
      id: 'directions/thanks-help',
      en: 'Thanks so much for your help.',
      vi: 'Cảm ơn bạn nhiều vì đã giúp.',
      cue: 'Người đi đường đã chỉ xong',
      alt: ['Thank you, that really helps.'],
    },
  ],
  tip: {
    title: 'Trong câu hỏi, is đứng trước',
    explain: 'Hỏi ở đâu thì nói where is rồi mới đến nơi cần tìm.',
    wrong: 'Where the bank is?',
    right: 'Where is the bank?',
  },
}
