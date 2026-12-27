import type { ListenPair } from '@/modules/english/features/listen/domain/types'

/**
 * Cặp câu dễ nghe nhầm. Hai câu phải khác nhau bằng tai chứ không chỉ bằng mắt:
 * phụ âm cuối đứng trước t, d hay chính nó sẽ bị nuốt (walked to nghe như walk to), nên tránh.
 */
export const PAIRS: readonly ListenPair[] = [
  // can và can't
  {
    id: 'pair/cant-hear',
    a: { en: "I can't hear you.", vi: 'Mình không nghe được bạn.' },
    b: { en: 'I can hear you.', vi: 'Mình nghe được bạn.' },
    note: 'can\'t đọc rõ và nhấn mạnh nguyên âm; can chỉ lướt nhẹ, gần như "cừn", rồi dồn lực vào hear.',
  },
  {
    id: 'pair/cant-eat',
    a: { en: "I can't eat this.", vi: 'Mình không ăn được món này.' },
    b: { en: 'I can eat this.', vi: 'Mình ăn được món này.' },
    note: "Nghe chỗ nhấn: câu phủ định nhấn vào can't, câu khẳng định lướt qua can và nhấn vào eat.",
  },
  {
    id: 'pair/cant-help',
    a: { en: "I can't help you today.", vi: 'Hôm nay mình không giúp bạn được.' },
    b: { en: 'I can help you today.', vi: 'Hôm nay mình giúp bạn được.' },
    note: "Chữ t cuối của can't thường bị nuốt. Đừng chờ tiếng t, hãy nghe nguyên âm: can't dài và rõ, can ngắn và mờ.",
  },
  {
    id: 'pair/cant-open',
    a: { en: "She can't open the door.", vi: 'Cô ấy không mở được cửa.' },
    b: { en: 'She can open the door.', vi: 'Cô ấy mở được cửa.' },
    note: 'can trước nguyên âm nối liền thành "cơ-nâu-pừn". can\'t thì giữ nguyên âm to, rõ và hơi ngắt trước open.',
  },
  {
    id: 'pair/cant-afford',
    a: { en: "We can't afford it.", vi: 'Bọn mình không đủ tiền mua.' },
    b: { en: 'We can afford it.', vi: 'Bọn mình đủ tiền mua.' },
    note: 'Trong can afford, can yếu đến mức nghe như "cừ-nờ-pho". Nghe thấy chữ can rõ ràng thì nhiều khả năng là can\'t.',
  },
  {
    id: 'pair/cant-understand',
    a: { en: "I can't understand him.", vi: 'Mình không hiểu anh ấy nói gì.' },
    b: { en: 'I can understand him.', vi: 'Mình hiểu anh ấy nói gì.' },
    note: "can't được nhấn như một từ quan trọng; can dính vào understand thành một cụm, không có lực.",
  },
  // Âm cuối
  {
    id: 'pair/rice-ride',
    a: { en: 'How much is the rice?', vi: 'Gạo giá bao nhiêu?' },
    b: { en: 'How much is the ride?', vi: 'Đi chuyến này hết bao nhiêu?' },
    note: 'rice kết thúc bằng tiếng xì /s/. ride kết thúc bằng /d/, nguyên âm kéo dài hơn và không có hơi xì.',
  },
  {
    id: 'pair/back-bag',
    a: { en: 'Can you check the back?', vi: 'Bạn xem giúp phía sau được không?' },
    b: { en: 'Can you check the bag?', vi: 'Bạn kiểm tra cái túi giúp được không?' },
    note: 'back ngắt gọn ở /k/. bag có /g/ rung cổ, và chữ a đứng trước nó được kéo dài hơn hẳn.',
  },
  {
    id: 'pair/five-fine',
    a: { en: "It's five.", vi: 'Năm giờ rồi.' },
    b: { en: "It's fine.", vi: 'Không sao đâu.' },
    note: 'five kết thúc bằng /v/: răng trên chạm môi dưới. fine kết thúc bằng /n/: hơi đi qua mũi.',
  },
  {
    id: 'pair/price-prize',
    a: { en: "What's the price?", vi: 'Giá bao nhiêu vậy?' },
    b: { en: "What's the prize?", vi: 'Giải thưởng là gì vậy?' },
    note: 'price kết thúc bằng /s/, cổ không rung, nguyên âm ngắn. prize kết thúc bằng /z/, cổ rung, nguyên âm kéo dài.',
  },
  {
    id: 'pair/save-say',
    a: { en: 'Can you save it?', vi: 'Bạn lưu lại được không?' },
    b: { en: 'Can you say it?', vi: 'Bạn nói câu đó được không?' },
    note: 'Âm /v/ của save nối sang it thành "xây-vít". say it không có tiếng /v/ ở giữa.',
  },
  {
    id: 'pair/hand-hat',
    a: { en: 'Give me your hand.', vi: 'Đưa tay cho mình nào.' },
    b: { en: 'Give me your hat.', vi: 'Đưa mũ của bạn cho mình.' },
    note: 'hand có /n/ ngân qua mũi trước /d/, nguyên âm dài. hat ngắt cụt ngay sau nguyên âm.',
  },
  {
    id: 'pair/wait-way',
    a: { en: "It's a long wait.", vi: 'Phải đợi lâu đấy.' },
    b: { en: "It's a long way.", vi: 'Đường còn xa đấy.' },
    note: 'wait bị chặn lại ở cuối bằng /t/. way thì nguyên âm trôi ra và nhỏ dần, không bị chặn.',
  },
  {
    id: 'pair/card-car',
    a: { en: 'Can I see your card?', vi: 'Cho mình xem thẻ của bạn được không?' },
    b: { en: 'Can I see your car?', vi: 'Cho mình xem xe của bạn được không?' },
    note: 'card khép lại bằng /d/: đầu lưỡi chạm lợi trên. car không chạm vào đâu, âm cứ kéo ra rồi tắt dần.',
  },
  {
    id: 'pair/belt-bell',
    a: { en: 'Do you have a belt?', vi: 'Bạn có thắt lưng không?' },
    b: { en: 'Do you have a bell?', vi: 'Bạn có cái chuông không?' },
    note: 'belt kết thúc bằng một cái bật /t/ sau âm l, nên ngắn và gọn. bell ngân dài ở âm l.',
  },
  // Đuôi thì (-s, -ed)
  {
    id: 'pair/works-worked',
    a: { en: 'He works here.', vi: 'Anh ấy làm việc ở đây.' },
    b: { en: 'He worked here.', vi: 'Anh ấy từng làm việc ở đây.' },
    note: 'works kết thúc bằng tiếng xì /s/ là chuyện hiện tại. worked bật /t/ trước here là chuyện đã qua.',
  },
  {
    id: 'pair/like-liked',
    a: { en: 'I like it.', vi: 'Mình thích nó.' },
    b: { en: 'I liked it.', vi: 'Lúc đó mình thích nó.' },
    note: 'liked it có thêm một tiếng /t/ sau /k/ rồi nối sang it, nghe như "laik-tít". like it chỉ là "lai-kít".',
  },
  {
    id: 'pair/need-needed',
    a: { en: 'I need it.', vi: 'Mình cần nó.' },
    b: { en: 'I needed it.', vi: 'Lúc đó mình cần nó.' },
    note: 'Sau d, đuôi -ed thành thêm một âm tiết: need it có hai nhịp, needed it có ba, nghe như "ni-đi-đít".',
  },
  {
    id: 'pair/call-called',
    a: { en: 'I call Anna every week.', vi: 'Tuần nào mình cũng gọi cho Anna.' },
    b: { en: 'I called Anna every week.', vi: 'Hồi đó tuần nào mình cũng gọi cho Anna.' },
    note: 'called Anna nối thành "côl-đa-nơ", tiếng /d/ báo hiệu quá khứ. call Anna nối thẳng từ âm l, nghe như "cô-la-nơ".',
  },
  {
    id: 'pair/open-opened',
    a: { en: 'They open at eight.', vi: 'Tám giờ họ mở cửa.' },
    b: { en: 'They opened at eight.', vi: 'Họ đã mở cửa lúc tám giờ.' },
    note: 'opened at nối thành "âu-pừn-đét". Chỉ cần nghe có tiếng /d/ giữa hai từ hay không.',
  },
  {
    id: 'pair/enjoy-enjoyed',
    a: { en: 'We enjoy it.', vi: 'Bọn mình thích việc đó.' },
    b: { en: 'We enjoyed it.', vi: 'Bọn mình đã rất thích.' },
    note: 'Sau nguyên âm, -ed đọc là /d/ rất nhẹ. Nó nối sang it thành "joi-đít".',
  },
  {
    id: 'pair/want-wanted',
    a: { en: 'She wants it.', vi: 'Cô ấy muốn cái đó.' },
    b: { en: 'She wanted it.', vi: 'Lúc đó cô ấy muốn cái đó.' },
    note: 'Sau t, đuôi -ed thành hẳn một âm tiết: wan-ted. Còn wants chỉ có một nhịp và kết thúc bằng /ts/.',
  },
  {
    id: 'pair/cooks-cooked',
    a: { en: 'He cooks at home.', vi: 'Anh ấy thường nấu ăn ở nhà.' },
    b: { en: 'He cooked at home.', vi: 'Anh ấy đã nấu ăn ở nhà.' },
    note: 'cooks có tiếng xì /s/ trước at. cooked bật /t/, nghe như "khúc-tét".',
  },
  // Số -teen và -ty
  {
    id: 'pair/fifteen-fifty',
    a: { en: "It's fifteen dollars.", vi: 'Giá mười lăm đô.' },
    b: { en: "It's fifty dollars.", vi: 'Giá năm mươi đô.' },
    note: 'fifteen có /t/ rõ, teen dài và kết thúc bằng /n/. fifty có đuôi ty ngắn, nhẹ, không có tiếng mũi. Trước dollars, fifteen hay dời trọng âm lên đầu, nên đừng chỉ nghe chỗ nhấn.',
  },
  {
    id: 'pair/thirteen-thirty',
    a: { en: "I'm in room thirteen.", vi: 'Mình ở phòng mười ba.' },
    b: { en: "I'm in room thirty.", vi: 'Mình ở phòng ba mươi.' },
    note: 'thirteen: nhấn ở teen, kéo dài và kết thúc bằng /n/. thirty: nhấn ở đầu, chữ t giữa từ hay nghe mềm như /d/.',
  },
  {
    id: 'pair/fourteen-forty',
    a: { en: "He's fourteen.", vi: 'Cậu ấy mười bốn tuổi.' },
    b: { en: "He's forty.", vi: 'Anh ấy bốn mươi tuổi.' },
    note: 'fourteen có chữ t bật hơi rõ và kết thúc bằng /n/. forty đọc lướt, gần như "pho-đi".',
  },
  {
    id: 'pair/sixteen-sixty',
    a: { en: 'Go to gate sixteen.', vi: 'Bạn ra cổng số mười sáu nhé.' },
    b: { en: 'Go to gate sixty.', vi: 'Bạn ra cổng số sáu mươi nhé.' },
    note: 'sixteen có hai nhịp mạnh, nhịp sau dài hơn. sixty chỉ mạnh ở six, phần sau rơi xuống rất nhanh.',
  },
  {
    id: 'pair/seventeen-seventy',
    a: { en: 'Turn to page seventeen.', vi: 'Bạn mở trang mười bảy.' },
    b: { en: 'Turn to page seventy.', vi: 'Bạn mở trang bảy mươi.' },
    note: 'Nghe đuôi từ: seventeen ngân ở /n/, seventy kết thúc bằng "ti" nhẹ, không có tiếng mũi.',
  },
  {
    id: 'pair/eighteen-eighty',
    a: { en: "We're at number eighteen.", vi: 'Bọn mình ở nhà số mười tám.' },
    b: { en: "We're at number eighty.", vi: 'Bọn mình ở nhà số tám mươi.' },
    note: 'eighteen nhấn vào teen. eighty nhấn vào eigh, chữ t giữa từ thường nghe như /d/.',
  },
  // want to, won't và các kiểu rút gọn gần giống
  {
    id: 'pair/want-wont-go',
    a: { en: 'I want to go.', vi: 'Mình muốn đi.' },
    b: { en: "I won't go.", vi: 'Mình sẽ không đi đâu.' },
    note: 'want to hay đọc thành "wanna", hai nhịp. won\'t chỉ một nhịp, có âm "âu" tròn môi.',
  },
  {
    id: 'pair/want-wont-stay',
    a: { en: 'They want to stay.', vi: 'Họ muốn ở lại.' },
    b: { en: "They won't stay.", vi: 'Họ sẽ không ở lại.' },
    note: 'Nghe nguyên âm: want to mở miệng rộng rồi thêm "nờ", won\'t tròn môi dần lại.',
  },
  {
    id: 'pair/want-wont-pay',
    a: { en: 'He wants to pay.', vi: 'Anh ấy muốn trả tiền.' },
    b: { en: "He won't pay.", vi: 'Anh ấy không chịu trả tiền.' },
    note: "wants to có tiếng xì /s/ ở giữa. won't không có tiếng xì và mang nghĩa từ chối.",
  },
  {
    id: 'pair/want-wont-ask',
    a: { en: 'I want to ask.', vi: 'Mình muốn hỏi.' },
    b: { en: "I won't ask.", vi: 'Mình sẽ không hỏi đâu.' },
    note: "I want to ask có bốn nhịp, nói nhanh thành \"I wan-na ask\". I won't ask chỉ có ba. Đếm nhịp là phân biệt được.",
  },
  // Nối âm và đọc lướt
  {
    id: 'pair/did-he-she',
    a: { en: 'Did he call?', vi: 'Anh ấy có gọi không?' },
    b: { en: 'Did she call?', vi: 'Cô ấy có gọi không?' },
    note: 'he sau did thường mất âm h, thành "đi-đi". she thì vẫn giữ tiếng "sh" rõ.',
  },
  {
    id: 'pair/him-them',
    a: { en: 'Tell him now.', vi: 'Báo cho anh ấy ngay đi.' },
    b: { en: 'Tell them now.', vi: 'Báo cho họ ngay đi.' },
    note: 'him hay đọc thành \'im, nối thành "teo-lim". them thành \'em, nghe như "teo-lờm".',
  },
  {
    id: 'pair/do-did',
    a: { en: 'Where do you work?', vi: 'Bạn làm việc ở đâu?' },
    b: { en: 'Where did you work?', vi: 'Trước đây bạn làm ở đâu?' },
    note: 'do you đọc lướt thành "đờ-diu". did you dính thành "đi-giu", có tiếng /dʒ/.',
  },
  {
    id: 'pair/ill-take',
    a: { en: "I'll take the bus.", vi: 'Mình sẽ đi xe buýt.' },
    b: { en: 'I take the bus.', vi: 'Mình thường đi xe buýt.' },
    note: 'I\'ll khép lại bằng âm l, nghe như "ai-ồ" rồi mới tới take. I take đi thẳng từ "ai" sang /t/.',
  },
  // Nguyên âm dài và ngắn
  {
    id: 'pair/ship-sheep',
    a: { en: 'Look at that ship.', vi: 'Nhìn con tàu kia kìa.' },
    b: { en: 'Look at that sheep.', vi: 'Nhìn con cừu kia kìa.' },
    note: 'ship ngắn, miệng thả lỏng, lơ lớ giữa i và ê. sheep dài, môi kéo sang hai bên như đang cười.',
  },
  {
    id: 'pair/fill-feel',
    a: { en: 'Can you fill it?', vi: 'Bạn đổ đầy giúp được không?' },
    b: { en: 'Can you feel it?', vi: 'Bạn có cảm thấy không?' },
    note: 'fill có âm i ngắn, thả lỏng. feel có âm i dài và căng, giữ lâu hơn trước âm l.',
  },
  {
    id: 'pair/this-these',
    a: { en: "I'll take this.", vi: 'Mình lấy cái này.' },
    b: { en: "I'll take these.", vi: 'Mình lấy mấy cái này.' },
    note: 'this ngắn và kết thúc bằng /s/. these dài hơn và kết thúc bằng /z/ rung cổ: đó là số nhiều.',
  },
]
