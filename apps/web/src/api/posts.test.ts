import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { afterEach, describe, expect, it } from 'vitest'
import { client } from './client'
import { addComment, createPost, getPost, listComments, listPosts, listTags, setLike, thumbnailSrc } from './posts'

const realAdapter = client.defaults.adapter

function fakeServer(data: unknown = {}) {
  const requests: InternalAxiosRequestConfig[] = []
  const adapter: AxiosAdapter = async (config) => {
    requests.push(config)
    return { data, status: 200, statusText: 'OK', headers: {}, config }
  }
  client.defaults.adapter = adapter
  return requests
}

describe('posts api', () => {
  afterEach(() => {
    client.defaults.adapter = realAdapter
  })

  it('repeats the tag parameter and leaves out an empty search', async () => {
    const requests = fakeServer()

    await listPosts({ q: '', tags: ['a', 'b'], sort: 'popular', page: 2 })

    expect(client.getUri(requests[0])).toBe('/api/posts?tag=a&tag=b&sort=popular&page=2')
  })

  it('reads a post, its comments and the tags', async () => {
    const requests = fakeServer({ data: [{ name: 'React', count: 1 }] })

    await getPost('1')
    await listComments('1', 2)
    const tags = await listTags()

    expect(requests.map((r) => client.getUri(r))).toEqual([
      '/api/posts/1',
      '/api/posts/1/comments?page=2',
      '/api/tags',
    ])
    expect(tags).toEqual([{ name: 'React', count: 1 }])
  })

  it('likes, unlikes and comments', async () => {
    const requests = fakeServer()

    await setLike('1', true)
    await setLike('1', false)
    await addComment('1', 'oi', '9')

    expect(requests.map((r) => [r.method, r.url])).toEqual([
      ['put', '/posts/1/likes/me'],
      ['delete', '/posts/1/likes/me'],
      ['post', '/posts/1/comments'],
    ])
    expect(JSON.parse(requests[2].data)).toEqual({ body: 'oi', parentId: '9' })
  })

  it('sends a new post as a form, one field per tag', async () => {
    const requests = fakeServer()
    const thumbnail = new File(['x'], 'a.png', { type: 'image/png' })

    await createPost({ title: 't', description: 'd', code: '', tags: ['a', 'b'], thumbnail })

    const form = requests[0].data as FormData
    expect(form.getAll('tags')).toEqual(['a', 'b'])
    expect(form.get('title')).toBe('t')
    expect(form.has('code')).toBe(false)
    expect((form.get('thumbnail') as File).name).toBe('a.png')
  })

  it('points the thumbnail at the proxied API', () => {
    expect(thumbnailSrc({ thumbnailUrl: '/posts/1/thumbnail' })).toBe('/api/posts/1/thumbnail')
    expect(thumbnailSrc({ thumbnailUrl: null })).toBeNull()
  })
})
