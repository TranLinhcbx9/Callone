import type { Situation } from '@/modules/english/content/types'

export const hotel: Situation = {
  id: 'hotel',
  group: 'travel',
  title: 'Nhận phòng khách sạn',
  goal: 'Nhận phòng, sửa thông tin sai và hỏi những thứ cần biết.',
  setting: 'Bạn vừa đến khách sạn buổi tối. Bạn đã đặt phòng ba đêm.',
  partnerName: 'Lễ tân',
  level: 2,
  icon: 'bed',
  hue: 215,
  turns: [
    {
      partner: { en: 'Good evening. How can I help you?', vi: 'Chào buổi tối. Tôi giúp gì được cho bạn?' },
      cue: 'nói đã đặt phòng, muốn nhận phòng',
      reply: { en: "Hi, I'd like to check in. I have a booking.", vi: 'Chào bạn, mình muốn nhận phòng. Mình đặt rồi.' },
      wrong: [
        { en: "Hi, I'd like to check out, please.", why: 'Check out là trả phòng.' },
        { en: "Hi, I'd like to book a room for next month.", why: 'Câu này đặt phòng cho tháng sau, không phải nhận phòng.' },
      ],
    },
    {
      partner: { en: 'Sure. Can I see your passport?', vi: 'Vâng. Cho tôi xem hộ chiếu của bạn nhé.' },
      cue: 'đưa hộ chiếu',
      reply: { en: 'Of course. Here you are.', vi: 'Được chứ. Đây ạ.' },
      wrong: [
        { en: 'Of course. Here I am.', why: 'Here I am là "mình đây", không dùng khi đưa đồ.' },
        { en: 'Sorry, I left it at home.', why: 'Câu này là để quên hộ chiếu ở nhà, không phải đưa hộ chiếu.' },
      ],
    },
    {
      partner: { en: 'So, a double room for two nights, right?', vi: 'Vậy là phòng giường đôi, hai đêm, đúng không?' },
      cue: 'sai rồi, mình đặt ba đêm',
      reply: { en: 'Actually, I booked three nights.', vi: 'Thật ra mình đặt ba đêm.' },
      wrong: [
        { en: 'Actually, I booked for three people.', why: 'Câu này nói số người, không phải số đêm.' },
        { en: 'Yes, two nights is right.', why: 'Câu này đồng ý là hai đêm.' },
      ],
    },
    {
      partner: { en: 'My mistake. Three nights. Breakfast is included.', vi: 'Tôi nhầm. Ba đêm. Giá đã gồm bữa sáng.' },
      cue: 'hỏi mấy giờ ăn sáng',
      reply: { en: 'What time is breakfast?', vi: 'Mấy giờ ăn sáng vậy bạn?' },
      wrong: [
        { en: 'How much is breakfast?', why: 'Câu này hỏi giá, mà bữa sáng đã gồm trong tiền phòng.' },
        { en: 'What did you have for breakfast?', why: 'Câu này hỏi lễ tân sáng nay ăn gì.' },
      ],
    },
    {
      partner: { en: 'From six thirty to ten.', vi: 'Từ sáu rưỡi đến mười giờ.' },
      cue: 'xin mật khẩu wifi',
      reply: { en: 'Can I get the Wi-Fi password?', vi: 'Cho mình xin mật khẩu wifi nhé.' },
      wrong: [
        { en: 'Can I change the Wi-Fi password?', why: 'Câu này xin đổi mật khẩu.' },
        { en: 'Do you forget the password?', why: 'Câu này hỏi lễ tân có hay quên mật khẩu không, không phải xin mật khẩu.' },
      ],
    },
    {
      partner: { en: "It's on your key card. You're in room five oh eight.", vi: 'Mật khẩu ghi trên thẻ phòng. Bạn ở phòng năm không tám.' },
      cue: 'hỏi thang máy ở đâu',
      reply: { en: "Where's the elevator?", vi: 'Thang máy ở đâu vậy bạn?' },
      wrong: [
        { en: "Where's the escalator?", why: 'Escalator là thang cuốn.' },
        { en: 'Is the elevator free?', why: 'Câu này hỏi đi thang máy có mất tiền không.' },
      ],
    },
  ],
  closing: { en: 'Just past the desk, on your right. Enjoy your stay!', vi: 'Qua quầy một chút, bên tay phải. Chúc bạn ở vui!' },
  phrases: [
    {
      id: 'hotel/check-in',
      en: "I'd like to check in, please.",
      vi: 'Mình muốn nhận phòng.',
      cue: 'Bạn vừa đến quầy lễ tân',
      note: "I'd like to... là cách nói lịch sự của I want to.",
      alt: ['Can I check in, please?'],
    },
    {
      id: 'hotel/three-nights',
      en: 'Actually, I booked three nights.',
      vi: 'Thật ra mình đặt ba đêm.',
      cue: 'Lễ tân đọc sai số đêm',
      note: 'Actually giúp sửa lời người khác một cách nhẹ nhàng.',
      alt: ['I think it should be three nights.'],
      orders: ['I actually booked three nights.', 'I booked three nights, actually.'],
    },
    {
      id: 'hotel/breakfast-time',
      en: 'What time is breakfast?',
      vi: 'Mấy giờ ăn sáng vậy bạn?',
      cue: 'Bạn muốn biết giờ ăn sáng ở khách sạn',
      alt: ["When's breakfast?"],
    },
    {
      id: 'hotel/wifi-password',
      en: 'Can I get the Wi-Fi password?',
      vi: 'Cho mình xin mật khẩu wifi nhé.',
      cue: 'Bạn cần vào mạng ở khách sạn',
      alt: ["What's the Wi-Fi password?"],
    },
    {
      id: 'hotel/elevator',
      en: "Where's the elevator?",
      vi: 'Thang máy ở đâu vậy bạn?',
      cue: 'Bạn kéo vali đi tìm đường lên phòng',
      note: 'Ở Anh thang máy gọi là lift.',
      alt: ["Where's the lift?"],
    },
  ],
  tip: {
    title: 'Hỏi giờ: is đứng ngay sau What time',
    explain: 'Câu hỏi thì is đứng trước thứ mình hỏi, không để ở cuối.',
    wrong: 'What time the breakfast is?',
    right: 'What time is breakfast?',
  },
}
