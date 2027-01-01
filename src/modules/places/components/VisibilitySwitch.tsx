import { Switch } from 'radix-ui'

export interface VisibilitySwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

/** Công tắc "Hồ sơ công khai". Cả dòng bấm được. */
export function VisibilitySwitch({ checked, onChange, disabled }: VisibilitySwitchProps) {
  return (
    <label className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-xs">
      <span className="min-w-0 flex-1">
        <span className="block text-body leading-snug font-medium">Hồ sơ công khai</span>
        <span className="mt-0.5 block text-small text-muted-foreground">
          {checked
            ? 'Ai cũng thấy tên, ảnh và quán đã ăn không ẩn của bạn.'
            : 'Chỉ người có link xem thấy danh sách của bạn.'}
        </span>
      </span>
      <Switch.Root
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-label="Hồ sơ công khai"
        className="inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-input px-0.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60 data-[state=checked]:bg-primary"
      >
        <Switch.Thumb className="size-5 rounded-full bg-background shadow-sm transition-transform data-[state=checked]:translate-x-5" />
      </Switch.Root>
    </label>
  )
}
