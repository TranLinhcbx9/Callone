/** Bộ đáp soạn tay của một lượt thoại. Chữ tiếng Anh ở đây, lời giải thích bằng tiếng Việt. */
export interface TurnAnswers {
  /** Đúng bằng reply.en của lượt. Test so để nội dung không lệch lượt khi bài đổi. */
  reply: string
  /** 3 đến 5 cách nói khác câu mẫu, tự nhiên. Hiện cho người học và luôn được chấp nhận. */
  accept: readonly string[]
  /** Mọi nhóm đều bắt buộc; một mẫu trong nhóm là đủ. Mẫu: các từ cách nhau bằng dấu cách, 'a|b' là chọn một. */
  ideas: readonly (readonly string[])[]
  /** Mẫu trái ý. */
  wrong?: readonly { pattern: string; why: string }[]
  /** Gặp thì chỉ được "không chắc". */
  doubt?: readonly string[]
  /** Cụm vô hại, bỏ đi trước khi xét, ví dụ 'no fever'. */
  ignore?: readonly string[]
  /** Lượt là câu hỏi: ý bị phủ định thì "không chắc" chứ không "lệch". */
  question?: boolean
}

/** Câu thử của một lượt, chỉ test dùng. */
export interface TurnCases {
  match: readonly string[]
  unsure?: readonly string[]
  no?: readonly string[]
  /** Câu sai có sẵn trong bài vẫn được "match" vì chỉ sai ngữ pháp. */
  allowedWrong?: readonly { en: string; reason: string }[]
}
