import type { Scene } from '@/modules/english/features/dictation/content/types'

export const surpriseParty: Scene = {
  id: 'surprise-party',
  rev: 1,
  level: 3,
  title: 'Giữ bí mật',
  setting: 'Laura được về sớm. Vừa mở cửa, cô đã thấy Simon đứng chắn ngay lối vào.',
  icon: 'gift',
  hue: 305,
  cast: { f: 'Laura', m: 'Simon' },
  lines: [
    { who: 'm', en: "Laura! You're home early. You're never home early.", vi: 'Laura! Em về sớm thế. Có bao giờ em về sớm đâu.' },
    { who: 'f', en: 'My boss let us all go. Can I come in?', vi: 'Sếp em cho cả phòng về. Em vào được chưa?' },
    { who: 'm', en: "Not yet! I mean, the floor's still wet.", vi: 'Chưa được! Ý anh là sàn nhà còn đang ướt.', note: "floor's là floor is, chỉ thêm một âm z rất ngắn." },
    { who: 'f', en: "We've got carpet everywhere. Why would the floor be wet?", vi: 'Nhà mình trải thảm kín hết. Sàn ướt kiểu gì?' },
    { who: 'm', en: "Did I say floor? I meant the cat. The cat's wet.", vi: 'Anh nói sàn à? Ý anh là con mèo. Con mèo đang ướt.' },
    { who: 'f', en: "We don't have a cat.", vi: 'Nhà mình làm gì có mèo.' },
    { who: 'm', en: 'Right. Could you run to the store and get some candles?', vi: 'Ừ nhỉ. Em chạy ra cửa hàng mua ít nến được không?', note: 'Could you nối lại thành "cút-giu".' },
    { who: 'f', en: 'Candles? How many candles do we need?', vi: 'Nến á? Mình cần bao nhiêu cây?' },
    { who: 'm', en: 'About thirty. You know, in case the power goes out.', vi: 'Tầm ba mươi cây. Em biết đấy, phòng khi mất điện.', note: 'in case the power goes out: phòng khi mất điện.' },
    { who: 'f', en: 'Why is there a pink balloon stuck to your sweater?', vi: 'Sao lại có quả bóng bay màu hồng dính trên áo len của anh?' },
    { who: 'm', en: "It's for work. We're having a very serious balloon meeting.", vi: 'Đồ của công ty đấy. Bọn anh sắp họp về bóng bay, nghiêm túc lắm.' },
    { who: 'f', en: 'And why did our sofa just sneeze?', vi: 'Thế sao cái ghế sofa nhà mình vừa hắt xì?' },
    { who: 'm', en: "Fine, it's a surprise party. How did you figure it out?", vi: 'Thôi được, là tiệc bất ngờ. Sao em đoán ra được?', note: 'figure it out nối liền thành một cụm: "phí-ghơ-ri-đao".' },
    {
      who: 'f',
      en: 'You added me to the group chat. Now watch me look surprised!',
      vi: 'Anh thêm cả em vào nhóm chat mà. Giờ xem em giả vờ ngạc nhiên nhé!',
    },
  ],
}
