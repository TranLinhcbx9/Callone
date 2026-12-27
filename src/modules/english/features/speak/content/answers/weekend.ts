import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

export const answers: readonly TurnAnswers[] = [
  {
    reply: 'Pretty good, thanks. How about yours?',
    accept: [
      'Not bad. How was yours?',
      'Thanks, pretty good. How about yours?',
      'It was great, thanks. What about you?',
      'Really nice, thank you. And yours?',
      'Good, thanks. How was your weekend?',
    ],
    ideas: [
      [
        'good',
        'great',
        'nice',
        'fun',
        'lovely',
        'fine',
        'amazing',
        'wonderful',
        'fantastic',
        'awesome',
        'relaxing',
        'okay|ok|alright',
        'not bad',
      ],
      [
        'how|what about you|yours|yourself',
        'how|what about your weekend',
        'how was yours',
        'how was your weekend',
        'and you|yours|yourself',
        'yourself',
        'did you have a good|nice|great',
        'what did you do',
        'did you do anything',
      ],
    ],
    wrong: [
      { pattern: 'going to be', why: 'Going to be là chuyện sắp tới, còn cuối tuần đã qua rồi: it was...' },
      { pattern: 'terrible|awful|horrible', why: 'Terrible, awful là rất tệ, còn cuối tuần của bạn khá vui.' },
    ],
    question: true,
  },
  {
    reply: 'Yeah, I went hiking with some friends.',
    accept: [
      'I did some hiking with friends.',
      'I went hiking with a few friends.',
      'Some friends and I went for a hike.',
      'I went climbing with some of my friends.',
      'My friends and I went hiking.',
    ],
    ideas: [
      [
        'went hiking|climbing|trekking',
        'did hiking|climbing|trekking',
        'was|were hiking|climbing|trekking',
        'for a hike',
        'on a hike',
        'hiked',
        'climbed',
        'walk in the mountains',
        'went walking',
      ],
      ['friend|friends', 'mates', 'buddies'],
    ],
    wrong: [
      { pattern: 'every week|weekend|sunday', why: 'Every week là thói quen. Kể chuyện vừa rồi thì dùng quá khứ: went.' },
      { pattern: 'going to go', why: 'Going to go là sắp đi, còn chuyến này đã đi rồi: went hiking.' },
      { pattern: 'will go', why: 'Will go là sẽ đi, còn chuyến này đã đi rồi: went hiking.' },
    ],
  },
  {
    reply: 'A mountain just outside Hanoi.',
    accept: [
      'We went to a mountain near Hanoi.',
      'A mountain not far from Hanoi.',
      'To a hill just outside Hanoi.',
      'Just outside Hanoi, up in the mountains.',
    ],
    ideas: [
      ['mountain|mountains|mount', 'hill|hills', 'ba vi', 'tam dao'],
      ['hanoi', 'ha noi', 'ba vi', 'outside the city|town', 'near the city|town'],
    ],
    wrong: [
      { pattern: 'i am going', why: "I'm going là đang hoặc sắp đi, mà chuyến đi đã xong rồi: we went." },
      { pattern: 'beach|sea', why: 'Beach, sea là bãi biển. Bạn đi núi: a mountain.' },
    ],
    ignore: ['not far', 'not too far'],
  },
  {
    reply: 'Tiring, but totally worth it.',
    accept: [
      'It was tiring, but totally worth it.',
      'It was hard work, but worth it.',
      'Exhausting, but really worth it.',
      "I'm so tired, but it was worth it.",
      'It was tough, but I loved it.',
    ],
    ideas: [
      [
        'tiring',
        'tired',
        'exhausting',
        'exhausted',
        'knackered',
        'hard',
        'tough',
        'difficult',
        'challenging',
        'not easy',
        'wore me out',
      ],
      ['worth', 'loved it', 'amazing', 'great', 'fantastic', 'wonderful', 'beautiful', 'fun'],
    ],
    wrong: [
      { pattern: 'never again', why: 'Never again là "không bao giờ đi nữa", ngược với ý rất đáng.' },
      { pattern: 'boring', why: 'Boring là chán. Mệt là tiring, còn đáng là worth it.' },
    ],
  },
  {
    reply: 'That sounds relaxing.',
    accept: [
      'That sounds really relaxing.',
      'Sounds nice and relaxing.',
      'That really sounds relaxing.',
      'That sounds lovely and peaceful.',
      'Sounds like a nice, chill weekend.',
    ],
    ideas: [['relaxing', 'restful', 'chill|chilled', 'peaceful', 'cosy|cozy', 'nice and quiet', 'nice rest']],
    wrong: [
      { pattern: 'you sound', why: 'You sound... là nhận xét giọng của Ben. Nói về việc ở nhà thì dùng That sounds...' },
      { pattern: 'boring', why: 'Boring là chán. Thư giãn là relaxing.' },
    ],
  },
  {
    reply: 'Sure. Have a good one!',
    accept: [
      'Have a nice day!',
      'You have a good day too.',
      'Sure, have a great day.',
      'No worries. Enjoy your day!',
      'Okay, have a good week!',
    ],
    ideas: [
      [
        'have a good|nice|great|lovely one|day|week',
        'have a wonderful|productive|fun one|day|week',
        'enjoy your day|week',
        'enjoy the rest',
        'take care',
      ],
    ],
    wrong: [
      { pattern: 'good|nice|great night|evening', why: 'Đang là buổi sáng. Chúc cả ngày thì nói Have a good day.' },
      { pattern: 'i had', why: 'I had... là kể chuyện của mình. Chúc người kia thì nói Have a...' },
    ],
  },
]
