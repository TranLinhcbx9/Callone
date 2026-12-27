import type { Scene } from '@/modules/english/features/dictation/content/types'

export const lostKeys: Scene = {
  id: 'lost-keys',
  rev: 1,
  level: 1,
  title: 'Chìa khóa biến mất',
  setting: 'Emma và Jake sắp trễ giờ, vậy mà chùm chìa khóa của Emma không thấy đâu.',
  icon: 'key',
  hue: 62,
  cast: { f: 'Emma', m: 'Jake' },
  lines: [
    { who: 'f', en: "Jake, where are my keys? We're so late.", vi: 'Jake, chìa khóa của em đâu rồi? Trễ lắm rồi.' },
    {
      who: 'm',
      en: 'Did you check your coat pocket?',
      vi: 'Em xem túi áo khoác chưa?',
      note: '"Did you" nói nhanh nghe gần như "đí-giu".',
    },
    { who: 'f', en: 'Twice. I even looked under the sofa.', vi: 'Hai lần rồi. Em còn tìm cả dưới gầm ghế sofa.' },
    { who: 'm', en: 'Calm down. Have some water and think.', vi: 'Bình tĩnh nào. Uống miếng nước rồi nghĩ xem.' },
    { who: 'f', en: 'Jake, why are my keys in the fridge?', vi: 'Jake, sao chìa khóa của em lại nằm trong tủ lạnh?' },
    {
      who: 'm',
      en: 'Oh! Are they on top of my sandwich?',
      vi: 'À! Có phải nó nằm trên cái bánh mì kẹp của anh không?',
      note: '"on top of my" đọc liền một hơi, chữ "of" chỉ còn một tiếng rất nhẹ.',
    },
    { who: 'f', en: 'Yes, they are. Did you put them there?', vi: 'Đúng rồi. Anh để nó ở đấy à?' },
    {
      who: 'm',
      en: "I had to. Now you can't forget my lunch.",
      vi: 'Phải thế thôi. Giờ em hết quên cơm trưa của anh nhé.',
    },
  ],
}
