export const topics = [
  {
    slug: 'philosophy',
    title: '东西方哲学',
    en: 'PHILOSOPHY',
    description: '从经典命题出发，让思想参与现实。',
    categories: ['中国哲学', '西方哲学', '政治哲学', '经济思想'],
    symbol: '思'
  },
  {
    slug: 'classics',
    title: '国学与传统',
    en: 'CHINESE CLASSICS',
    description: '回到经史子集，重读古人的问题与回答。',
    categories: ['文化与国学', '历史与社会'],
    symbol: '典'
  },
  {
    slug: 'technology',
    title: 'AI 与科技文化',
    en: 'CULTURE & TECHNOLOGY',
    description: '观察技术变迁，讨论人的位置与文明的尺度。',
    categories: ['量子文化', '技术分享'],
    symbol: '新'
  },
  {
    slug: 'cultivation',
    title: '心性与修养',
    en: 'INNER CULTIVATION',
    description: '在阅读、反思与日常实践中，安顿身心。',
    categories: ['知行合一', '心情随笔'],
    symbol: '心'
  }
]

export const productTemplates = [
  {
    id: 'cultural-objects',
    name: '文化器物',
    category: 'OBJECTS',
    description: '将传统纹样与当代设计，带入日常。',
    mark: '物'
  },
  {
    id: 'art-and-life',
    name: '艺术生活',
    category: 'ART & LIVING',
    description: '收藏生活中的审美，也收藏思想的温度。',
    mark: '艺'
  },
  {
    id: 'digital-editions',
    name: '数字作品',
    category: 'DIGITAL EDITIONS',
    description: '原创文字、艺术与数字媒介的相遇。',
    mark: '文'
  }
]

export function postHref(post) {
  const path = post.href || post.slug || ''
  if (/^https?:\/\//.test(path)) return path
  return '/' + path.replace(/^\/+/, '')
}

export function publicPosts(data) {
  return (data.allPages || data.posts || [])
    .filter(p => p.type === 'Post' && p.status === 'Published')
    .map(p => ({
      id: p.id,
      title: p.title || '',
      summary: p.summary || '',
      category: p.category || '',
      href: postHref(p),
      date: p.publishDay || p.date?.start || '',
      tags: p.tags || []
    }))
}
