import { Avatar } from '../atoms/Avatar'

export function AuthorBadge({ author }: { author: { name: string; handle: string } }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar name={author.name} />
      <span className="min-w-0 wrap-anywhere text-base font-semibold text-muted">@{author.handle}</span>
    </span>
  )
}
