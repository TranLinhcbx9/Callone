import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

export const answers: readonly TurnAnswers[] = [
  {
    reply: 'Can I have an iced coffee, please?',
    accept: [
      "I'd like an iced coffee, please.",
      'Could I get an iced coffee?',
      'One iced coffee, please.',
      "I'll have an iced coffee, thanks.",
    ],
    ideas: [
      ['iced|ice coffee', 'coffee with ice', 'cold coffee'],
      [
        'can|could|may i have|get',
        'i would like',
        'i will have|take|get',
        'i want',
        'give me',
        'get me',
        'one',
        'for me',
        'please',
      ],
    ],
    wrong: [
      { pattern: 'hot', why: 'Hot là cà phê nóng, còn bạn cần gọi cà phê đá: iced coffee.' },
      { pattern: 'tea', why: 'Tea là trà. Bạn cần gọi cà phê.' },
      {
        pattern: 'can|could you have|get',
        why: 'Can you have... là hỏi nhân viên có dùng được không. Gọi món cho mình thì nói Can I have...',
      },
    ],
  },
  {
    reply: 'A small one, please.',
    accept: ['Small, please.', 'Just a small.', "I'll have a small.", 'Can I get a small one?'],
    ideas: [['small', 'smallest']],
    wrong: [
      { pattern: 'medium', why: 'Medium là cỡ vừa. Cỡ nhỏ là small.' },
      { pattern: 'large', why: 'Large là cỡ lớn. Cỡ nhỏ là small.' },
      { pattern: 'big', why: 'Big là to. Cỡ nhỏ là small.' },
    ],
  },
  {
    reply: 'To go, please.',
    accept: ['Takeaway, please.', "I'll take it to go.", "It's to go, thanks."],
    ideas: [['to go', 'take away', 'takeaway', 'take out', 'takeout', 'take with me', 'take home']],
    wrong: [
      { pattern: 'for here', why: 'For here là uống tại quán. Mang đi là to go.' },
      { pattern: 'drink it here', why: 'Drink it here là uống ở đây. Mang đi là to go.' },
      { pattern: 'stay here', why: 'Stay here là ngồi lại quán. Mang đi là to go.' },
      { pattern: 'eat in', why: 'Eat in là dùng tại chỗ. Mang đi là to go hoặc takeaway.' },
      { pattern: 'have it here', why: 'Have it here là dùng tại chỗ. Mang đi là to go.' },
    ],
    doubt: ['going to go', 'have to go', 'need to go', 'want to go'],
  },
  {
    reply: 'Just a little, please.',
    accept: [
      'A little bit, please.',
      'Not too much, please.',
      'Yes, but just a little.',
      'Only a little, thanks.',
    ],
    ideas: [['little', 'a bit', 'not much', 'not too much', 'not a lot', 'less sugar', 'half sugar', 'less sweet', 'not too sweet']],
    wrong: [
      { pattern: 'no sugar', why: 'No sugar là không lấy đường, còn bạn muốn một ít: just a little.' },
      { pattern: 'without sugar', why: 'Without sugar là không đường, còn bạn muốn một ít.' },
      { pattern: 'a lot', why: 'A lot là nhiều. Ít thôi thì nói just a little.' },
      { pattern: 'lots of sugar', why: 'Lots of sugar là nhiều đường. Ít thôi thì nói just a little.' },
      { pattern: 'extra sugar', why: 'Extra sugar là thêm đường. Ít thôi thì nói just a little.' },
    ],
    ignore: ['thanks a lot'],
  },
  {
    reply: "No, that's it, thanks.",
    accept: [
      "No, that's all, thank you.",
      'Nothing else, thanks.',
      "No, I'm good, thanks.",
      "That'll be all, thanks.",
    ],
    ideas: [
      [
        'that is it|all|everything',
        'that will be it|all',
        'that would be it|all',
        'that will do',
        'nothing else',
        'no thanks',
        'no thank you',
        'i am good|fine|okay',
        'i am all set',
        'just that',
        'just the coffee',
      ],
    ],
    wrong: [
      { pattern: 'me too', why: 'Me too là "mình cũng vậy", không trả lời được câu còn gọi gì nữa không.' },
      { pattern: 'one more', why: 'One more là gọi thêm một phần, còn bạn không gọi thêm.' },
      { pattern: 'another', why: 'Another là thêm một cái nữa, còn bạn không gọi thêm.' },
      { pattern: 'can|could i', why: 'Can I... là đang xin thêm gì đó. Không gọi nữa thì nói That\'s it.' },
    ],
  },
  {
    reply: 'Can I pay by card?',
    accept: ['Do you take cards?', 'Is card okay?', 'Can I use my card?', 'Do you accept cards?'],
    ideas: [
      ['card|cards', 'contactless'],
      ['pay', 'take', 'accept', 'use', 'okay|ok|fine', 'by card', 'with card', 'contactless', 'tap'],
    ],
    wrong: [
      { pattern: 'your card', why: 'Your card là thẻ của nhân viên. Bạn hỏi trả bằng thẻ: pay by card.' },
      { pattern: 'how much', why: 'How much là hỏi giá. Bạn cần hỏi có trả thẻ được không.' },
      { pattern: 'cash', why: 'Cash là tiền mặt. Bạn cần hỏi về thẻ: card.' },
    ],
    question: true,
  },
]
