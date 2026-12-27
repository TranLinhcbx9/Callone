import type { Situation } from '@/modules/english/content/types'

export const ride: Situation = {
  id: 'ride',
  group: 'travel',
  title: 'Đi xe công nghệ',
  goal: 'Xác nhận chuyến xe, nhờ tài xế và xuống đúng chỗ.',
  setting: 'Bạn tên Minh, vừa đặt xe ra sân bay. Xe đã đến đón.',
  partnerName: 'Tài xế',
  level: 1,
  icon: 'car',
  hue: 168,
  turns: [
    {
      partner: { en: 'Hi there! Are you Minh?', vi: 'Chào bạn! Bạn là Minh phải không?' },
      cue: 'đúng, là mình',
      reply: { en: "Yes, that's me.", vi: 'Vâng, là mình đây.' },
      wrong: [
        { en: "Yes, it's mine.", why: 'Mine là "của mình", không dùng để nhận mình là ai.' },
        { en: 'Yes, I do.', why: 'Người ta hỏi bằng Are you nên không đáp I do.' },
      ],
    },
    {
      partner: { en: 'Great. Going to the airport, right?', vi: 'Được rồi. Bạn ra sân bay đúng không?' },
      cue: 'đúng, cho ra ga quốc tế',
      reply: { en: 'Yes, the international terminal, please.', vi: 'Vâng, cho mình ra ga quốc tế.' },
      wrong: [
        { en: "Yes, I'm coming from the airport.", why: 'Câu này là mình đang từ sân bay về.' },
        { en: 'Yes, an international ticket, please.', why: 'Câu này là mua vé quốc tế, không nói chỗ cần đến.' },
      ],
    },
    {
      partner: { en: 'Do you want me to take the highway?', vi: 'Bạn có muốn mình đi cao tốc không?' },
      cue: 'đường nào nhanh hơn thì đi',
      reply: { en: 'Whichever is faster.', vi: 'Đường nào nhanh hơn thì đi.' },
      wrong: [
        { en: 'Whoever is faster.', why: 'Whoever chỉ người, không dùng để chọn đường.' },
        { en: 'Whichever is cheaper.', why: 'Cheaper là rẻ hơn, nhanh hơn là faster.' },
      ],
    },
    {
      partner: { en: "There's a lot of traffic today.", vi: 'Hôm nay đường đông lắm.' },
      cue: 'hỏi còn bao lâu nữa thì tới',
      reply: { en: 'How much longer will it take?', vi: 'Còn bao lâu nữa thì tới?' },
      wrong: [
        { en: 'How long have you been driving?', why: 'Câu này hỏi tài xế lái xe bao lâu rồi.' },
        { en: 'How much more will it cost?', why: 'Câu này hỏi phải trả thêm bao nhiêu tiền.' },
      ],
    },
    {
      partner: { en: 'About twenty minutes.', vi: 'Khoảng hai mươi phút.' },
      cue: 'trong xe nóng, nhờ bật điều hòa',
      reply: { en: 'Could you turn on the AC, please?', vi: 'Bạn bật điều hòa giúp mình nhé.' },
      wrong: [
        { en: 'Could you turn off the AC, please?', why: 'Turn off là tắt đi.' },
        { en: 'Can you open the AC, please?', why: 'Bật máy thì dùng turn on; open là mở cửa, mở nắp.' },
      ],
    },
    {
      partner: { en: 'Here we are. The departures hall is on your left.', vi: 'Đến nơi rồi. Ga đi ở bên tay trái bạn.' },
      cue: 'nhờ mở cốp để lấy hành lý',
      reply: { en: 'Could you open the trunk, please?', vi: 'Bạn mở cốp giúp mình nhé.' },
      wrong: [
        { en: 'Could you open the truck, please?', why: 'Truck là xe tải, cốp xe là trunk.' },
        { en: 'Could I leave my bag in the trunk?', why: 'Câu này xin để túi lại trong cốp.' },
      ],
    },
  ],
  closing: { en: 'Sure thing. Have a safe flight!', vi: 'Được ngay. Chúc bạn bay an toàn!' },
  phrases: [
    {
      id: 'ride/thats-me',
      en: "Yes, that's me.",
      vi: 'Vâng, là mình đây.',
      cue: 'Tài xế hỏi có đúng bạn đặt xe không',
      alt: ["Yep, that's me."],
    },
    {
      id: 'ride/terminal',
      en: 'The international terminal, please.',
      vi: 'Cho mình ra ga quốc tế.',
      cue: 'Nói với tài xế chỗ cần xuống ở sân bay',
      note: 'Ga nội địa là domestic terminal.',
      alt: ['International departures, please.'],
    },
    {
      id: 'ride/how-much-longer',
      en: 'How much longer will it take?',
      vi: 'Còn bao lâu nữa thì tới?',
      cue: 'Đang kẹt xe, bạn sốt ruột',
      alt: ['How long until we get there?'],
    },
    {
      id: 'ride/turn-on-ac',
      en: 'Could you turn on the AC, please?',
      vi: 'Bạn bật điều hòa giúp mình nhé.',
      cue: 'Trong xe nóng quá',
      note: 'Bật máy dùng turn on, không dùng open.',
      orders: ['Could you turn the AC on, please?', 'Could you please turn on the AC?', 'Could you please turn the AC on?'],
    },
    {
      id: 'ride/open-trunk',
      en: 'Could you open the trunk, please?',
      vi: 'Bạn mở cốp giúp mình nhé.',
      cue: 'Đến nơi, hành lý còn trong cốp',
      note: 'Ở Anh cốp xe gọi là boot.',
      alt: ['Could you pop the trunk, please?'],
      orders: ['Could you please open the trunk?', 'Please could you open the trunk?'],
    },
  ],
  tip: {
    title: 'Bật máy là turn on',
    explain: 'Đèn, quạt, điều hòa thì bật bằng turn on và tắt bằng turn off.',
    wrong: 'Can you open the light?',
    right: 'Can you turn on the light?',
  },
}
