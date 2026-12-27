import type { Scene } from '@/modules/english/features/dictation/content/types'

export const neighborDrums: Scene = {
  id: 'neighbor-drums',
  rev: 1,
  level: 2,
  title: 'Hàng xóm tập trống',
  setting: 'Gần nửa đêm, Carla sang gõ cửa căn hộ bên cạnh. Tiếng trống đã vang suốt từ bữa tối.',
  icon: 'drum',
  hue: 350,
  cast: { f: 'Carla', m: 'Felix' },
  lines: [
    { who: 'f', en: 'Hi, I live next door. Do you know what time it is?', vi: 'Chào anh, tôi ở ngay bên cạnh. Anh biết mấy giờ rồi không?' },
    { who: 'm', en: 'Almost midnight. Why, is something wrong?', vi: 'Gần nửa đêm. Sao thế, có chuyện gì à?' },
    {
      who: 'f',
      en: "Yes, your drums! My walls haven't stopped shaking since dinner.",
      vi: 'Có, tiếng trống của anh đấy! Tường nhà tôi rung không ngừng từ bữa tối.',
      note: "haven't có hai âm tiết, âm t cuối gần như không bật ra.",
    },
    { who: 'm', en: "Oh no, I'm so sorry. I thought these walls were thick.", vi: 'Ôi, tôi xin lỗi chị. Tôi cứ tưởng mấy bức tường này dày lắm.' },
    { who: 'f', en: "They're not. My coffee cup just walked off the table.", vi: 'Không dày đâu. Cốc cà phê của tôi vừa tự đi khỏi mặt bàn đấy.', note: 'walked off the table: walked đọc là "wokt", nối liền sang off.' },
    { who: 'm', en: 'Wow. Was it the slow song or the fast one?', vi: 'Ồ. Lúc đó là bài chậm hay bài nhanh?' },
    { who: 'f', en: 'The fast one. You keep speeding up in the chorus.', vi: 'Bài nhanh. Đến điệp khúc là anh cứ đánh nhanh dần.' },
    { who: 'm', en: 'You can hear that? We really need you in our band.', vi: 'Chị nghe ra được á? Ban nhạc của tôi đang rất cần một người như chị.' },
    {
      who: 'f',
      en: 'Very funny. I came over to make you stop.',
      vi: 'Vui tính ghê. Tôi sang đây là để bắt anh ngừng đánh.',
    },
    { who: 'm', en: "We've got a spare tambourine, and we always order pizza.", vi: 'Bọn tôi còn thừa một cái trống lắc, mà lần nào tập cũng gọi pizza.', note: 'tambourine (trống lắc tay) nhấn ở âm cuối: tam-bơ-RIN.' },
    { who: 'f', en: "Pizza? Fine, one song. But this time, I'm counting us in.", vi: 'Pizza à? Thôi được, một bài. Nhưng lần này tôi là người đếm nhịp vào bài.', note: 'count us in: đếm "một, hai, ba" để cả ban vào cùng lúc.' },
    { who: 'm', en: "Deal! But who's going to complain about us now?", vi: 'Chốt! Nhưng thế thì giờ còn ai sang phàn nàn bọn mình nữa?' },
  ],
}
