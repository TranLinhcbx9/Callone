import type { Scene } from '@/modules/english/features/dictation/content/types'

export const lastTrain: Scene = {
  id: 'last-train',
  rev: 1,
  level: 2,
  title: 'Chuyến tàu cuối',
  setting: 'Gần một giờ sáng ở một sân ga vắng. Nina và Victor, hai người lạ, đứng nhìn đèn tàu khuất dần.',
  icon: 'train',
  hue: 262,
  cast: { f: 'Nina', m: 'Victor' },
  lines: [
    {
      who: 'f',
      en: 'Oh no. There goes the last train. What a shame.',
      vi: 'Ôi không. Chuyến cuối đi mất rồi. Tiếc ghê.',
    },
    {
      who: 'm',
      en: "I'm afraid so. The next one isn't until tomorrow night.",
      vi: 'Tiếc là đúng thế. Phải tối mai mới có chuyến tiếp theo.',
      note: "isn't until: mãi đến lúc đó mới có.",
    },
    { who: 'f', en: "Yes. I'm really, really upset.", vi: 'Ừ. Tôi buồn lắm, buồn kinh khủng.' },
    { who: 'm', en: "Me too. I've got a very important meeting tomorrow.", vi: 'Tôi cũng thế. Mai tôi có một cuộc họp rất quan trọng.' },
    { who: 'f', en: "On a Saturday? That's a strange day for a meeting.", vi: 'Họp thứ Bảy á? Chọn ngày lạ thật đấy.' },
    { who: 'm', en: "Okay, it's not a meeting. It's a wedding.", vi: 'Thôi được, không phải họp. Là đám cưới.' },
    { who: 'f', en: "Then why didn't you run? You were right by the doors.", vi: 'Thế sao anh không chạy? Anh đứng ngay cạnh cửa tàu mà.', note: "didn't you thường nối thành một âm gần như \"đíđần-chu\"." },
    {
      who: 'm',
      en: "Because everyone's bringing a date, and I'm bringing a toaster.",
      vi: 'Vì ai cũng dắt người yêu theo, còn tôi chỉ có mỗi cái máy nướng bánh mì làm quà.',
      note: 'a date ở đây là người đi cùng, không phải ngày tháng.',
    },
    {
      who: 'f',
      en: 'I missed it on purpose too. I hid behind the vending machine.',
      vi: 'Tôi cũng cố tình lỡ tàu. Nãy giờ tôi nấp sau cái máy bán nước.',
    },
    { who: 'm', en: 'You too? So whose wedding are you hiding from?', vi: 'Cô cũng thế à? Vậy cô đang trốn đám cưới của ai?' },
    { who: 'f', en: "My cousin's. It's at the old hotel by the lake.", vi: 'Của chị họ tôi. Tổ chức ở cái khách sạn cũ bên hồ.' },
    {
      who: 'm',
      en: "The hotel by the lake? Your cousin's marrying my best friend!",
      vi: 'Khách sạn bên hồ á? Chị họ cô sắp lấy bạn thân nhất của tôi đấy!',
      note: "cousin's là cousin is, nghe như cousins; ở đây nghĩa là chị họ cô đang cưới.",
    },
  ],
}
