import type { Line, ReplySet } from '@/modules/english/content/types'

export interface QuickPrompt extends ReplySet {
  id: string
  heard: Line
  cue?: string
}

export const QUICK_GROUPS = [
  'greetings',
  'thanks',
  'apologies',
  'invitations',
  'offers',
  'requests',
  'good-news',
  'bad-news',
  'work',
  'phone',
] as const

export const QUICK_PROMPTS: readonly QuickPrompt[] = [
  // Chào hỏi
  {
    id: 'greetings/how-is-it-going',
    cue: 'Bạn vẫn ổn và muốn hỏi thăm lại',
    heard: { en: "Hey, how's it going?", vi: 'Chào, dạo này sao rồi?' },
    reply: { en: 'Pretty good, thanks. How about you?', vi: 'Cũng ổn, cảm ơn bạn. Còn bạn thì sao?' },
    wrong: [
      { en: "I'm going to the office.", why: "How's it going là hỏi thăm dạo này thế nào, không hỏi bạn đang đi đâu." },
      { en: 'I go very well, thank you.', why: "Hỏi how's it going thì đáp I'm good, không đáp I go." },
    ],
  },
  {
    id: 'greetings/nice-to-meet-you',
    cue: 'Lần đầu gặp, bạn tên Minh',
    heard: { en: "Hi, I'm Anna. Nice to meet you.", vi: 'Chào, mình là Anna. Rất vui được gặp bạn.' },
    reply: { en: "Nice to meet you too. I'm Minh.", vi: 'Mình cũng rất vui được gặp bạn. Mình là Minh.' },
    wrong: [
      { en: 'Nice to see you again, Anna.', why: 'See you again là đã gặp rồi, mà đây là lần đầu hai người gặp nhau.' },
      { en: 'Me too. My name Minh.', why: 'Câu này thiếu is: phải là My name is Minh.' },
    ],
  },
  {
    id: 'greetings/long-time-no-see',
    cue: 'Bạn gặp lại bạn cũ, dạo này bận mà vui',
    heard: { en: 'Long time no see! How have you been?', vi: 'Lâu quá không gặp! Dạo này bạn thế nào?' },
    reply: { en: "Busy, but good. It's great to see you!", vi: 'Bận nhưng ổn. Gặp lại bạn vui quá!' },
    wrong: [
      { en: 'I have been there two times.', why: 'How have you been hỏi dạo này bạn ra sao, không hỏi bạn đã đến đâu chưa.' },
      { en: "Nice to meet you. I'm fine.", why: 'Nice to meet you chỉ dùng khi mới quen, còn đây là bạn cũ.' },
    ],
  },
  {
    id: 'greetings/how-was-your-weekend',
    cue: 'Cả cuối tuần bạn chỉ nghỉ ngơi',
    heard: { en: 'How was your weekend?', vi: 'Cuối tuần của bạn thế nào?' },
    reply: { en: 'Pretty relaxing. I just stayed home.', vi: 'Thảnh thơi lắm. Mình chỉ ở nhà thôi.' },
    wrong: [
      { en: "It's on Saturday and Sunday.", why: 'Người ta hỏi cuối tuần của bạn ra sao, không hỏi cuối tuần là thứ mấy.' },
      { en: "I'm going to stay at home.", why: 'How was hỏi chuyện đã qua, nên dùng quá khứ: I stayed home.' },
    ],
  },
  {
    id: 'greetings/what-do-you-do',
    cue: 'Bạn làm kế toán',
    heard: { en: 'So, what do you do?', vi: 'Thế bạn làm nghề gì?' },
    reply: { en: "I'm an accountant.", vi: 'Mình làm kế toán.' },
    wrong: [
      { en: "I'm doing fine, thanks.", why: 'What do you do là hỏi nghề, không phải hỏi thăm sức khỏe.' },
      { en: 'I do accountant.', why: "Nói nghề thì dùng be kèm a hoặc an: I'm an accountant." },
    ],
  },
  {
    id: 'greetings/see-you-around',
    cue: 'Bạn chào tạm biệt người quen',
    heard: { en: 'It was great catching up. See you around!', vi: 'Hàn huyên vui thật. Hẹn gặp lại nhé!' },
    reply: { en: 'Yeah, it was. Take care!', vi: 'Ừ, vui thật. Giữ gìn nhé!' },
    wrong: [
      { en: 'Yes, you can see me over there.', why: 'See you around là lời tạm biệt, không phải hỏi có thấy nhau không.' },
      { en: 'Nice to meet you. Bye!', why: 'Nice to meet you nói lúc mới quen; chia tay người quen thì nói Take care.' },
    ],
  },
  // Cảm ơn
  {
    id: 'thanks/for-your-help',
    cue: 'Với bạn đó chỉ là chuyện nhỏ',
    heard: { en: 'Thanks so much for your help!', vi: 'Cảm ơn bạn đã giúp nhiều nhé!' },
    reply: { en: 'No problem. Happy to help.', vi: 'Không có gì. Giúp được là mình vui.' },
    wrong: [
      { en: 'Yes, please. I need some help.', why: 'Người ta cảm ơn vì đã được giúp, còn câu này là đang xin giúp.' },
      { en: "Never mind. I'm happy help you.", why: 'Never mind là "thôi bỏ đi", không dùng để đáp cảm ơn; và happy to help.' },
    ],
  },
  {
    id: 'thanks/nice-jacket',
    cue: 'Áo bạn mới mua và bạn vui vì được khen',
    heard: { en: 'I love your jacket!', vi: 'Mình thích cái áo khoác của bạn quá!' },
    reply: { en: 'Thanks! I just got it.', vi: 'Cảm ơn! Mình mới mua đấy.' },
    wrong: [
      { en: "You're welcome. I like it too.", why: "You're welcome để đáp lời cảm ơn; được khen thì nói Thanks." },
      { en: 'Thanks! I just buy it yesterday.', why: 'Chuyện hôm qua phải dùng quá khứ: I just bought it.' },
    ],
  },
  {
    id: 'thanks/little-gift',
    cue: 'Bạn bất ngờ vì được tặng quà',
    heard: { en: 'Here, I got you a little something.', vi: 'Này, mình có chút quà cho bạn.' },
    reply: { en: "Oh, you shouldn't have! Thank you.", vi: 'Ôi, bạn bày vẽ quá! Cảm ơn nhé.' },
    wrong: [
      { en: 'No, you should not do that.', why: "You shouldn't have là lời khách sáo; should not do that là trách người ta." },
      { en: 'Really? How much do I owe you?', why: 'Đây là quà tặng, hỏi nợ bao nhiêu tiền là hiểu nhầm.' },
    ],
  },
  {
    id: 'thanks/coffee-on-me',
    cue: 'Bạn nhận lời mời và muốn lần sau đáp lại',
    heard: { en: "Coffee's on me today.", vi: 'Hôm nay mình mời cà phê.' },
    reply: { en: "Thanks! Next one's on me.", vi: 'Cảm ơn! Lần sau mình mời.' },
    wrong: [
      { en: "Thanks! Next one's on you.", why: 'On you là bắt bạn kia trả tiếp; lần sau mình trả thì nói on me.' },
      { en: "Thanks, I'll pay for it now.", why: 'Người ta đã nhận trả rồi, bạn đòi trả ngay là hiểu ngược.' },
    ],
  },
  {
    id: 'thanks/for-waiting',
    cue: 'Bạn cũng vừa mới tới',
    heard: { en: 'Thanks for waiting.', vi: 'Cảm ơn bạn đã đợi.' },
    reply: { en: 'No worries, I just got here.', vi: 'Không sao, mình cũng vừa tới.' },
    wrong: [
      { en: "Yes, I'm still waiting for you.", why: 'Người ta tới rồi, bạn đâu còn phải đợi nữa.' },
      { en: "You're welcome to wait.", why: 'You\'re welcome to... nghĩa là "cứ tự nhiên", không phải lời đáp cảm ơn.' },
    ],
  },
  {
    id: 'thanks/for-the-ride',
    cue: 'Bạn chở họ cũng tiện đường thôi',
    heard: { en: 'Thanks for the ride!', vi: 'Cảm ơn đã chở mình nhé!' },
    reply: { en: 'Anytime. It was on my way.', vi: 'Có gì đâu. Tiện đường mình mà.' },
    wrong: [
      { en: 'Sure, where do you want to go?', why: 'Chuyến đi xong rồi, người ta đang cảm ơn chứ không nhờ chở nữa.' },
      { en: "Okay, it's on the way of me.", why: 'Tiện đường nói là on my way, không nói on the way of me.' },
    ],
  },
  // Xin lỗi
  {
    id: 'apologies/late-traffic',
    cue: 'Bạn không giận chút nào',
    heard: { en: "Sorry I'm late. Traffic was awful.", vi: 'Xin lỗi mình đến muộn. Đường kẹt kinh khủng.' },
    reply: { en: "Don't worry about it.", vi: 'Đừng bận tâm.' },
    wrong: [
      { en: 'Me too. I was really late.', why: 'Người đến muộn là họ, bạn nhận mình cũng muộn là lạc đề.' },
      { en: "It's doesn't matter.", why: "Nói It doesn't matter, không chen 's trước doesn't." },
    ],
  },
  {
    id: 'apologies/bumped-into',
    cue: 'Người lạ va nhẹ vào bạn, bạn không sao',
    heard: { en: "Oh, sorry! I didn't see you there.", vi: 'Ôi, xin lỗi! Mình không để ý thấy bạn.' },
    reply: { en: "No worries, I'm fine.", vi: 'Không sao, mình ổn.' },
    wrong: [
      { en: 'Yes, see you there!', why: "I didn't see you there là không để ý thấy, không phải lời hẹn gặp." },
      { en: "No, I can't see you too.", why: 'Người ta xin lỗi vì va phải bạn, không hỏi bạn có thấy họ không.' },
    ],
  },
  {
    id: 'apologies/spilled-coffee',
    cue: 'Đó chỉ là bản nháp, không quan trọng',
    heard: { en: "I'm so sorry, I spilled coffee on your notes.", vi: 'Mình xin lỗi, mình làm đổ cà phê lên ghi chép của bạn.' },
    reply: { en: "It's okay, it's just a draft.", vi: 'Không sao, bản nháp thôi mà.' },
    wrong: [
      { en: "Sure, I'd love some coffee.", why: 'Người ta làm đổ cà phê và xin lỗi, không mời bạn uống.' },
      { en: "Don't worry, it's very important.", why: 'Bảo đừng lo mà lại nói nó rất quan trọng, ngược với tình huống.' },
    ],
  },
  {
    id: 'apologies/forgot-to-call',
    cue: 'Không sao cả, giờ bạn đang rảnh',
    heard: { en: 'Sorry, I totally forgot to call you back.', vi: 'Xin lỗi, mình quên bẵng việc gọi lại cho bạn.' },
    reply: { en: 'No big deal. We can talk now.', vi: 'Không có gì to tát. Mình nói chuyện luôn đi.' },
    wrong: [
      { en: "Sure, I'll call you back.", why: 'Người quên gọi lại là họ; câu này thành ra bạn mới nợ cuộc gọi.' },
      { en: "That's okay. I forget you too.", why: 'I forget you là "mình quên bạn", vừa sai nghĩa vừa phũ.' },
    ],
  },
  {
    id: 'apologies/cant-make-it',
    cue: 'Bạn thông cảm và để dịp khác',
    heard: { en: "I'm sorry, I can't make it tonight.", vi: 'Xin lỗi, tối nay mình không đến được.' },
    reply: { en: "That's okay. Maybe next time.", vi: 'Không sao. Để lần sau nhé.' },
    wrong: [
      { en: 'Great! What time will you come?', why: "Can't make it là không đến được, hỏi mấy giờ đến là hiểu ngược." },
      { en: "It's okay. What are you making?", why: 'Make it ở đây là "đến được", không phải làm món gì.' },
    ],
  },
  {
    id: 'apologies/wrong-file',
    cue: 'Bạn cần đúng tệp đó',
    heard: { en: 'My bad, I sent you the wrong file.', vi: 'Lỗi của mình, mình gửi nhầm tệp cho bạn.' },
    reply: { en: 'No problem. Can you resend it?', vi: 'Không sao. Bạn gửi lại được không?' },
    wrong: [
      { en: "Yes, it's very bad.", why: 'My bad là "lỗi của mình", không phải hỏi cái gì có tệ không.' },
      { en: "That's fine. I'll send it again.", why: 'Người gửi nhầm là họ, nên phải nhờ họ gửi lại.' },
    ],
  },
  // Mời rủ
  {
    id: 'invitations/lunch-today',
    cue: 'Bạn đang bận',
    heard: { en: 'Want to grab lunch?', vi: 'Đi ăn trưa không?' },
    reply: { en: "I'd love to, but I'm swamped.", vi: 'Mình muốn lắm, nhưng đang bận ngập đầu.' },
    wrong: [
      { en: 'Sure, see you at noon.', why: 'Câu này là nhận lời, mà bạn đang bận.' },
      { en: "I'm very busy to have lunch.", why: 'Phải là too busy to: bận quá nên không đi được.' },
    ],
  },
  {
    id: 'invitations/movie-friday',
    cue: 'Bạn rảnh và thích đi',
    heard: { en: 'Are you free Friday night? Want to see a movie?', vi: 'Tối thứ Sáu bạn rảnh không? Đi xem phim nhé?' },
    reply: { en: 'Sure, sounds fun!', vi: 'Được, nghe vui đấy!' },
    wrong: [
      { en: 'Yes, I saw it last Friday.', why: 'Người ta rủ đi vào thứ Sáu tới, không hỏi phim bạn đã xem.' },
      { en: "No, I'm free on Friday.", why: 'Đã rảnh và muốn đi thì không mở đầu bằng No.' },
    ],
  },
  {
    id: 'invitations/drinks-after-work',
    cue: 'Bạn muốn đi và hỏi địa điểm',
    heard: { en: "We're getting drinks after work. Wanna join us?", vi: 'Tan làm bọn mình đi uống. Đi cùng không?' },
    reply: { en: "I'm in! Where are you going?", vi: 'Cho mình đi với! Mọi người đi đâu?' },
    wrong: [
      { en: 'Yes, I want to join to you.', why: 'Join đi thẳng với người: join you, không có to.' },
      { en: "Sorry, I don't drink after work.", why: 'Bạn đang muốn đi, mà câu này lại là từ chối.' },
    ],
  },
  {
    id: 'invitations/saturday-party',
    cue: 'Hôm đó bạn đã hẹn về thăm bố mẹ',
    heard: { en: "I'm having a party on Saturday. Can you come?", vi: 'Thứ Bảy mình mở tiệc. Bạn đến được không?' },
    reply: { en: 'I wish I could, but I have plans.', vi: 'Tiếc quá, mình có hẹn mất rồi.' },
    wrong: [
      { en: "Of course, I'll be there.", why: 'Bạn đã có hẹn, câu này lại là nhận lời.' },
      { en: "I can't. I must to see my parents.", why: 'Sau must là động từ nguyên mẫu, không có to: I must see.' },
    ],
  },
  {
    id: 'invitations/come-for-dinner',
    cue: 'Bạn rất muốn đến và không muốn tay không',
    heard: { en: "Why don't you come over for dinner sometime?", vi: 'Hôm nào qua nhà mình ăn tối đi?' },
    reply: { en: "I'd love that. What should I bring?", vi: 'Thích quá. Mình nên mang gì đến?' },
    wrong: [
      { en: "Because I'm not hungry right now.", why: "Why don't you... ở đây là lời mời, không phải hỏi lý do." },
      { en: "I'd like. What I should bring?", why: "Phải là I'd like to hoặc I'd like that, và hỏi What should I bring." },
    ],
  },
  {
    id: 'invitations/go-for-a-walk',
    cue: 'Bạn mệt và chỉ muốn ở nhà',
    heard: { en: 'Do you feel like going for a walk?', vi: 'Bạn có muốn đi dạo không?' },
    reply: { en: "Not really. I'm kind of tired.", vi: 'Mình không muốn lắm. Mình hơi mệt.' },
    wrong: [
      { en: 'Sure, let me grab my shoes.', why: 'Câu này là đồng ý đi, trái với việc bạn muốn ở nhà.' },
      { en: "No, I'm feeling very tiring.", why: 'Mình mệt là tired; tiring là thứ gây mệt cho người khác.' },
    ],
  },
  // Đề nghị giúp
  {
    id: 'offers/hand-with-bags',
    cue: 'Túi nặng, bạn đang cần người xách phụ',
    heard: { en: 'Need a hand with those bags?', vi: 'Có cần mình xách giúp mấy cái túi không?' },
    reply: { en: "Yes, please. That'd be great.", vi: 'Vâng, được vậy thì tốt quá.' },
    wrong: [
      { en: "Sure, here's my hand.", why: 'Need a hand là "cần giúp không", không phải xin bàn tay của bạn.' },
      { en: 'Yes, I need you help me.', why: 'Phải là I need you to help me, câu này thiếu to.' },
    ],
  },
  {
    id: 'offers/something-to-drink',
    cue: 'Bạn chỉ muốn nước lọc',
    heard: { en: 'Can I get you something to drink?', vi: 'Mình lấy gì cho bạn uống nhé?' },
    reply: { en: 'Just water, please.', vi: 'Cho mình nước lọc thôi.' },
    wrong: [
      { en: "No, thanks. I'm not thirsty.", why: 'Bạn đang muốn uống nước, mà câu này lại là từ chối.' },
      { en: "I'd like drink some water.", why: "Sau I'd like phải có to: I'd like to drink." },
    ],
  },
  {
    id: 'offers/take-my-seat',
    cue: 'Bạn sắp xuống xe nên không cần ghế',
    heard: { en: 'Would you like to sit down?', vi: 'Bạn có muốn ngồi không?' },
    reply: { en: "No, thanks. I'm getting off soon.", vi: 'Thôi, cảm ơn. Mình sắp xuống rồi.' },
    wrong: [
      { en: "Thanks, but I'm getting on soon.", why: 'Get on là lên xe; xuống xe phải là get off.' },
      { en: "Thank you, I'll sit right here.", why: 'Bạn không cần ghế, mà câu này lại là nhận ghế.' },
    ],
  },
  {
    id: 'offers/airport-pickup',
    cue: 'Bạn mừng và rất cảm kích',
    heard: { en: 'I can pick you up at the airport if you like.', vi: 'Nếu bạn muốn, mình ra sân bay đón bạn.' },
    reply: { en: "Really? That's so kind of you.", vi: 'Thật hả? Bạn tốt quá.' },
    wrong: [
      { en: 'Sure, I can pick you up.', why: 'Người ta đề nghị đón bạn, không nhờ bạn đón họ.' },
      { en: "Really? That's so kind for you.", why: 'Khen ai tốt bụng thì nói kind of you, không dùng for.' },
    ],
  },
  {
    id: 'offers/open-the-window',
    cue: 'Bạn đang thấy lạnh',
    heard: { en: 'Do you want me to open the window?', vi: 'Mình mở cửa sổ cho bạn nhé?' },
    reply: { en: "No, thanks. I'm a bit cold.", vi: 'Thôi, cảm ơn. Mình hơi lạnh.' },
    wrong: [
      { en: "Yes, please. It's freezing in here.", why: 'Đang lạnh mà bảo mở cửa sổ là ngược.' },
      { en: "No, thanks. I'm a bit of cold.", why: "Thấy hơi lạnh là I'm a bit cold, không chen of." },
    ],
  },
  {
    id: 'offers/take-your-picture',
    cue: 'Bạn và bạn thân đang muốn có ảnh chung',
    heard: { en: 'Want me to take a picture of you two?', vi: 'Để mình chụp cho hai bạn một tấm nhé?' },
    reply: { en: "Oh, yes please. Here's my phone.", vi: 'Ôi, vâng. Điện thoại mình đây.' },
    wrong: [
      { en: "Sure, I'll take one for you.", why: 'Người ta đề nghị chụp cho bạn, không nhờ bạn chụp.' },
      { en: 'Yes, you can picture with phone.', why: 'Chụp ảnh là take a picture; picture không dùng như động từ ở đây.' },
    ],
  },
  // Nhờ vả
  {
    id: 'requests/hold-the-door',
    cue: 'Bạn sẵn lòng giúp',
    heard: { en: 'Could you hold the door for me?', vi: 'Bạn giữ cửa giúp mình được không?' },
    reply: { en: 'Of course. After you.', vi: 'Được chứ. Mời bạn vào trước.' },
    wrong: [
      { en: 'No, thanks. I can get it.', why: 'Câu này để từ chối khi người khác định mở cửa cho bạn, còn họ đang nhờ bạn.' },
      { en: "Sure, I'll hold it to you.", why: 'Giữ cửa cho ai là hold it for you, không dùng to.' },
    ],
  },
  {
    id: 'requests/borrow-your-pen',
    cue: 'Bạn đồng ý cho mượn',
    heard: { en: 'Mind if I borrow your pen?', vi: 'Mình mượn bút của bạn được không?' },
    reply: { en: 'Not at all. Here you go.', vi: 'Được chứ. Của bạn đây.' },
    wrong: [
      { en: 'Yes, I do. Take it.', why: 'Mind if là "có phiền không", nên Yes, I do nghĩa là có phiền.' },
      { en: "Sure, I'll borrow you one.", why: 'Borrow là đi mượn; cho ai mượn phải là lend.' },
    ],
  },
  {
    id: 'requests/take-a-photo',
    cue: 'Bạn đồng ý nhưng chưa biết dùng máy họ',
    heard: { en: 'Excuse me, could you take a photo of us?', vi: 'Xin lỗi, bạn chụp giúp chúng mình tấm ảnh nhé?' },
    reply: { en: 'Sure. Which button do I press?', vi: 'Được chứ. Mình bấm nút nào?' },
    wrong: [
      { en: "No, thanks. I don't need photos.", why: 'Người ta nhờ bạn chụp, không hỏi bạn có muốn lấy ảnh không.' },
      { en: 'Okay. What button I should push?', why: 'Câu hỏi phải đảo trật tự: What button should I push?' },
    ],
  },
  {
    id: 'requests/watch-my-bag',
    cue: 'Bạn nhận trông giúp, không vội đi đâu',
    heard: { en: 'Can you keep an eye on my bag for a minute?', vi: 'Bạn để mắt tới túi của mình một lát nhé?' },
    reply: { en: 'Sure, take your time.', vi: 'Được, bạn cứ thong thả.' },
    wrong: [
      { en: "Sure, I'll keep your eye.", why: 'Keep an eye on là "trông chừng", không phải giữ con mắt.' },
      { en: "No problem, I'll take it home.", why: 'Người ta nhờ trông túi, không bảo bạn mang về.' },
    ],
  },
  {
    id: 'requests/turn-music-down',
    cue: 'Bạn xin lỗi và làm theo ngay',
    heard: { en: 'Would you mind turning the music down?', vi: 'Bạn vặn nhỏ nhạc giúp mình được không?' },
    reply: { en: "Oh, sorry. I'll turn it down now.", vi: 'Ôi, xin lỗi. Mình vặn nhỏ ngay.' },
    wrong: [
      { en: 'Yes, of course I mind.', why: 'Nói mình thấy phiền tức là không chịu vặn nhỏ.' },
      { en: "Oh, sorry. I'll turn it up now.", why: 'Turn up là vặn to lên; vặn nhỏ là turn down.' },
    ],
  },
  {
    id: 'requests/change-for-twenty',
    cue: 'Trong ví bạn không có tiền lẻ',
    heard: { en: 'Do you have change for a twenty?', vi: 'Bạn có tiền lẻ đổi tờ hai mươi không?' },
    reply: { en: "Sorry, I don't have any.", vi: 'Tiếc quá, mình không có.' },
    wrong: [
      { en: "Sorry, I don't have some.", why: 'Trong câu phủ định dùng any, không dùng some.' },
      { en: 'Sure, here are two tens.', why: 'Câu này là đổi được, đưa hai tờ mười, mà bạn không có tiền lẻ.' },
    ],
  },
  // Tin vui
  {
    id: 'good-news/got-the-job',
    cue: 'Bạn mừng cho họ',
    heard: { en: 'Guess what? I got the job!', vi: 'Đoán xem? Mình được nhận việc rồi!' },
    reply: { en: "That's amazing! Congratulations!", vi: 'Tuyệt quá! Chúc mừng nhé!' },
    wrong: [
      { en: "That's too bad. Good luck next time.", why: 'Họ được nhận rồi, còn câu này là an ủi người bị trượt.' },
      { en: 'Congratulation for you got job.', why: 'Nói Congratulations, có s, và đi với on: on getting the job.' },
    ],
  },
  {
    id: 'good-news/getting-married',
    cue: 'Bạn chúc mừng họ',
    heard: { en: "We're getting married next spring!", vi: 'Mùa xuân tới bọn mình cưới!' },
    reply: { en: "Wow, I'm so happy for you!", vi: 'Ôi, mừng cho hai bạn quá!' },
    wrong: [
      { en: "I'm so sorry to hear that.", why: 'Sorry to hear that dành cho tin buồn.' },
      { en: 'Wow, happy wedding day to you!', why: 'Mùa xuân tới mới cưới, hôm nay chưa phải ngày cưới.' },
    ],
  },
  {
    id: 'good-news/passed-the-test',
    cue: 'Bạn khen họ',
    heard: { en: 'I finally passed my driving test!', vi: 'Cuối cùng mình cũng thi đậu bằng lái!' },
    reply: { en: 'Well done! I knew you could do it.', vi: 'Giỏi lắm! Mình biết bạn làm được mà.' },
    wrong: [
      { en: "Don't worry, you can try again.", why: 'Passed là đã đậu rồi, không phải thi lại.' },
      { en: 'Good job! You did passed it.', why: 'Không dùng did cùng passed: chỉ cần You passed it.' },
    ],
  },
  {
    id: 'good-news/sisters-baby',
    cue: 'Bạn mừng và hỏi thăm hai mẹ con',
    heard: { en: 'My sister just had a baby girl!', vi: 'Chị mình vừa sinh bé gái!' },
    reply: { en: 'Congrats! How are they doing?', vi: 'Chúc mừng nhé! Hai mẹ con khỏe không?' },
    wrong: [
      { en: 'Congrats! How old is your sister?', why: 'Tin vui là em bé mới sinh, hỏi tuổi người chị là lạc đề.' },
      { en: 'Congrats! When is she due?', why: 'When is she due là hỏi ngày dự sinh, mà em bé đã chào đời rồi.' },
    ],
  },
  {
    id: 'good-news/got-promoted',
    cue: 'Bạn thấy họ rất xứng đáng',
    heard: { en: 'I got promoted today.', vi: 'Hôm nay mình được thăng chức.' },
    reply: { en: 'You totally deserve it!', vi: 'Bạn hoàn toàn xứng đáng!' },
    wrong: [
      { en: 'Oh no, what will you do now?', why: 'Được thăng chức là tin vui, câu này như nghe tin mất việc.' },
      { en: 'You totally deserve of it!', why: 'Deserve đi thẳng với tân ngữ, không có of.' },
    ],
  },
  {
    id: 'good-news/off-to-japan',
    cue: 'Bạn chúc họ đi chơi vui',
    heard: { en: "I'm off to Japan next week!", vi: 'Tuần sau mình đi Nhật đấy!' },
    reply: { en: 'Lucky you! Have a great time.', vi: 'Sướng thế! Đi chơi vui nhé.' },
    wrong: [
      { en: 'Welcome back! How was it?', why: 'Họ chưa đi, tuần sau mới đi.' },
      { en: 'Nice! Have a funny trip.', why: 'Funny là "buồn cười"; chúc đi vui là Have a fun trip.' },
    ],
  },
  // Tin buồn
  {
    id: 'bad-news/feeling-awful',
    cue: 'Bạn lo cho sức khỏe của họ',
    heard: { en: "I've been feeling awful all week.", vi: 'Cả tuần nay mình thấy mệt kinh khủng.' },
    reply: { en: 'Oh no. Have you seen a doctor?', vi: 'Ôi. Bạn đi khám chưa?' },
    wrong: [
      { en: "I'm glad you're feeling better.", why: 'Awful là rất tệ: họ vẫn đang mệt, chưa hề đỡ.' },
      { en: 'Oh no. You should to see a doctor.', why: 'Sau should không có to: You should see a doctor.' },
    ],
  },
  {
    id: 'bad-news/failed-interview',
    cue: 'Bạn động viên họ',
    heard: { en: "I didn't pass the interview.", vi: 'Mình trượt phỏng vấn rồi.' },
    reply: { en: "Sorry to hear that. Don't give up.", vi: 'Tiếc quá. Đừng bỏ cuộc nhé.' },
    wrong: [
      { en: 'Good for you! You did it.', why: 'Họ trượt, mà câu này lại là chúc mừng.' },
      { en: "Don't sad. You can try again.", why: "Sad là tính từ, phải nói Don't be sad." },
    ],
  },
  {
    id: 'bad-news/lost-phone',
    cue: 'Bạn muốn phụ họ một tay',
    heard: { en: 'I think I lost my phone.', vi: 'Hình như mình mất điện thoại rồi.' },
    reply: { en: 'Let me help you look for it.', vi: 'Để mình tìm giúp bạn.' },
    wrong: [
      { en: 'Let me help you look after it.', why: 'Look for là đi tìm; look after là trông nom.' },
      { en: "Don't worry, I found my phone.", why: 'Người mất điện thoại là họ, không phải bạn.' },
    ],
  },
  {
    id: 'bad-news/dog-passed-away',
    cue: 'Bạn chia buồn',
    heard: { en: 'My dog passed away last night.', vi: 'Con chó của mình mất tối qua.' },
    reply: { en: "I'm so sorry. That's really hard.", vi: 'Mình rất tiếc. Chắc bạn buồn lắm.' },
    wrong: [
      { en: 'Oh, where did he go?', why: 'Passed away là qua đời, không phải đi đâu đó.' },
      { en: "I'm sorry for your dog was dead.", why: "Sau sorry for không đặt cả câu; nói I'm sorry your dog died." },
    ],
  },
  {
    id: 'bad-news/car-broke-down',
    cue: 'Bạn quan tâm xem họ có sao không',
    heard: { en: 'My car broke down on the way here.', vi: 'Xe mình chết máy giữa đường tới đây.' },
    reply: { en: "That's a pain. Are you okay?", vi: 'Mệt nhỉ. Bạn có sao không?' },
    wrong: [
      { en: "That's a pain. Who broke into it?", why: 'Break into là cạy cửa vào trộm; broke down là xe chết máy.' },
      { en: "That's a pain. Do you okay?", why: 'Okay là tính từ nên hỏi Are you okay, không dùng do.' },
    ],
  },
  {
    id: 'bad-news/stressed-about-exam',
    cue: 'Bạn trấn an họ',
    heard: { en: "I'm so stressed out about this exam.", vi: 'Mình căng thẳng vì kỳ thi này quá.' },
    reply: { en: "Take it easy. You'll be fine.", vi: 'Cứ bình tĩnh. Bạn sẽ ổn thôi.' },
    wrong: [
      { en: 'Me neither. It was really easy.', why: 'Kỳ thi chưa qua, và me neither chỉ dùng để tán thành câu phủ định.' },
      { en: "Don't be worry. You do good.", why: "Worry là động từ: nói Don't worry, không nói Don't be worry." },
    ],
  },
  // Công việc
  {
    id: 'work/got-a-minute',
    cue: 'Bạn đang rảnh tay',
    heard: { en: 'Have you got a minute?', vi: 'Bạn rảnh một chút không?' },
    reply: { en: "Sure, what's up?", vi: 'Được, có chuyện gì thế?' },
    wrong: [
      { en: "Yes, it's ten past two.", why: 'Got a minute là hỏi bạn có rảnh không, không phải hỏi giờ.' },
      { en: "Sure, what's happen?", why: "Hỏi có chuyện gì là What's up hoặc What's happening." },
    ],
  },
  {
    id: 'work/finish-by-friday',
    cue: 'Bạn làm kịp và nhận việc',
    heard: { en: 'Can you finish this by Friday?', vi: 'Thứ Sáu bạn làm xong cái này được không?' },
    reply: { en: "Sure, that shouldn't be a problem.", vi: 'Được, chắc không vấn đề gì.' },
    wrong: [
      { en: 'Yes, I finished it last Friday.', why: 'Người ta hỏi hạn thứ Sáu tới, không hỏi việc tuần trước.' },
      { en: "Sure, I'll finish it until Friday.", why: 'Xong trước hạn dùng by; until là làm kéo dài tới lúc đó.' },
    ],
  },
  {
    id: 'work/meeting-moved',
    cue: 'Bạn đã nắm được, cảm ơn họ báo tin',
    heard: { en: "The meeting's been moved to three.", vi: 'Họp dời sang ba giờ rồi.' },
    reply: { en: 'Got it. Thanks for letting me know.', vi: 'Mình rõ rồi. Cảm ơn đã báo.' },
    wrong: [
      { en: 'Which room did they move it from?', why: 'Cuộc họp đổi giờ chứ không đổi phòng.' },
      { en: "Okay, I'll be there at two.", why: 'Giờ mới là ba giờ, đến lúc hai giờ là nhầm.' },
    ],
  },
  {
    id: 'work/project-coming-along',
    cue: 'Dự án suôn sẻ, sắp xong',
    heard: { en: "How's the project coming along?", vi: 'Dự án tiến triển tới đâu rồi?' },
    reply: { en: "Pretty well. We're almost done.", vi: 'Khá ổn. Bọn mình gần xong rồi.' },
    wrong: [
      { en: "Not great. We've barely started.", why: 'Câu này là chưa làm được mấy, mà dự án của bạn sắp xong.' },
      { en: 'Good. We are almost finish.', why: "Gần xong phải là almost finished: We're almost finished." },
    ],
  },
  {
    id: 'work/cover-my-shift',
    cue: 'Mai bạn đã có lịch ở phòng nha',
    heard: { en: 'Could you cover my shift tomorrow?', vi: 'Mai bạn làm thay ca cho mình được không?' },
    reply: { en: 'Sorry, I have a dentist appointment.', vi: 'Tiếc quá, mình có hẹn nha sĩ rồi.' },
    wrong: [
      { en: "Sure, I'll put a cover on it.", why: 'Cover a shift là làm thay ca, không phải che đậy thứ gì.' },
      { en: "Sorry, I'm busy to see a dentist.", why: 'Không nói busy to see; nói I have to see a dentist.' },
    ],
  },
  {
    id: 'work/great-presentation',
    cue: 'Cả nhóm cùng làm bài đó',
    heard: { en: 'Great job on the presentation!', vi: 'Bài thuyết trình làm tốt lắm!' },
    reply: { en: 'Thanks! It was a team effort.', vi: 'Cảm ơn! Công của cả nhóm đấy.' },
    wrong: [
      { en: 'Yes, I have a great job.', why: 'Great job ở đây là "làm tốt lắm", không khen nghề của bạn.' },
      { en: 'Thanks! All team did together.', why: 'Phải nói The whole team did it together.' },
    ],
  },
  // Điện thoại
  {
    id: 'phone/who-is-calling',
    cue: 'Bạn tên Minh, gọi từ công ty ABC',
    heard: { en: "Hello, who's calling, please?", vi: 'A lô, ai đang gọi đấy ạ?' },
    reply: { en: 'This is Minh, from ABC.', vi: 'Mình là Minh, bên ABC.' },
    wrong: [
      { en: "I'm calling with my phone.", why: 'Người ta hỏi ai đang gọi, không hỏi gọi bằng gì.' },
      { en: "I'm Minh who calling.", why: 'Xưng tên qua điện thoại chỉ cần nói This is Minh.' },
    ],
  },
  {
    id: 'phone/can-i-speak-to',
    cue: 'Bạn chính là Anna',
    heard: { en: 'Can I speak to Anna, please?', vi: 'Cho tôi gặp Anna được không?' },
    reply: { en: 'Speaking.', vi: 'Tôi đang nghe đây.' },
    wrong: [
      { en: "Sorry, she's not here right now.", why: 'Câu này là Anna đi vắng, mà bạn chính là Anna.' },
      { en: 'I am speaking to Anna.', why: 'Câu này là "tôi đang nói chuyện với Anna"; mình là Anna thì nói Speaking.' },
    ],
  },
  {
    id: 'phone/is-tom-there',
    cue: 'Tom vừa ra ngoài, bạn nghe máy hộ',
    heard: { en: 'Hi, is Tom there?', vi: 'Chào bạn, có Tom ở đó không?' },
    reply: { en: 'He just stepped out. Can I take a message?', vi: 'Anh ấy vừa ra ngoài. Bạn có nhắn gì không?' },
    wrong: [
      { en: 'Yes, this is Tom speaking.', why: 'Bạn chỉ nghe máy hộ, không phải Tom.' },
      { en: 'He went out. Can I make a message?', why: 'Ghi lại lời nhắn là take a message, không nói make.' },
    ],
  },
  {
    id: 'phone/breaking-up',
    cue: 'Sóng yếu quá, bạn tính gọi lần nữa',
    heard: { en: "Sorry, you're breaking up.", vi: 'Xin lỗi, tiếng bạn bị đứt quãng.' },
    reply: { en: 'Let me call you back.', vi: 'Để mình gọi lại cho bạn.' },
    wrong: [
      { en: "No, we're not even dating.", why: 'Breaking up ở đây là tiếng bị ngắt, không phải chia tay.' },
      { en: 'Let me recall you later.', why: 'Recall là "nhớ lại" hoặc "thu hồi"; gọi lại là call back.' },
    ],
  },
  {
    id: 'phone/hold-on',
    cue: 'Bạn chờ được, không vội',
    heard: { en: 'Can you hold on a moment?', vi: 'Bạn chờ máy một lát nhé?' },
    reply: { en: 'Sure, no rush.', vi: 'Được, cứ thong thả.' },
    wrong: [
      { en: "Sure, I'll hang up now.", why: 'Hang up là cúp máy; họ nhờ bạn giữ máy chờ.' },
      { en: "Sure, I'll wait you.", why: 'Chờ ai là wait for you, không nói wait you.' },
    ],
  },
  {
    id: 'phone/dental-clinic',
    cue: 'Bạn muốn đặt lịch khám',
    heard: { en: 'Dental clinic, how can I help you?', vi: 'Phòng nha xin nghe, tôi giúp gì được ạ?' },
    reply: { en: "I'd like to make an appointment.", vi: 'Tôi muốn đặt lịch hẹn.' },
    wrong: [
      { en: "I'd like to book a meeting room.", why: 'Meeting room là phòng họp; đi khám răng thì đặt appointment.' },
      { en: "I'm calling to cancel my appointment.", why: 'Cancel là hủy lịch, trong khi bạn đang muốn đặt lịch mới.' },
    ],
  },
]
