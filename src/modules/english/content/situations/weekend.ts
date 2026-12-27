import type { Situation } from '@/modules/english/content/types'

export const weekend: Situation = {
  id: 'weekend',
  group: 'meet',
  title: 'Chuyện cuối tuần',
  goal: 'Kể được cuối tuần của mình và hỏi thăm lại.',
  setting: 'Sáng thứ Hai, bạn gặp Ben ở góc pha cà phê của công ty.',
  partnerName: 'Ben',
  level: 2,
  icon: 'cloud',
  hue: 305,
  turns: [
    {
      partner: { en: 'Morning! How was your weekend?', vi: 'Chào buổi sáng! Cuối tuần của bạn thế nào?' },
      cue: 'khá vui, rồi hỏi lại Ben',
      reply: { en: 'Pretty good, thanks. How about yours?', vi: 'Cũng vui, cảm ơn. Còn bạn thì sao?' },
      wrong: [
        { en: 'Pretty good, thanks. How about your?', why: 'Your phải có danh từ theo sau. Đứng một mình thì dùng yours.' },
        { en: "It's going to be fun. And yours?", why: 'Going to be nói chuyện sắp tới, mà cuối tuần đã qua rồi.' },
      ],
    },
    {
      partner: { en: 'Not bad. Did you do anything fun?', vi: 'Cũng được. Bạn có làm gì vui không?' },
      cue: 'đã đi leo núi với mấy người bạn',
      reply: { en: 'Yeah, I went hiking with some friends.', vi: 'Có, mình đi leo núi với mấy người bạn.' },
      wrong: [
        { en: 'Yeah, I go hiking with friends every week.', why: 'Câu này kể thói quen hằng tuần, không kể chuyện vừa rồi.' },
        { en: 'Yeah, I was go hiking with some friends.', why: 'Was không đứng trước go. Quá khứ của go là went.' },
      ],
    },
    {
      partner: { en: 'Oh, nice! Where did you go?', vi: 'Hay thế! Bạn đi đâu?' },
      cue: 'một ngọn núi ngay ngoại thành Hà Nội',
      reply: { en: 'A mountain just outside Hanoi.', vi: 'Một ngọn núi ngay ngoại thành Hà Nội.' },
      wrong: [
        { en: 'I went there last Saturday.', why: 'Câu này nói đi khi nào, không nói đi đâu.' },
        { en: "I'm going to a mountain near Hanoi.", why: "I'm going là đang hoặc sắp đi, mà chuyến đi đã xong rồi." },
      ],
    },
    {
      partner: { en: 'How was it?', vi: 'Đi thế nào?' },
      cue: 'mệt nhưng rất đáng',
      reply: { en: 'Tiring, but totally worth it.', vi: 'Mệt, nhưng đáng lắm.' },
      wrong: [
        { en: 'It was tiring. Never again!', why: 'Never again là "không bao giờ đi nữa", ngược với đáng.' },
        { en: 'I was boring, but worth it.', why: 'I was boring là "mình là người nhạt nhẽo", không phải mệt.' },
      ],
    },
    {
      partner: { en: 'Good for you. I just stayed in and watched movies.', vi: 'Thích thế. Còn mình chỉ ở nhà xem phim.' },
      cue: 'ở nhà vậy nghe cũng thư giãn đấy',
      reply: { en: 'That sounds relaxing.', vi: 'Nghe thư giãn đấy.' },
      wrong: [
        { en: 'That sounds relax me.', why: 'Sau sounds là tính từ: relaxing, không phải relax me.' },
        { en: 'You sound really tired.', why: 'Đây là bảo giọng Ben nghe mệt, không nói việc ở nhà thư giãn.' },
      ],
    },
    {
      partner: { en: "It was. Anyway, I'd better get back to work.", vi: 'Đúng vậy. Thôi, mình quay lại làm việc đây.' },
      cue: 'chúc Ben một ngày tốt lành',
      reply: { en: 'Sure. Have a good one!', vi: 'Ừ. Chúc một ngày tốt lành nhé!' },
      wrong: [
        { en: 'Sure. I had a good one.', why: 'Đây là kể mình đã có một ngày vui, không phải lời chúc.' },
        { en: 'Sure. Have a good night!', why: 'Đang là buổi sáng, còn good night là chúc ngủ ngon.' },
      ],
    },
  ],
  closing: { en: 'You too. Catch you later!', vi: 'Bạn cũng thế nhé. Gặp sau!' },
  phrases: [
    {
      id: 'weekend/how-about-yours',
      en: 'Pretty good, thanks. How about yours?',
      vi: 'Cũng vui, cảm ơn. Còn bạn thì sao?',
      cue: 'Người ta hỏi cuối tuần của bạn',
      note: 'Trả lời xong hỏi lại thì câu chuyện mới tiếp tục.',
      alt: ['Not bad. How was yours?'],
      orders: ['Thanks, pretty good. How about yours?'],
    },
    {
      id: 'weekend/anything-fun',
      en: 'Did you do anything fun?',
      vi: 'Bạn có làm gì vui không?',
      cue: 'Bạn hỏi thăm đồng nghiệp về mấy ngày nghỉ',
      alt: ['Did you get up to anything fun?'],
    },
    {
      id: 'weekend/went-hiking',
      en: 'I went hiking with some friends.',
      vi: 'Mình đi leo núi với mấy người bạn.',
      cue: 'Bạn kể mình đã làm gì cuối tuần',
      note: 'Go hiking là đi bộ đường dài, leo đồi núi.',
      alt: ['I did some hiking with friends.'],
    },
    {
      id: 'weekend/worth-it',
      en: 'It was tiring, but totally worth it.',
      vi: 'Mệt, nhưng đáng lắm.',
      cue: 'Bạn kể cảm nghĩ sau một chuyến đi vất vả',
      note: 'Worth it: bõ công, đáng làm.',
      alt: ['It was hard work, but worth it.'],
    },
    {
      id: 'weekend/sounds-relaxing',
      en: 'That sounds really relaxing.',
      vi: 'Nghe thư giãn thật đấy.',
      cue: 'Đồng nghiệp kể chỉ ở nhà nghỉ ngơi',
      alt: ['Sounds nice and relaxing.'],
      orders: ['That really sounds relaxing.'],
    },
  ],
  tip: {
    title: 'Bored khác boring',
    explain: 'Đuôi -ed tả cảm giác của mình, đuôi -ing tả thứ gây ra cảm giác đó.',
    wrong: 'I was so boring at home.',
    right: 'I was so bored at home.',
  },
}
