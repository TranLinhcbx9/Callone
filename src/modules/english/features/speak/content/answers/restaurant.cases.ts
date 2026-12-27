import type { TurnCases } from '@/modules/english/features/speak/content/types'

export const cases: readonly TurnCases[] = [
  {
    match: ['Two, please.', 'Hi, can we get a table for two?', "We haven't booked. There are two of us.", 'A table for 2, please.'],
    unsure: ['Yes, please.', 'A table, please.'],
    no: ['A table for twelve, please.', 'There are three of us.', 'A table for one, please.'],
  },
  {
    match: ['Water, please.', 'Just a glass of water, thanks.', 'No, just water for now.', 'Tap water is fine.'],
    unsure: ['Nothing for now, thanks.', 'No water, thank you.', 'Water and a beer, please.'],
    no: ['Just a waiter, please.', 'A beer, please.', "I don't want water."],
  },
  {
    match: ['Can we have a few more minutes?', 'Just a minute, please.', "We're not ready yet, we need more time.", "We're still looking."],
    unsure: ['Not yet.', 'Sorry?', "We don't need more time.", "We've been waiting for a few minutes!"],
    no: ["Yes, we're ready to order."],
    allowedWrong: [{ en: 'Not yet. Can we have more few minutes?', reason: 'Chỉ sai trật tự từ, vẫn rõ là xin thêm vài phút.' }],
  },
  {
    match: ['Beef noodle soup, please.', 'Can I have the beef noodles?', 'I want pho with beef.'],
    unsure: ['Pho, please.', "I'm the beef noodle soup."],
    no: ["I'll have the chicken.", 'Can I have the fish, please?'],
    allowedWrong: [{ en: "I'll having the beef noodle soup.", reason: 'Chỉ sai dạng động từ, món gọi vẫn đúng.' }],
  },
  {
    match: ['Very good, thank you.', 'Delicious!', 'Not bad at all, thanks.', "It's so good."],
    unsure: ['Yes, thank you.', "It's very deliciously, thank you."],
    no: ["It's very expensive, thank you.", "It's not good.", "It's terrible."],
  },
  {
    match: ['Check, please.', 'No, thank you. The bill, please.', 'Can I pay now?', "We'd like to pay, please."],
    unsure: ['No, thanks.', 'No need to bring the bill yet.', 'Could you pay the bill, please?'],
    no: ['Could we have the bell, please?', 'One more beer, please.'],
  },
]
