import type { Situation } from '@/modules/english/content/types'

export const workHelp: Situation = {
  id: 'work-help',
  group: 'daily',
  title: 'Nhờ đồng nghiệp giúp',
  goal: 'Mở lời nhờ giúp, nói rõ lỗi và cảm ơn.',
  setting: 'Ở văn phòng, bạn loay hoay với một tệp không mở được. Đồng nghiệp Ben đi ngang qua.',
  partnerName: 'Ben',
  level: 2,
  icon: 'briefcase',
  hue: 262,
  turns: [
    {
      partner: { en: "Hey, you look stuck. What's up?", vi: 'Này, trông bạn đang bí. Sao thế?' },
      cue: 'hỏi Ben rảnh một phút giúp mình không',
      reply: { en: 'Do you have a minute to help me?', vi: 'Bạn rảnh một phút giúp mình được không?' },
      wrong: [
        { en: 'Do you need a minute to rest?', why: 'Câu này hỏi Ben có cần nghỉ một lát không.' },
        { en: 'Is there anything I can do for you?', why: 'Câu này là mình đề nghị giúp Ben, ngược ý.' },
      ],
    },
    {
      partner: { en: 'Sure. What do you need?', vi: 'Được. Bạn cần gì?' },
      cue: 'nói mình không mở được tệp này',
      reply: { en: "I can't open this file.", vi: 'Mình không mở được tệp này.' },
      wrong: [
        { en: 'I can open this file.', why: 'Can là mở được, ngược với ý bạn.' },
        { en: "I can't find this file.", why: 'Find là tìm: câu này là không tìm thấy tệp.' },
      ],
    },
    {
      partner: { en: 'Did you try restarting your computer?', vi: 'Bạn thử khởi động lại máy chưa?' },
      cue: 'thử rồi, vẫn không được',
      reply: { en: "Yes, but it still doesn't work.", vi: 'Rồi, nhưng vẫn không được.' },
      wrong: [
        { en: 'Yes, and it works fine now.', why: 'Câu này là giờ đã chạy tốt.' },
        { en: "No, I haven't had a chance to try it yet.", why: 'Câu này là chưa thử.' },
      ],
    },
    {
      partner: { en: 'I think you need a newer version.', vi: 'Mình nghĩ bạn cần bản mới hơn.' },
      cue: 'nhờ Ben chỉ cách cập nhật',
      reply: { en: 'Can you show me how to update it?', vi: 'Bạn chỉ mình cách cập nhật được không?' },
      wrong: [
        { en: 'Can you tell me when you updated it?', why: 'Câu này hỏi Ben cập nhật từ lúc nào.' },
        { en: 'Can you show me how to upload it?', why: 'Upload là tải lên, không phải cập nhật.' },
      ],
    },
    {
      partner: { en: 'Sure. Click here, and then click Install.', vi: 'Được. Bấm vào đây, rồi bấm Install.' },
      cue: 'hỏi cài mất bao lâu',
      reply: { en: 'How long will it take?', vi: 'Cài mất bao lâu?' },
      wrong: [
        { en: 'How much will it cost?', why: 'Câu này hỏi giá tiền.' },
        { en: 'How often does it happen?', why: 'Câu này hỏi bao lâu thì bị một lần.' },
      ],
    },
    {
      partner: { en: 'Just a couple of minutes.', vi: 'Vài phút thôi.' },
      cue: 'cảm ơn, Ben cứu mình rồi',
      reply: { en: "Thanks, you're a lifesaver.", vi: 'Cảm ơn, bạn cứu mình rồi.' },
      wrong: [
        { en: "Thanks, you're a lifeguard.", why: 'Lifeguard là nhân viên cứu hộ ở bể bơi, bãi biển.' },
        { en: "Sorry, you're too late.", why: 'Câu này bảo Ben đến muộn quá, không phải cảm ơn.' },
      ],
    },
  ],
  closing: { en: 'No problem. Just shout if you get stuck again.', vi: 'Không có gì. Bí nữa thì cứ gọi mình.' },
  phrases: [
    {
      id: 'work-help/got-a-minute',
      en: 'Do you have a minute to help me?',
      vi: 'Bạn rảnh một phút giúp mình được không?',
      cue: 'Bạn muốn nhờ đồng nghiệp',
      note: 'Hỏi người ta rảnh không trước khi nhờ.',
      alt: ['Got a minute?'],
    },
    {
      id: 'work-help/cant-open',
      en: "I can't open this file.",
      vi: 'Mình không mở được tệp này.',
      cue: 'Bấm mãi mà tệp không mở',
      alt: ["This file won't open."],
    },
    {
      id: 'work-help/still-not-working',
      en: "It still doesn't work.",
      vi: 'Vẫn không được.',
      cue: 'Làm theo cách được bảo mà lỗi vẫn còn',
      note: 'Still đứng trước phủ định, nghĩa là "vẫn".',
      alt: ["It's still not working."],
    },
    {
      id: 'work-help/show-me',
      en: 'Can you show me how to update it?',
      vi: 'Bạn chỉ mình cách cập nhật được không?',
      cue: 'Bạn chưa biết cách cập nhật phần mềm',
      note: 'Show me how to... dùng khi muốn được chỉ tận tay.',
      alt: ['Could you show me how to update it?'],
    },
    {
      id: 'work-help/lifesaver',
      en: "Thanks, you're a lifesaver.",
      vi: 'Cảm ơn, bạn cứu mình rồi.',
      cue: 'Đồng nghiệp vừa gỡ giúp một việc gấp',
      alt: ['Thanks, I owe you one.'],
      orders: ["You're a lifesaver, thanks."],
    },
  ],
  tip: {
    title: 'Sau how còn có to',
    explain: 'Nói cách làm một việc thì dùng how to rồi đến động từ.',
    wrong: 'Can you show me how update it?',
    right: 'Can you show me how to update it?',
  },
}
