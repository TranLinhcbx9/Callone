import '@/modules/english/motion.css'
import { useId, useLayoutEffect, useRef } from 'react'
import { ChatBubble } from '@/modules/english/components/ChatBubble'
import { IconTile } from '@/modules/english/components/IconTile'
import type { Situation } from '@/modules/english/content/types'
import { SITUATION_ICONS } from '@/modules/english/features/talk/components/situationIcons'
import type { ChatItem } from '@/modules/english/features/talk/domain/talk'
import { cn } from '@/shared/lib/utils'

export interface TalkChatProps {
  situation: Pick<Situation, 'icon' | 'hue' | 'setting' | 'partnerName'>
  items: readonly ChatItem[]
  /** Bong bóng đang hiện ba chấm. */
  typingId: string | null
  openVi: ReadonlySet<string>
  onToggleVi: (id: string) => void
  /** Bỏ trống khi máy không đọc được. */
  onSpeak?: (item: ChatItem) => void
  speakingId: string | null
  /** Người học nói trước ở lượt đầu. */
  opensFirst: boolean
  /** Câu đáp vừa vào khung chat. */
  popId: string | null
  onTap: () => void
}

export function TalkChat({ situation, items, typingId, openVi, onToggleVi, onSpeak, speakingId, opensFirst, popId, onTap }: TalkChatProps) {
  // Tên chỉ ghi ở câu đầu của người kia cho đỡ tốn chiều cao.
  const named = items.find((item) => item.side === 'them')?.id

  // Mở nghĩa làm bong bóng cao lên, câu sát khu chân sẽ bị cắt: kéo nó vào vừa đủ tầm nhìn.
  const baseId = useId()
  const toggled = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    toggled.current?.scrollIntoView({ block: 'nearest' })
    toggled.current = null
  }, [openVi])

  return (
    <div onClick={onTap} className="flex flex-1 flex-col">
      {/* Bối cảnh lấp khoảng trống ở mấy lượt đầu, rồi trôi lên theo đoạn chat. */}
      <div className="flex flex-1 flex-col items-center justify-center gap-3 pb-6 text-center">
        <IconTile icon={SITUATION_ICONS[situation.icon]} hue={situation.hue} />
        <p className="max-w-72 text-small text-muted-foreground">{situation.setting}</p>
      </div>
      <div role="log" aria-label="Hội thoại" className="flex flex-col gap-4">
        {opensFirst && (
          <p className="self-center rounded-full bg-muted px-3 py-1 text-small text-muted-foreground">Bạn mở lời trước</p>
        )}
        {items.map((item) => (
          <div key={item.id} id={`${baseId}-${item.id}`} className={cn('scroll-mb-5', item.id === popId && 'en-pop')}>
            <ChatBubble
              side={item.side}
              name={item.id === named ? situation.partnerName : undefined}
              line={item.line}
              typing={item.id === typingId}
              showVi={openVi.has(item.id)}
              onToggleVi={() => {
                toggled.current = document.getElementById(`${baseId}-${item.id}`)
                onToggleVi(item.id)
              }}
              onSpeak={onSpeak && (() => onSpeak(item))}
              speaking={speakingId === item.id}
            />
          </div>
        ))}
      </div>
    </div>
  )
}
