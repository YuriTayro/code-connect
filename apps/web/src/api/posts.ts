import { client } from './client'

export type Author = { name: string; handle: string }

export type PostSummary = {
  id: string
  title: string
  description: string
  tags: string[]
  /** Relativo à API: use `thumbnailSrc` no `<img>`. */
  thumbnailUrl: string | null
  likesCount: number
  commentsCount: number
  likedByMe: boolean
  author: Author
  createdAt: string
}

export type PostDetail = PostSummary & { code: string | null }

export type Paginated<T> = {
  data: T[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}

export type Comment = { id: string; body: string; createdAt: string; author: Author; replies: Comment[] }

export type TagCount = { name: string; count: number }

export type Sort = 'recent' | 'popular'

export type NewPost = {
  title: string
  description: string
  code?: string
  tags: string[]
  thumbnail?: File
}

export async function listPosts({ q, tags, sort, page }: { q?: string; tags?: string[]; sort: Sort; page: number }) {
  const { data } = await client.get<Paginated<PostSummary>>('/posts', {
    params: { q: q || undefined, tag: tags, sort, page },
  })
  return data
}

export async function getPost(id: string) {
  const { data } = await client.get<PostDetail>(`/posts/${encodeURIComponent(id)}`)
  return data
}

export async function listTags() {
  const { data } = await client.get<{ data: TagCount[] }>('/tags')
  return data.data
}

export async function setLike(id: string, liked: boolean) {
  const url = `/posts/${id}/likes/me`
  await (liked ? client.put(url) : client.delete(url))
}

export async function listComments(id: string, page: number) {
  const { data } = await client.get<Paginated<Comment>>(`/posts/${encodeURIComponent(id)}/comments`, {
    params: { page },
  })
  return data
}

export async function addComment(id: string, body: string, parentId?: string) {
  const { data } = await client.post<Comment>(`/posts/${id}/comments`, { body, parentId })
  return data
}

export async function createPost({ title, description, code, tags, thumbnail }: NewPost) {
  const form = new FormData()
  form.append('title', title)
  form.append('description', description)
  if (code) form.append('code', code)
  for (const tag of tags) form.append('tags', tag)
  if (thumbnail) form.append('thumbnail', thumbnail)
  const { data } = await client.post<PostDetail>('/posts', form, { timeout: 60_000 })
  return data
}

export function thumbnailSrc({ thumbnailUrl }: Pick<PostSummary, 'thumbnailUrl'>) {
  return thumbnailUrl && `${client.defaults.baseURL}${thumbnailUrl}`
}
