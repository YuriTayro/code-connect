import { Link } from 'react-router'
import { thumbnailSrc, type PostSummary } from '../../api/posts'
import { PostThumbnail } from '../atoms/PostThumbnail'
import { Tag } from '../atoms/Tag'
import { AuthorBadge } from '../molecules/AuthorBadge'
import { PostActions } from '../molecules/PostActions'

type PostCardProps = {
  post: PostSummary
  /** `full` é o cabeçalho da página do post. */
  size?: 'card' | 'full'
  onLike: () => void
  onShare: () => void
}

export function PostCard({ post, size = 'card', onLike, onShare }: PostCardProps) {
  const full = size === 'full'
  const href = `/posts/${post.id}`
  const Title = full ? 'h1' : 'h2'

  return (
    <article className="flex h-full min-w-0 flex-col">
      <div className={`rounded-t-lg bg-field py-6 ${full ? 'px-4' : 'px-6'}`}>
        <PostThumbnail src={thumbnailSrc(post)} alt={`Capa de ${post.title}`} size={size} />
      </div>
      <div className="flex flex-1 flex-col gap-4 rounded-b-lg bg-surface p-4">
        <div className="flex flex-col gap-2 break-words text-ink-soft">
          <Title className={`font-semibold ${full ? 'text-xl' : 'text-lg'}`}>
            {full ? (
              post.title
            ) : (
              <Link
                to={href}
                className="rounded hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
              >
                {post.title}
              </Link>
            )}
          </Title>
          <p className={`text-base ${full ? 'whitespace-pre-line' : 'line-clamp-3'}`}>{post.description}</p>
        </div>
        {post.tags.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <li key={tag} className="min-w-0">
                <Tag>{tag}</Tag>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-4">
          <PostActions
            likesCount={post.likesCount}
            commentsCount={post.commentsCount}
            liked={post.likedByMe}
            onLike={onLike}
            onShare={onShare}
            commentsHref={`${href}#comentarios`}
          />
          <AuthorBadge author={post.author} />
        </div>
      </div>
    </article>
  )
}
