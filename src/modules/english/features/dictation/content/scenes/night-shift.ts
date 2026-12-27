import type { Scene } from '@/modules/english/features/dictation/content/types'

export const nightShift: Scene = {
  id: 'night-shift',
  rev: 1,
  level: 3,
  title: 'Tiếng động ở văn phòng',
  setting: 'Nửa đêm, tòa văn phòng đã tắt đèn. Hai bảo vệ Marta và Henry đang ngồi trực ở sảnh.',
  icon: 'moon',
  hue: 168,
  cast: { f: 'Marta', m: 'Henry' },
  lines: [
    { who: 'm', en: 'Did you hear that? It came from upstairs.', vi: 'Chị nghe thấy không? Tiếng từ trên lầu đấy.', note: 'Did you thường nối thành "đí-giu".' },
    { who: 'f', en: "It's probably just the heating. Old buildings make noises.", vi: 'Chắc chỉ là hệ thống sưởi thôi. Nhà cũ hay kêu mà.' },
    {
      who: 'm',
      en: "The heating doesn't cough, Marta. Something up there just coughed.",
      vi: 'Hệ thống sưởi đâu có ho, chị Marta. Trên đó vừa có cái gì ho.',
      note: 'cough kết thúc bằng âm f, dù viết là gh.',
    },
    {
      who: 'f',
      en: "All right, grab your flashlight. Let's take the stairs.",
      vi: 'Được rồi, cầm đèn pin lên. Mình đi cầu thang bộ.',
    },
    { who: 'm', en: "You go first. I've got a bad knee.", vi: 'Chị đi trước đi. Đầu gối em đang đau.', note: 'knee có k câm, đọc là "ni".' },
    { who: 'f', en: 'You were dancing in the lobby an hour ago.', vi: 'Một tiếng trước cậu còn nhảy ngoài sảnh cơ mà.' },
    { who: 'm', en: "That's how I hurt it. Listen, there it goes again!", vi: 'Thì nhảy nên mới đau. Nghe kìa, lại nữa rồi!' },
    { who: 'f', en: "It's coming from the boss's office. The door's open.", vi: 'Tiếng phát ra từ phòng sếp. Cửa đang mở.', note: "boss's đọc thành hai âm tiết: \"bo-xịz\"." },
    { who: 'm', en: 'Should we call the police? Or maybe my mom?', vi: 'Mình gọi công an nhé? Hay gọi mẹ em?' },
    { who: 'f', en: 'Quiet. I can see two feet under the desk.', vi: 'Im nào. Tôi thấy hai bàn chân dưới gầm bàn.' },
    { who: 'm', en: "Are they moving? Please tell me they're not moving.", vi: 'Nó có động đậy không? Làm ơn bảo em là không đi.' },
    { who: 'f', en: "They're wearing fuzzy slippers. Wait, it's the boss, fast asleep.", vi: 'Chân đi dép bông xù. Khoan, là sếp, đang ngủ say sưa.', note: 'fast asleep: ngủ say, fast ở đây không phải là nhanh.' },
    { who: 'm', en: "Why is he sleeping here? He's got a huge house.", vi: 'Sao sếp lại ngủ ở đây? Nhà sếp to đùng mà.' },
    {
      who: 'f',
      en: "There's a note. It says, if my wife calls, I'm in London.",
      vi: 'Có tờ giấy nhắn: nếu vợ tôi gọi thì bảo tôi đang ở London.',
    },
  ],
}
