import type { Situation } from '@/modules/english/content/types'

export const repeat: Situation = {
  id: 'repeat',
  group: 'meet',
  title: 'Khi chưa nghe kịp',
  goal: 'Nhờ nói lại, nói chậm và hỏi nghĩa một từ.',
  setting: 'Tom, đồng nghiệp người Mỹ, báo tin về buổi họp nhưng nói nhanh quá.',
  partnerName: 'Tom',
  level: 1,
  icon: 'ear',
  hue: 215,
  turns: [
    {
      partner: { en: "So the meeting's been moved to Thursday at ten.", vi: 'Buổi họp dời sang mười giờ thứ Năm rồi nhé.' },
      cue: 'chưa nghe kịp, nhờ nói lại',
      reply: { en: 'Sorry, could you say that again?', vi: 'Xin lỗi, bạn nói lại được không?' },
      wrong: [
        { en: 'Sorry, can I say that again?', why: 'Can I say là bạn xin được nói lại, không phải nhờ người kia.' },
        { en: 'Sorry, could you said that again?', why: 'Sau could, động từ để nguyên: could you say.' },
      ],
    },
    {
      partner: { en: "Sure. Meeting's now Thursday at ten, in room two.", vi: 'Được. Giờ họp là mười giờ thứ Năm, ở phòng hai.' },
      cue: 'vẫn nhanh quá, nhờ nói chậm lại',
      reply: { en: 'Could you speak a bit slower, please?', vi: 'Bạn nói chậm lại một chút được không?' },
      wrong: [
        { en: 'Could you speak a bit louder, please?', why: 'Louder là to hơn, không phải chậm hơn.' },
        { en: 'Could you speak a bit slow down, please?', why: 'Ghép thừa: nói speak a bit slower, hoặc slow down a bit.' },
      ],
    },
    {
      partner: { en: "No problem. Thursday. Ten o'clock. Room two.", vi: 'Được thôi. Thứ Năm. Mười giờ. Phòng hai.' },
      cue: 'hỏi lại cho chắc có phải thứ Năm không',
      reply: { en: 'Did you say Thursday?', vi: 'Bạn vừa nói thứ Năm đúng không?' },
      wrong: [
        { en: 'Did you say Tuesday?', why: 'Tuesday là thứ Ba, thứ Năm là Thursday.' },
        { en: 'Did you said Thursday?', why: 'Sau did, động từ để nguyên: did you say.' },
      ],
    },
    {
      partner: { en: "Yes. And there's a quick stand-up before it.", vi: 'Đúng. Trước đó còn có một buổi stand-up ngắn.' },
      cue: 'hỏi stand-up nghĩa là gì',
      reply: { en: 'What does stand-up mean?', vi: 'Stand-up nghĩa là gì vậy?' },
      wrong: [
        { en: 'What means stand-up?', why: 'Thiếu trợ động từ: phải nói What does ... mean.' },
        { en: 'How do you spell stand-up?', why: 'Đây là hỏi đánh vần, không hỏi nghĩa.' },
      ],
    },
    {
      partner: { en: "It's a short meeting where everyone gives an update.", vi: 'Là buổi họp ngắn, mỗi người báo nhanh việc đang làm.' },
      cue: 'hiểu rồi, cảm ơn đã giải thích',
      reply: { en: 'Oh, I see. Thanks for explaining.', vi: 'À, mình hiểu rồi. Cảm ơn bạn đã giải thích.' },
      wrong: [
        { en: 'I can see you. Thank you.', why: 'I can see you là "mình nhìn thấy bạn", không phải "mình hiểu rồi".' },
        { en: 'Oh, I see. Thanks for explain.', why: 'Sau for dùng dạng -ing: for explaining.' },
      ],
    },
    {
      partner: { en: 'Do you want me to email you the details?', vi: 'Bạn có muốn mình gửi chi tiết qua email không?' },
      cue: 'có, được vậy thì đỡ quá',
      reply: { en: 'Yes, please. That would be a big help.', vi: 'Có, bạn gửi giúp mình. Vậy thì đỡ quá.' },
      wrong: [
        { en: "Sure, I'll email you the details.", why: "I'll email you là bạn sẽ gửi cho Tom, ngược vai rồi." },
        { en: "No, thanks. I've got it all.", why: 'Đây là từ chối vì đã nắm đủ, trong khi bạn muốn nhận.' },
      ],
    },
  ],
  closing: { en: "Great, I'll send it over now.", vi: 'Được, mình gửi ngay đây.' },
  phrases: [
    {
      id: 'repeat/say-again',
      en: 'Sorry, could you say that again?',
      orders: ['Could you say that again, sorry?'],
      vi: 'Xin lỗi, bạn nói lại được không?',
      cue: 'Bạn chưa nghe kịp câu vừa rồi',
      alt: ['Sorry, what was that?'],
    },
    {
      id: 'repeat/slower',
      en: 'Could you speak a bit slower, please?',
      vi: 'Bạn nói chậm lại một chút được không?',
      cue: 'Đồng nghiệp đang nói nhanh quá',
      alt: ['Could you slow down a little, please?'],
      orders: ['Could you please speak a bit slower?', 'Please could you speak a bit slower?'],
    },
    {
      id: 'repeat/did-you-say',
      en: 'Did you say Thursday?',
      vi: 'Bạn vừa nói thứ Năm đúng không?',
      cue: 'Bạn hỏi lại ngày cho chắc',
      alt: ['Thursday, right?'],
    },
    {
      id: 'repeat/what-does-it-mean',
      en: 'What does stand-up mean?',
      vi: 'Stand-up nghĩa là gì vậy?',
      cue: 'Bạn nghe thấy một từ chưa biết',
      note: 'Thay stand-up bằng từ bạn muốn hỏi.',
      alt: ['What do you mean by stand-up?'],
    },
    {
      id: 'repeat/i-see',
      en: 'Oh, I see. Thanks for explaining.',
      vi: 'À, mình hiểu rồi. Cảm ơn bạn đã giải thích.',
      cue: 'Người ta vừa giải thích xong',
      note: 'I see nghĩa là "mình hiểu rồi".',
      alt: ['Got it, thanks.'],
      orders: ['Thanks for explaining. Oh, I see.'],
    },
  ],
  tip: {
    title: 'Repeat that, không phải repeat me',
    explain: 'Sau repeat là thứ cần nhắc lại (that), không phải người. Muốn nhờ nói lại thì nói repeat that.',
    wrong: 'Could you repeat me, please?',
    right: 'Could you repeat that, please?',
  },
}
