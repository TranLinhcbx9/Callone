import type { Scene } from '@/modules/english/features/dictation/content/types'

/** Cảnh mẫu: chuẩn chất lượng cho các cảnh khác. */
export const plant: Scene = {
  id: 'plant',
  rev: 1,
  level: 1,
  title: 'Cái cây của Nora',
  setting: 'Nora vừa về sau hai tuần đi xa. Trước khi đi, cô ấy đã nhờ Sam tưới cây giúp.',
  icon: 'plant',
  hue: 112,
  cast: { f: 'Nora', m: 'Sam' },
  lines: [
    { who: 'f', en: "Sam, I'm home! How is my plant?", vi: 'Sam, tớ về rồi! Cây của tớ sao rồi?' },
    {
      who: 'm',
      en: "It's great. I watered it every day.",
      vi: 'Nó khỏe lắm. Ngày nào tớ cũng tưới.',
      note: 'watered it đọc nối, đuôi ed nghe rất nhẹ.',
    },
    { who: 'f', en: 'Every day? For two weeks?', vi: 'Ngày nào cũng tưới? Suốt hai tuần?' },
    { who: 'm', en: 'Of course. I even sang to it.', vi: 'Tất nhiên. Tớ còn hát cho nó nghe nữa.' },
    { who: 'f', en: 'Sam, that plant is plastic.', vi: 'Sam, cây đó bằng nhựa mà.' },
    { who: 'm', en: 'Plastic? But it looks so happy.', vi: 'Nhựa á? Nhưng trông nó vui lắm.' },
    {
      who: 'f',
      en: "Didn't you touch the leaves?",
      vi: 'Cậu không sờ vào lá à?',
      note: "Didn't you đọc nối, nghe gần như đíđần-chu.",
    },
    { who: 'm', en: "I didn't want to. It looked shy.", vi: 'Tớ không dám. Trông nó nhát lắm.' },
    { who: 'f', en: 'So where is my real plant?', vi: 'Vậy cây thật của tớ đâu?' },
    { who: 'm', en: 'You have a real plant?', vi: 'Cậu có cây thật à?' },
    { who: 'f', en: 'It was in the kitchen, by the window.', vi: 'Nó ở trong bếp, cạnh cửa sổ.' },
    { who: 'm', en: "Oh. So that wasn't a salad?", vi: 'Ơ. Thế cái đó không phải rau trộn à?' },
  ],
}
