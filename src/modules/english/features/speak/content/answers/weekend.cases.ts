import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: ['It was fun. How about you?', 'Not too bad, what about yourself?', 'Lovely, thanks. Did you have a good one?'],
    unsure: [
      'Pretty good, thanks.',
      'How about yours?',
      "It's going to be fun. And yours?",
      "It wasn't good. How about yours?",
      'Pretty good, thanks. How about your?',
    ],
    no: ['It was terrible. How about yours?'],
  },
  {
    match: ['We hiked with a couple of friends.', 'I was hiking with my mates.', 'Yes, I went on a hike with friends.', 'We did some climbing, me and my buddies.'],
    unsure: ['I go hiking with friends every week.', 'I went hiking.', 'I met some friends.', 'I stayed home.'],
    no: ["I'm going to go hiking with friends."],
    allowedWrong: [{ en: 'Yeah, I was go hiking with some friends.', reason: 'Thừa was, ý vẫn là đã đi leo núi với bạn.' }],
  },
  {
    match: ['A hill near Ha Noi.', 'We climbed a mountain outside the city.', "There's a mountain just outside Hanoi."],
    unsure: ['I went there last Saturday.', 'A mountain.', 'In Hanoi.', 'A mountain in Sapa, very far from Hanoi.', "I'm going to a mountain near Hanoi."],
    no: ['A beach near Hanoi.'],
  },
  {
    match: [
      'Really tiring but so much fun.',
      'It was a hard climb, but the view was amazing.',
      'I was exhausted, but it was totally worth it.',
      "Hard work, but I'd do it again.",
    ],
    unsure: ['It was tiring.', 'It was great.', 'Fine.'],
    no: ['It was tiring. Never again!', "It was tiring. I'd never do it again.", 'It was boring.', 'Tiring and not worth it.'],
  },
  {
    match: ['How relaxing!', 'Sounds restful.', "That's a relaxing way to spend it."],
    unsure: ['That sounds nice.', 'Me too.', 'That sounds relax me.', 'You should relax.'],
    no: ['You sound really tired.', 'That sounds boring.', "That doesn't sound relaxing."],
  },
  {
    match: [
      'Alright, have a lovely day, Ben.',
      'Hope you have a good one.',
      'Enjoy the rest of your day.',
      'Take care, have a productive day.',
    ],
    unsure: ['Bye.', 'Me too.', 'Sure.'],
    no: ['Have a good night!', 'I had a good one.', "Don't have a good day."],
  },
]
