import type { Scene } from '@/modules/english/features/dictation/content/types'

export const wrongCoffee: Scene = {
  id: 'wrong-coffee',
  rev: 1,
  level: 1,
  title: 'Nhầm ly cà phê',
  setting: 'Quán đang đông. Tessa và Oscar, hai người lạ, cùng để mắt tới một ly cà phê.',
  icon: 'coffee',
  hue: 18,
  cast: { f: 'Tessa', m: 'Oscar' },
  lines: [
    { who: 'f', en: "Excuse me, I think that's my coffee.", vi: 'Xin lỗi, hình như đó là cà phê của tôi.' },
    {
      who: 'm',
      en: "No, this one's mine. I just picked it up.",
      vi: 'Không, ly này của tôi. Tôi vừa lấy mà.',
      note: '"picked it up" đọc nối thành một cụm, nghe gần như "pích-ti-tắp".',
    },
    { who: 'f', en: 'But yours is right there on the counter.', vi: 'Nhưng ly của anh nằm ngay trên quầy kia kìa.' },
    { who: 'm', en: 'That one has whipped cream. I never get cream.', vi: 'Ly đó có kem tươi. Tôi có bao giờ gọi kem đâu.' },
    { who: 'f', en: 'Mine has no sugar. Try it and see.', vi: 'Ly của tôi không đường. Anh uống thử là biết.' },
    { who: 'm', en: "Yuck! It's way too sweet. This isn't mine.", vi: 'Eo! Ngọt khé cổ. Ly này không phải của tôi.' },
    { who: 'f', en: 'So whose coffee did you just drink?', vi: 'Thế anh vừa uống cà phê của ai vậy?' },
    { who: 'm', en: "There's a name on it. Who's Frank?", vi: 'Trên ly có ghi tên. Frank là ai?' },
    {
      who: 'f',
      en: "I think that's him, and he doesn't look happy.",
      vi: 'Chắc là ông kia, và trông ông ấy không vui đâu.',
    },
    {
      who: 'm',
      en: 'Well, nice meeting you. Here, hold this!',
      vi: 'Thôi, rất vui được gặp cô. Đây, cô cầm giùm nhé!',
    },
  ],
}
