import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

export const answers: readonly TurnAnswers[] = [
  {
    reply: 'Do you have a minute to help me?',
    accept: ['Got a minute?', 'Can you help me with something?', 'Could you give me a hand?', 'Are you busy right now?'],
    ideas: [
      [
        'minute|minutes|moment|second|sec', 'spare', 'help', 'a hand', 'you free', 'you busy', 'got time', 'have time',
        'not busy', 'not too busy',
      ],
    ],
    wrong: [
      { pattern: 'do you need', why: 'Câu này hỏi Ben có cần gì không, trong khi người cần giúp là bạn.' },
      { pattern: 'can|may i help', why: 'Can I help là bạn đề nghị giúp Ben, ngược ý. Nhờ giúp thì nói Can you help me?' },
      { pattern: 'i can do for you', why: 'Câu này là bạn đề nghị giúp Ben, ngược ý.' },
    ],
    doubt: ['wait'],
    question: true,
  },
  {
    reply: "I can't open this file.",
    accept: [
      "This file won't open.",
      "I'm having trouble opening this file.",
      "I can't seem to open this file.",
      "This file isn't opening.",
    ],
    ideas: [
      [
        'can not open', 'can not seem to open', 'not open|opening', 'not able to open', 'unable to open',
        'trouble|problem|problems opening', 'can not get this|the file to open', 'not let me open',
      ],
    ],
    wrong: [
      { pattern: 'can open', why: 'Can open là mở được. Không mở được thì nói can not hoặc can\'t open.' },
      { pattern: 'can not find this|the|my|it', why: 'Find là tìm. Bạn thấy tệp rồi, chỉ là không mở được: can\'t open.' },
      { pattern: 'can not save|print|send|delete', why: 'Trục trặc của bạn là không mở được, dùng động từ open.' },
    ],
  },
  {
    reply: "Yes, but it still doesn't work.",
    accept: [
      "I did, but it didn't help.",
      "Yeah, I tried that. It's still not working.",
      "Yes, I've already tried. No luck.",
      "I have, but I've still got the same problem.",
    ],
    ideas: [
      [
        'yes|yeah|yep|yup', 'i did', 'i have', 'tried', 'already', 'still', 'restarted', 'no luck', 'same',
        'did not work|help', 'not help|helped|fix|fixed',
      ],
      [
        'not work|working|worked', 'not help|helped', 'not fix|fixed', 'same problem|thing|error|issue', 'no luck',
        'still the same', 'is the same', 'still nothing', 'still can not', 'not open|opening', 'nothing changed|happened', 'no change|difference',
        'not do anything', 'not make any difference', 'no good', 'still broken|stuck',
      ],
    ],
    wrong: [
      { pattern: 'works fine|now', why: 'Câu này là máy chạy tốt rồi, trong khi lỗi vẫn còn.' },
      { pattern: 'it works|worked', why: 'Câu này là khởi động lại xong thì được, trong khi lỗi vẫn còn.' },
      { pattern: 'that fixed it', why: 'Fixed it là sửa xong rồi, trong khi lỗi vẫn còn.' },
      { pattern: 'not had a chance', why: 'Câu này là chưa kịp thử, mà bạn thử rồi.' },
      { pattern: 'not tried', why: 'Câu này là chưa thử, mà bạn thử rồi.' },
      { pattern: 'not yet', why: 'Not yet là chưa, mà bạn thử rồi.' },
    ],
  },
  {
    reply: 'Can you show me how to update it?',
    accept: [
      'Could you show me how to update it?',
      'How do I update it?',
      'Can you help me update it?',
      'Could you walk me through the update?',
    ],
    ideas: [
      ['update|upgrade|updating|upgrading|install', 'new|newer|latest version', 'new|newer|latest one'],
      [
        'show me', 'help me', 'teach me', 'tell me how', 'how do i', 'how to', 'how can i', 'how should i',
        'walk|walking me through', 'showing|helping|teaching me',
      ],
    ],
    wrong: [
      { pattern: 'i know how', why: 'I know how là bạn tự biết làm rồi. Nhờ chỉ thì nói Can you show me how...?' },
      { pattern: 'upload', why: 'Upload là tải lên. Cập nhật là update.' },
      { pattern: 'when you updated', why: 'Câu này hỏi Ben cập nhật lúc nào, chưa nhờ chỉ cách làm.' },
      { pattern: 'when did you update', why: 'Câu này hỏi Ben cập nhật lúc nào, chưa nhờ chỉ cách làm.' },
    ],
    question: true,
  },
  {
    reply: 'How long will it take?',
    accept: ['How long does it take?', 'Will it take long?', 'How long is that going to take?', 'How much time will it take?'],
    ideas: [['how long', 'how much time', 'how many minutes', 'take long', 'take a while', 'how soon', 'is it quick']],
    wrong: [
      { pattern: 'cost|price', why: 'Cost và price là giá tiền. Hỏi thời gian thì dùng How long.' },
      { pattern: 'how often', why: 'How often hỏi bao lâu một lần. Hỏi mất bao lâu thì dùng How long.' },
    ],
    doubt: ['how long is the|this|your file|document|password'],
    question: true,
  },
  {
    reply: "Thanks, you're a lifesaver.",
    accept: [
      'Thanks, I owe you one.',
      'Thank you so much, you saved me!',
      "Cheers, Ben. You're the best.",
      'I really appreciate your help.',
    ],
    ideas: [
      [
        'thanks', 'thank you', 'thank', 'cheers', 'appreciate', 'grateful', 'lifesaver', 'life saver', 'owe you',
        'you are the best', 'you are a star', 'saved me', 'saved my life|day', 'great|big|huge help',
        'so|very helpful', 'not have done it without you',
      ],
    ],
    wrong: [
      { pattern: 'lifeguard', why: 'Lifeguard là nhân viên cứu hộ ở bể bơi. "Cứu tinh" là lifesaver.' },
      { pattern: 'for nothing', why: 'Thanks for nothing là câu mỉa, ý là chẳng giúp được gì.' },
      { pattern: 'too late', why: 'Too late là muộn quá rồi, không phải lời cảm ơn.' },
    ],
    doubt: ['no thanks', 'no thank you'],
  },
]
