import { NEW_PER_DAY, type NewPerDay, type Settings } from '@/modules/english/domain/types'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Field } from '@/shared/ui/Field'
import { ResponsiveDialog } from '@/shared/ui/ResponsiveDialog'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'

export interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  settings: Settings
  /** Tiến độ đang được lưu vào tài khoản. */
  owned: boolean
  onChange: (patch: Partial<Settings>) => void
}

export function SettingsDialog({ open, onOpenChange, settings, owned, onChange }: SettingsDialogProps) {
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Cài đặt học"
      description={owned ? 'Tiến độ được lưu vào tài khoản của bạn.' : 'Chưa đăng nhập nên tiến độ không được lưu.'}
      size="sm"
      initialFocus="content"
      footer={<Button onClick={() => onOpenChange(false)}>Xong</Button>}
    >
      <div className="flex flex-col gap-5 pb-2">
        <Field label="Từ mới mỗi ngày">
          <SegmentedControl
            ariaLabel="Từ mới mỗi ngày"
            value={String(settings.newPerDay)}
            onValueChange={(value) => onChange({ newPerDay: Number(value) as NewPerDay })}
            options={NEW_PER_DAY.map((count) => ({ value: String(count), label: String(count) }))}
          />
        </Field>
        <label className="flex min-h-10 items-center gap-3 text-body">
          <Checkbox checked={settings.autoSpeak} onCheckedChange={(checked) => onChange({ autoSpeak: checked === true })} />
          Đọc to khi hiện từ
        </label>
      </div>
    </ResponsiveDialog>
  )
}
