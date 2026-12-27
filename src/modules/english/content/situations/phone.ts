import type { Situation } from '@/modules/english/content/types'

export const phone: Situation = {
  id: 'phone',
  group: 'daily',
  title: 'Gọi điện hẹn lịch',
  goal: 'Đặt được một lịch hẹn qua điện thoại.',
  setting: 'Bạn tên Lan, gọi đến phòng khám răng để đặt lịch, tốt nhất là chiều thứ Năm.',
  partnerName: 'Lễ tân',
  level: 2,
  icon: 'phone',
  hue: 18,
  turns: [
    {
      partner: { en: 'Good morning, City Dental. How can I help?', vi: 'Phòng nha City Dental xin nghe. Tôi giúp gì được ạ?' },
      cue: 'muốn đặt lịch hẹn',
      reply: { en: "I'd like to make an appointment, please.", vi: 'Mình muốn đặt lịch hẹn.' },
      wrong: [
        { en: "I'd like to cancel my appointment, please.", why: 'Cancel là hủy lịch.' },
        { en: "I'd like to make a complaint, please.", why: 'Complaint là lời phàn nàn, câu này để khiếu nại.' },
      ],
    },
    {
      partner: { en: 'Sure. When would you like to come in?', vi: 'Vâng. Bạn muốn đến lúc nào?' },
      cue: 'hỏi chiều thứ Năm được không',
      reply: { en: 'Is Thursday afternoon okay?', vi: 'Chiều thứ Năm được không ạ?' },
      wrong: [
        { en: 'Is Tuesday afternoon okay?', why: 'Tuesday là thứ Ba, thứ Năm là Thursday.' },
        { en: 'I came in on Thursday afternoon.', why: 'Came là đã đến rồi, không phải xin hẹn.' },
      ],
    },
    {
      partner: { en: "We're full on Thursday. How about Friday at ten?", vi: 'Thứ Năm kín lịch rồi. Mười giờ thứ Sáu được không?' },
      cue: 'được, giờ đó ổn',
      reply: { en: 'That works for me.', vi: 'Giờ đó mình được.' },
      wrong: [
        { en: 'I work on Friday.', why: 'Câu này là thứ Sáu mình đi làm, chưa nhận giờ hẹn.' },
        { en: "No, I can't make it then.", why: 'Câu này là từ chối giờ đó.' },
      ],
    },
    {
      partner: { en: 'Great. Can I have your name, please?', vi: 'Tốt quá. Cho mình xin tên bạn nhé?' },
      cue: 'nói tên Lan và đánh vần',
      reply: { en: "It's Lan. That's L, A, N.", vi: 'Mình là Lan, L, A, N.' },
      wrong: [
        { en: "Her name is Lan. She's my friend.", why: 'Câu này nói về một người khác, không phải tên bạn.' },
        { en: "It's Lan. It spell L, A, N.", why: 'Sai ngữ pháp: nói it is spelled, hoặc gọn là that is L, A, N.' },
      ],
    },
    {
      partner: { en: 'Thanks, Lan. And your phone number?', vi: 'Cảm ơn Lan. Số điện thoại của bạn là gì?' },
      cue: 'là số mình đang dùng để gọi',
      reply: { en: "It's the one I'm calling from.", vi: 'Là số mình đang gọi đây.' },
      wrong: [
        { en: "It's the one I'm calling.", why: 'Thiếu from: thành ra là số mình đang gọi đến, tức số phòng khám.' },
        { en: "I'll call you back later.", why: 'Câu này hẹn gọi lại sau, chưa cho số.' },
      ],
    },
    {
      partner: { en: 'Perfect. See you on Friday at ten.', vi: 'Vâng ạ. Hẹn bạn mười giờ thứ Sáu.' },
      cue: 'hỏi có cần mang theo gì không',
      reply: { en: 'Do I need to bring anything?', vi: 'Mình có cần mang theo gì không?' },
      wrong: [
        { en: 'Do I need to buy anything?', why: 'Buy là mua, bring mới là mang theo.' },
        { en: 'Did you bring anything?', why: 'Câu này hỏi người ta đã mang gì chưa.' },
      ],
    },
  ],
  closing: { en: "Just your ID. We'll send you a text to remind you.", vi: 'Chỉ cần giấy tờ tùy thân. Bên mình sẽ nhắn tin nhắc lịch.' },
  phrases: [
    {
      id: 'phone/appointment',
      en: "I'd like to make an appointment, please.",
      vi: 'Mình muốn đặt lịch hẹn.',
      cue: 'Gọi đến phòng khám',
      note: 'Make an appointment là đặt lịch hẹn.',
      alt: ['Can I book an appointment, please?'],
    },
    {
      id: 'phone/thursday',
      en: 'Is Thursday afternoon okay?',
      vi: 'Chiều thứ Năm được không ạ?',
      cue: 'Bạn đề nghị một buổi để hẹn',
      alt: ['Can I come on Thursday afternoon?'],
    },
    {
      id: 'phone/works-for-me',
      en: 'That works for me.',
      vi: 'Giờ đó mình được.',
      cue: 'Người ta đề nghị giờ khác và bạn thấy ổn',
      note: 'Works ở đây nghĩa là "hợp, tiện".',
      alt: ["That's fine with me."],
    },
    {
      id: 'phone/calling-from',
      en: "It's the one I'm calling from.",
      vi: 'Là số mình đang gọi đây.',
      cue: 'Người ta hỏi số điện thoại của bạn',
      alt: ["It's this number."],
    },
    {
      id: 'phone/bring-anything',
      en: 'Do I need to bring anything?',
      vi: 'Mình có cần mang theo gì không?',
      cue: 'Trước khi cúp máy, bạn hỏi cần chuẩn bị gì',
      alt: ['Should I bring anything?'],
    },
  ],
  tip: {
    title: 'Ngày dùng on, giờ dùng at',
    explain: 'Thứ trong tuần đi với on, giờ cụ thể đi với at.',
    wrong: 'See you in Friday.',
    right: 'See you on Friday.',
  },
}
