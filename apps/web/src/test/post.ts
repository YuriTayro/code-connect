import type { PostDetail } from '../api/posts'

export function aPost(overrides: Partial<PostDetail> = {}): PostDetail {
  return {
    id: '1',
    title: 'Formulário acessível',
    description: 'Um formulário de login.',
    tags: ['React'],
    thumbnailUrl: null,
    likesCount: 3,
    commentsCount: 2,
    likedByMe: false,
    author: { name: 'Ana Souza', handle: 'ana.souza' },
    createdAt: '2026-12-22T00:00:00.000Z',
    code: null,
    ...overrides,
  }
}
