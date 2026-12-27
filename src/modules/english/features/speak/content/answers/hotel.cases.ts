import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: [
      "I have a reservation and I'd like to check in.",
      'Hello, I booked a room. Can I check in, please?',
      "Hi, I'm here to check in. I made a reservation online.",
    ],
    unsure: ["I'd like to check in, please.", 'I have a reservation.', 'Hello, I need a room.'],
    no: ["I'd like to check out, please.", 'I want to book a room for tomorrow.', 'Can I cancel my booking?'],
  },
  {
    match: ['Here you go.', 'Yes, here is my passport.', 'Sure, just a second.', 'Here you are, my passport.'],
    unsure: ['Yes.', 'My name is Minh.', 'What do you need?'],
    no: ['Sorry, I left my passport in the taxi.', 'Here I am.', 'I forgot my passport.'],
  },
  {
    match: [
      'No, I booked three nights.',
      'Sorry, it should be three nights.',
      "Actually, it's for three nights, not two.",
      "It's three, not two.",
      'No, three.',
    ],
    unsure: ['Can you check again?', "No, that's not right.", 'Three days, please.'],
    no: ['Yes, two nights is right.', 'Actually, I booked for three people.', "Yes, that's correct."],
  },
  {
    match: [
      'What time do you serve breakfast?',
      'When does breakfast start?',
      'What are the breakfast hours?',
      'What time does it start?',
    ],
    unsure: ['Is breakfast free?', 'Where is breakfast?', 'What time is it?'],
    no: ['How much is breakfast?', 'What did you have for breakfast?'],
  },
  {
    match: [
      "What's the Wi-Fi password, please?",
      'Could you give me the password for the wifi?',
      'Do you have a password for the internet?',
      'And the Wi-Fi password?',
    ],
    unsure: ['Is there free Wi-Fi?', "What's the password?", 'Can I change the Wi-Fi password?'],
    no: ['Do you forget the password?'],
  },
  {
    match: [
      'Where is the lift, please?',
      'Excuse me, where can I find the elevator?',
      'How can I get to the lift?',
      "I can't find the lift.",
    ],
    unsure: ['Is there an elevator?', 'Where is my room?', 'Is the lift working?'],
    no: ["Where's the escalator?", 'Is the elevator free?', 'Where are the stairs?'],
  },
]
