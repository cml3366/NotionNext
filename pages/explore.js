import { useMemo, useState } from 'react'
import Link from 'next/link'
import { PageMeta, SectionIntro, PostList } from '@/components/culture/Shell'
import { topics, publicPosts } from '@/lib/culture/catalog'
import { fetchGlobalAllData } from '@/lib/db/SiteDataApi'
export default function Explore({
  posts = [],
  selectedTopic = null,
  notesOnly = false
}) {
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(18)
  const topic = topics.find(t => t.slug === selectedTopic)
  const filtered = useMemo(
    () =>
      posts.filter(
        p =>
          (!topic || topic.categories.includes(p.category)) &&
          (!notesOnly || /读书|研读|笔记|札记/.test(p.title)) &&
          `${p.title} ${p.summary} ${p.category}`
            .toLowerCase()
            .includes(query.trim().toLowerCase())
      ),
    [posts, topic, notesOnly, query]
  )
  return (
    <div className='cw-wrap cw-section'>
      <PageMeta
        title={topic?.title || (notesOnly ? '读书札记' : '思想与研究')}
      />
      <SectionIntro
        eyebrow={topic?.en || 'IDEAS IN CONVERSATION'}
        title={
          topic?.title ||
          (notesOnly ? '每一次阅读，都是一次相遇。' : '让思想，参与现实。')
        }
        description={
          topic?.description || '在经典与现实之间，展开持续的阅读、研究与思考。'
        }
      />
      <div className='cw-explore-bar'>
        <nav aria-label='研究专题'>
          <Link
            href='/explore'
            aria-current={!topic && !notesOnly ? 'page' : undefined}
          >
            全部
          </Link>
          {topics.map(t => (
            <Link
              key={t.slug}
              href={`/topics/${t.slug}`}
              aria-current={t.slug === selectedTopic ? 'page' : undefined}
            >
              {t.title}
            </Link>
          ))}
        </nav>
        <label className='cw-search-label'>
          <span className='cw-sr-only'>搜索文章</span>
          <input
            type='search'
            value={query}
            placeholder='搜索文章、书名或主题'
            onChange={e => {
              setQuery(e.target.value)
              setLimit(18)
            }}
          />
        </label>
      </div>
      <p className='cw-result-count'>{filtered.length} 篇文章</p>
      <PostList posts={filtered.slice(0, limit)} />
      {filtered.length > limit && (
        <div className='cw-load-more'>
          <button
            className='cw-button cw-button-dark'
            onClick={() => setLimit(limit + 18)}
          >
            继续浏览
          </button>
        </div>
      )}
    </div>
  )
}
Explore.culture = true
export async function getStaticProps({ locale }) {
  const data = await fetchGlobalAllData({ from: 'culture-explore', locale })
  return { props: { posts: publicPosts(data) }, revalidate: 300 }
}
