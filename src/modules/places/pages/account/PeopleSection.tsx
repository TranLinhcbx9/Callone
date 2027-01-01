import { ProfileAvatar } from '@/modules/places/components/ProfileAvatar'
import { useAccountId, usePublicProfiles } from '@/modules/places/hooks/useAccount'
import { placesPaths } from '@/modules/places/paths'
import { ListGroup, ListRow } from '@/shared/ui/ListRow'
import { Section } from '@/shared/ui/Section'
import { Badge } from '@/shared/ui/badge'

/** Phần "Mọi người": hồ sơ công khai. Không ai công khai thì ẩn cả phần. */
export function PeopleSection() {
  const accountId = useAccountId()
  const profiles = usePublicProfiles()

  if (!profiles.data) {
    // Không thêm nút thử lại: React Query tự hỏi lại khi có mạng, trang đã có nút cho phần danh sách.
    return profiles.isError ? (
      <Section title="Mọi người">
        <p className="px-1 text-small text-muted-foreground">Chưa tải được hồ sơ của mọi người.</p>
      </Section>
    ) : null
  }
  if (profiles.data.length === 0) return null

  return (
    <Section title="Mọi người" count={profiles.data.length}>
      <ListGroup>
        {profiles.data.map((person) => (
          <ListRow
            key={person.userId}
            href={placesPaths.profile(person.userId)}
            leading={<ProfileAvatar name={person.name} avatarUrl={person.avatarUrl} />}
            title={
              <span className="flex items-center gap-2">
                <span className="truncate">{person.name}</span>
                {person.userId === accountId && <Badge variant="secondary">Bạn</Badge>}
              </span>
            }
            subtitle={
              <>
                <span className="tnum">{person.placeCount} quán</span>
                {person.cities.length > 0 && ` · ${person.cities.join(', ')}`}
              </>
            }
            chevron
          />
        ))}
      </ListGroup>
    </Section>
  )
}
