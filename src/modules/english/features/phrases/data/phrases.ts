/** Mức nhớ của mẫu câu (khóa phrases), tách khỏi progress của từ vựng. Id lạ vẫn giữ lại. */
import { createSlice, type Slice } from '@/modules/english/data/slice'
import type { ProgressMap } from '@/modules/english/domain/types'
import { readProgress } from '@/modules/english/storage'

export const phrasesSlice: Slice<ProgressMap> = createSlice('phrases', readProgress)
