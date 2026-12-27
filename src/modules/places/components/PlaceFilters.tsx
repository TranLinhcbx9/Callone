import { ChevronDownIcon, SearchIcon, XIcon } from 'lucide-react'
import { STATUS_OPTIONS } from '@/modules/places/components/labels'
import { MEAL_TIMES } from '@/modules/places/domain/form'
import type { ListFilter } from '@/modules/places/domain/list'
import type { PlaceStatus } from '@/modules/places/domain/types'
import { cn } from '@/shared/lib/utils'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { Input } from '@/shared/ui/input'

interface FilterMenuProps<T extends string> {
  /** Tên tiêu chí, hiện khi chưa lọc theo nó. */
  label: string
  value: T | null
  options: readonly { value: T; label: string }[]
  onChange: (value: T | null) => void
}

/** Chip mở menu chọn một giá trị. Đang lọc thì chip mang giá trị đó và được tô nhấn nhạt. */
function FilterMenu<T extends string>({ label, value, options, onChange }: FilterMenuProps<T>) {
  const current = value === null ? null : (options.find((option) => option.value === value)?.label ?? value)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Lọc theo ${label.toLocaleLowerCase('vi-VN')}${current === null ? '' : `: ${current}`}`}
          className={cn(
            'inline-flex h-10 max-w-full items-center gap-1.5 rounded-full border pr-3 pl-3.5 transition-[background-color,border-color,color] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
            current === null
              ? 'border-border bg-card hover:bg-accent/60'
              : 'border-primary/50 bg-primary-soft font-medium text-primary-soft-foreground',
          )}
        >
          {/* Cỡ chữ đặt riêng ở đây: cn() coi text-small là màu chữ và bỏ mất khi gộp với màu nhấn. */}
          <span className="max-w-40 truncate text-small">{current ?? label}</span>
          <ChevronDownIcon className="size-4 shrink-0 opacity-60" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto max-w-72 min-w-44">
        <DropdownMenuRadioGroup value={value ?? ''} onValueChange={(next) => onChange(next === '' ? null : (next as T))}>
          <DropdownMenuRadioItem value="">Tất cả</DropdownMenuRadioItem>
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              <span className="min-w-0 truncate">{option.label}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export interface PlaceFiltersProps {
  value: ListFilter
  onChange: (patch: Partial<ListFilter>) => void
  /** cityOptions(places) */
  cities: readonly string[]
  /** tagOptions(places). Rỗng thì ẩn bộ lọc nhãn. */
  tags: readonly string[]
  /** Chỉ truyền cho chủ: hiện hai tab Đã ăn và Muốn thử kèm số quán. */
  statusCounts?: Readonly<Record<PlaceStatus, number>>
}

const toOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }))

/** Tab Đã ăn hay Muốn thử (của chủ), ô tìm không cần dấu và ba bộ lọc: thành phố, buổi, nhãn. */
export function PlaceFilters({ value, onChange, cities, tags, statusCounts }: PlaceFiltersProps) {
  const filtering = value.query !== '' || value.city !== null || value.mealTime !== null || value.tag !== null

  return (
    <div className="flex flex-col gap-3">
      {statusCounts && (
        <SegmentedControl<PlaceStatus>
          ariaLabel="Loại quán"
          value={value.status ?? 'eaten'}
          onValueChange={(status) => onChange({ status })}
          options={STATUS_OPTIONS.map((option) => ({
            value: option.value,
            label: (
              <>
                {option.label}
                <span className="tnum text-caption font-normal text-muted-foreground">{statusCounts[option.value]}</span>
              </>
            ),
          }))}
        />
      )}

      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={value.query}
          onChange={(event) => onChange({ query: event.target.value })}
          onKeyDown={(event) => {
            // Kết quả đã lọc theo từng chữ, Enter chỉ cần thu bàn phím.
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
          aria-label="Tìm quán"
          placeholder="Tìm tên, món, ghi chú…"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          className="pr-11 pl-9"
        />
        {value.query !== '' && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Xóa chữ tìm"
            className="absolute top-0 right-0 text-muted-foreground"
            onClick={() => onChange({ query: '' })}
          >
            <XIcon />
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterMenu label="Thành phố" value={value.city} options={toOptions(cities)} onChange={(city) => onChange({ city })} />
        <FilterMenu label="Buổi" value={value.mealTime} options={MEAL_TIMES} onChange={(mealTime) => onChange({ mealTime })} />
        {(tags.length > 0 || value.tag !== null) && (
          <FilterMenu label="Nhãn" value={value.tag} options={toOptions(tags)} onChange={(tag) => onChange({ tag })} />
        )}
        {filtering && (
          <Button
            variant="ghost"
            className="text-muted-foreground"
            onClick={() => onChange({ query: '', city: null, mealTime: null, tag: null })}
          >
            Bỏ lọc
          </Button>
        )}
      </div>
    </div>
  )
}
