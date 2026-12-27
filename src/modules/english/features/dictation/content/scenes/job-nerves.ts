import type { Scene } from '@/modules/english/features/dictation/content/types'

export const jobNerves: Scene = {
  id: 'job-nerves',
  rev: 1,
  level: 2,
  title: 'Năm phút trước phỏng vấn',
  setting: 'Julia ngồi chờ ở hành lang trước giờ phỏng vấn xin việc, và bắt chuyện với người ngồi cạnh.',
  icon: 'briefcase',
  hue: 215,
  cast: { f: 'Julia', m: 'Peter' },
  lines: [
    {
      who: 'f',
      en: 'Is this seat free? My interview starts in five minutes.',
      vi: 'Chỗ này còn trống không anh? Năm phút nữa em phỏng vấn rồi.',
    },
    { who: 'm', en: 'Go ahead. You look a little nervous.', vi: 'Em cứ ngồi. Trông em hơi hồi hộp.' },
    {
      who: 'f',
      en: 'A little? This is my third shirt today.',
      vi: 'Hơi thôi á? Đây là cái áo thứ ba của em hôm nay đấy.',
    },
    { who: 'm', en: "Well, that one looks fine. What's the job?", vi: 'Áo này trông ổn mà. Em xin việc gì?' },
    { who: 'f', en: "It's in sales. I don't even like phone calls.", vi: 'Bên bán hàng. Mà em còn chẳng thích gọi điện thoại.' },
    { who: 'm', en: 'Then why did you apply here?', vi: 'Thế sao em lại nộp đơn vào đây?' },
    {
      who: 'f',
      en: "Honestly? It's close to home, and lunch is free.",
      vi: 'Nói thật nhé? Gần nhà, lại được ăn trưa miễn phí.',
      note: '"close" nghĩa là "gần" thì kết thúc bằng âm "s", khác "close" là "đóng" đọc âm "z".',
    },
    { who: 'm', en: 'Only on Fridays. Are you worried about the boss?', vi: 'Chỉ thứ Sáu thôi. Em có ngại ông sếp không?' },
    { who: 'f', en: 'Very. People say he asks really strange questions.', vi: 'Ngại lắm. Nghe nói ông ấy hay hỏi mấy câu kỳ lạ lắm.' },
    {
      who: 'm',
      en: "I'm Peter, the boss. First question. What's for lunch?",
      vi: 'Anh là Peter, sếp đây. Câu hỏi đầu tiên: trưa nay ăn gì?',
    },
  ],
}
