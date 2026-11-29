import Link from 'next/link'
import { useEffect, useState } from 'react'
import { PageMeta, SectionIntro } from '@/components/culture/Shell'
import { api } from '@/lib/culture/client'
export default function Community() {
  const [posts, setPosts] = useState([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(''),
    [category, setCategory] = useState(''),
    [query, setQuery] = useState('')
  useEffect(() => {
    let live = true
    setLoading(true)
    api('posts?' + new URLSearchParams({ category, search: query }))
      .then(d => {
        if (live) {
          setPosts(d.posts || [])
          setError('')
        }
      })
      .catch(e => {
        if (live) setError(e.message)
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [category, query])
  return (
    <div className='cw-wrap cw-section'>
      <PageMeta title='交流社区' />
      <SectionIntro
        eyebrow='A SPACE FOR CONVERSATION'
        title='让思想，在交流中生长。'
        description='分享读书体会、提出研究问题，与同样热爱文化的人相遇。'
      >
        <Link href='/community/new' className='cw-button cw-button-dark'>
          写一篇分享
        </Link>
      </SectionIntro>
      <div className='cw-community-layout'>
        <div>
          <div className='cw-explore-bar'>
            <label>
              <span className='cw-sr-only'>社区分区</span>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                aria-label='社区分区'
              >
                <option value=''>全部交流</option>{' '}
                {[
                  '读书交流',
                  '哲学思辨',
                  '国学研读',
                  '科技文化',
                  '心性修养',
                  '意见与更正'
                ].map(s => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className='cw-search-label'>
              <span className='cw-sr-only'>搜索帖子</span>
              <input
                type='search'
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder='搜索公开帖子'
              />
            </label>
          </div>
          {error ? (
            <div className='cw-notice cw-error' role='alert'>
              {error}
            </div>
          ) : loading ? (
            <p role='status'>正在加载交流内容…</p>
          ) : posts.length ? (
            posts.map(p => (
              <Link
                key={p.id}
                href={`/community/${p.id}`}
                className='cw-forum-card'
              >
                <div className='cw-forum-meta'>
                  <span>{p.category}</span>
                  <span>{p.username}</span>
                </div>
                <h2>{p.title}</h2>
                <p>{p.body.slice(0, 140)}</p>
                <div className='cw-forum-meta'>
                  <span>
                    {new Date(p.created_at).toLocaleDateString('zh-CN')}
                  </span>
                  <span>{p.reply_count} 条回复</span>
                </div>
              </Link>
            ))
          ) : (
            <div className='cw-empty'>
              <span className='cw-empty-symbol'>谈</span>
              <p>
                这里等待第一段思考。你最近在读什么？欢迎从一篇读书分享开始。
              </p>
              <Link href='/community/new' className='cw-text-link'>
                开始分享
              </Link>
            </div>
          )}
        </div>
        <aside className='cw-community-sidebar'>
          <div className='cw-panel'>
            <span className='cw-eyebrow'>COMMUNITY NOTES</span>
            <h2>有观点，也有分寸。</h2>
            <p>尊重不同的经验，给观点留下证据，为交流保留善意。</p>
            <p>发帖与回复审核后公开。请勿发布他人隐私、广告或无授权全文。</p>
            <Link href='/policies' className='cw-text-link'>
              阅读社区说明
            </Link>
          </div>
          <div className='cw-panel'>
            <h2>本期共读</h2>
            <p>《盈虚赋》：周期、制度与社会变化。</p>
            <Link href='/books/yingxu' className='cw-text-link'>
              免费阅读全书
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
Community.culture = true
