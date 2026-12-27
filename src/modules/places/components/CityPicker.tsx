import { useId, useMemo, useState } from 'react'
import { ChevronsUpDownIcon, PlusIcon } from 'lucide-react'
import { canonicalCity, cityKey, citySuggestions } from '@/modules/places/domain/city'
import { PLACE_LIMITS } from '@/modules/places/domain/form'
import { useIsDesktop } from '@/shared/hooks/useMediaQuery'
import { cn } from '@/shared/lib/utils'
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/shared/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'

const NONE: readonly string[] = []

export interface CityPickerProps {
  /** Rỗng là chưa chọn. */
  value: string
  onChange: (city: string) => void
  /** Thành phố đã dùng trong danh sách, đứng đầu gợi ý. */
  knownCities?: readonly string[]
  id?: string
  invalid?: boolean
  disabled?: boolean
}

/** Ô chọn thành phố: điểm đến quen gọi, thành phố đã dùng, hoặc gõ một tên mới. */
export function CityPicker({ value, onChange, knownCities = NONE, id, invalid, disabled }: CityPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const isDesktop = useIsDesktop()
  const valueId = useId()

  const suggestions = useMemo(() => citySuggestions(query, knownCities), [query, knownCities])
  // "da nang" đã thành "Đà Nẵng" trong gợi ý, nên chỉ mời "Dùng …" khi đó thật sự là nơi chưa có.
  const typed = canonicalCity(query, knownCities)
  const typedKey = cityKey(typed)
  const isNew = typedKey !== '' && !suggestions.some((city) => cityKey(city) === typedKey)

  function toggle(next: boolean) {
    setOpen(next)
    if (!next) setQuery('')
  }

  function choose(city: string) {
    onChange(city)
    toggle(false)
  }

  return (
    <Popover open={open} onOpenChange={toggle}>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-invalid={invalid ? true : undefined}
          // Nhãn của ô là tên nút, nên giá trị đang chọn phải đọc như phần mô tả.
          aria-describedby={valueId}
          className="flex h-10 w-full items-center gap-2 rounded-lg border border-input bg-card px-3 text-left text-base shadow-xs transition-[border-color,box-shadow] duration-150 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive md:text-sm dark:bg-input/30"
        >
          <span id={valueId} className={cn('min-w-0 flex-1 truncate', !value && 'text-muted-foreground')}>
            {value || 'Chọn thành phố'}
          </span>
          <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground/70" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) gap-0 p-0"
        // Điện thoại: đừng bật bàn phím ngay, để thấy và chạm được cả danh sách.
        onOpenAutoFocus={(event) => {
          if (!isDesktop) event.preventDefault()
        }}
      >
        <Command shouldFilter={false} className="bg-transparent">
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Tìm hoặc gõ tên mới"
            aria-label="Tìm thành phố"
            maxLength={PLACE_LIMITS.city}
            autoCapitalize="words"
          />
          <CommandList className="max-h-60 px-1 pb-1">
            <CommandEmpty>Gõ tên thành phố.</CommandEmpty>
            {suggestions.map((city) => (
              <CommandItem key={city} value={city} data-checked={city === value} onSelect={() => choose(city)}>
                <span className="min-w-0 flex-1 truncate text-body">{city}</span>
              </CommandItem>
            ))}
            {isNew && (
              <CommandItem value={`new:${typed}`} onSelect={() => choose(typed)}>
                <PlusIcon />
                <span className="min-w-0 flex-1 truncate text-body">Dùng “{typed}”</span>
              </CommandItem>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
