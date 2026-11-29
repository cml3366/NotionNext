import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import { PageMeta } from '@/components/culture/Shell'
import { api } from '@/lib/culture/client'
import { manifest, readChapter } from '@/lib/culture/books.server'

function ReadBlock({ block, query }) {
  // All HTML was generated from escaped DOCX text by the converter. Search uses
  // DOM text nodes so it cannot alter tags, attributes, links or author wording.
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.innerHTML = block.html
    if (!query.trim()) return
    const nodes = []
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) nodes.push(walker.currentNode)
    const needle = query.trim().toLocaleLowerCase()
    for (const node of nodes) {
      const text = node.textContent
      const lowered = text.toLocaleLowerCase()
      let offset = 0
      let at = lowered.indexOf(needle)
      if (at < 0) continue
      const fragment = document.createDocumentFragment()
      while (at >= 0) {
        fragment.append(document.createTextNode(text.slice(offset, at)))
        const mark = document.createElement('mark')
        mark.className = 'cw-book-mark'
        mark.textContent = text.slice(at, at + needle.length)
        fragment.append(mark)
        offset = at + needle.length
        at = lowered.indexOf(needle, offset)
      }
      fragment.append(document.createTextNode(text.slice(offset)))
      node.replaceWith(fragment)
    }
  }, [block.html, query])
  const Tag =
    block.type === 'h3'
      ? 'h3'
      : block.type === 'table' || block.type === 'note'
        ? 'div'
        : 'p'
  return (
    <Tag
      ref={ref}
      id={block.id}
      className={
        block.className || (block.type === 'note' ? 'book-note' : undefined)
      }
      dangerouslySetInnerHTML={{ __html: block.html }}
    />
  )
}

export default function Reader({ chapter, book }) {
  const router = useRouter()
  const [size, setSize] = useState(20)
  const [night, setNight] = useState(false)
  const [tocOpen, setTocOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [find, setFind] = useState('')
  const [matches, setMatches] = useState(0)
  const [bookmarks, setBookmarks] = useState([])
  const [message, setMessage] = useState('')
  const [progress, setProgress] = useState(0)
  const index = book.chapters.findIndex(c => c.id === chapter.id)
  const previous = book.chapters[index - 1],
    next = book.chapters[index + 1]
  const marked = bookmarks.includes(chapter.id)
  useEffect(() => {
    const timer = setTimeout(
      () =>
        setMatches(document.querySelectorAll('.cw-reader-article mark').length),
      0
    )
    return () => clearTimeout(timer)
  }, [find, chapter.id])
  useEffect(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem('cw:yingxu:prefs') || '{}')
      setSize(Math.min(28, Math.max(16, prefs.size || 20)))
      setNight(!!prefs.night)
      setBookmarks(
        JSON.parse(localStorage.getItem('cw:yingxu:bookmarks') || '[]')
      )
    } catch {}
  }, [])
  useEffect(() => {
    let saved = null
    try {
      saved = JSON.parse(localStorage.getItem('cw:yingxu:progress') || 'null')
    } catch {}
    const timer = setTimeout(() => {
      if (saved?.chapter === chapter.id && !window.location.hash)
        window.scrollTo(0, Math.max(0, saved.scroll || 0))
    }, 180)
    if (router.query.cloud === '1') {
      api('reading/yingxu')
        .then(saved => {
          if (saved.chapter === chapter.id)
            window.scrollTo(0, Math.max(0, saved.scroll || 0))
        })
        .catch(() => setMessage('云端进度暂时未能读取，可以继续正常阅读。'))
    }
    const onScroll = () => {
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      )
      const ratio = window.scrollY / max
      setProgress(Math.min(100, Math.max(0, ratio * 100)))
      try {
        localStorage.setItem(
          'cw:yingxu:progress',
          JSON.stringify({
            chapter: chapter.id,
            scroll: window.scrollY,
            ratio,
            updatedAt: new Date().toISOString()
          })
        )
      } catch {}
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    setFind('')
    setMessage('')
    setTocOpen(false)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [chapter.id])
  function savePrefs(newSize, newNight) {
    setSize(newSize)
    setNight(newNight)
    try {
      localStorage.setItem(
        'cw:yingxu:prefs',
        JSON.stringify({ size: newSize, night: newNight })
      )
    } catch {}
  }
  function toggleBookmark() {
    const updated = marked
      ? bookmarks.filter(x => x !== chapter.id)
      : [...bookmarks, chapter.id]
    setBookmarks(updated)
    try {
      localStorage.setItem('cw:yingxu:bookmarks', JSON.stringify(updated))
      setMessage(marked ? '已移除本机书签。' : '已加入本机书签。')
    } catch {
      setMessage('浏览器未允许保存书签。')
    }
  }
  async function sync() {
    try {
      await api('reading/yingxu', {
        method: 'PUT',
        body: JSON.stringify({
          chapter: chapter.id,
          scroll: Math.round(window.scrollY),
          ratio: progress / 100
        })
      })
      setMessage('当前进度已同步到个人空间。')
    } catch (e) {
      setMessage(
        e.status === 401
          ? '登录统一账号后可同步进度；本机阅读不受影响。'
          : e.message
      )
    }
  }
  function clearLocal() {
    if (!window.confirm('清除当前浏览器中的《盈虚赋》进度、书签和阅读偏好？'))
      return
    for (const key of ['progress', 'bookmarks', 'prefs'])
      localStorage.removeItem('cw:yingxu:' + key)
    setBookmarks([])
    setMessage('已清除本机阅读记录。')
    savePrefs(20, false)
  }
  return (
    <div className={`cw-reader ${night ? 'cw-reader-night' : ''}`}>
      <PageMeta title={`${chapter.title} · 盈虚赋`} />
      <div className='cw-reading-progress' style={{ width: progress + '%' }} />
      <div className='cw-reader-toolbar'>
        <Link href='/books/yingxu'>盈虚赋</Link>
        <div className='cw-reader-controls'>
          <button onClick={() => setTocOpen(!tocOpen)} aria-expanded={tocOpen}>
            目录
          </button>
          <button
            aria-label='减小字号'
            disabled={size <= 16}
            onClick={() => savePrefs(Math.max(16, size - 2), night)}
          >
            A−
          </button>
          <button
            aria-label='增大字号'
            disabled={size >= 28}
            onClick={() => savePrefs(Math.min(28, size + 2), night)}
          >
            A＋
          </button>
          <button onClick={() => savePrefs(size, !night)}>
            {night ? '日间' : '夜间'}
          </button>
          <button aria-pressed={marked} onClick={toggleBookmark}>
            {marked ? '已加书签' : '加书签'}
          </button>
          <button onClick={sync}>同步进度</button>
        </div>
      </div>
      <div className='cw-reader-layout'>
        <aside
          className={`cw-reader-toc ${tocOpen ? 'cw-reader-toc-open' : ''}`}
          aria-label='全书目录'
        >
          <label>
            <span className='cw-sr-only'>搜索目录</span>
            <input
              type='search'
              placeholder='搜索目录'
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </label>
          <label>
            <span className='cw-sr-only'>查找本章内容</span>
            <input
              type='search'
              placeholder='查找本章文字'
              value={find}
              onChange={e => setFind(e.target.value)}
            />
          </label>
          {find && <p>{matches} 处匹配</p>}
          {bookmarks.length > 0 && (
            <details>
              <summary>我的本机书签（{bookmarks.length}）</summary>
              {book.chapters
                .filter(c => bookmarks.includes(c.id))
                .map(c => (
                  <Link key={c.id} href={`/books/yingxu/${c.id}`}>
                    {c.title}
                  </Link>
                ))}
            </details>
          )}
          {book.volumes.map(volume => {
            const chapters = book.chapters.filter(
              c => c.volume === volume && (!search || c.title.includes(search))
            )
            return chapters.length ? (
              <details
                key={volume}
                open={search ? true : chapter.volume === volume}
              >
                <summary>{volume}</summary>
                {chapters.map(c => (
                  <Link
                    key={c.id}
                    href={`/books/yingxu/${c.id}`}
                    aria-current={c.id === chapter.id ? 'page' : undefined}
                  >
                    {c.title}
                  </Link>
                ))}
              </details>
            ) : null
          })}
          <button className='cw-plain-button' onClick={clearLocal}>
            清除本机阅读记录
          </button>
        </aside>
        <div className='cw-reader-article-wrap'>
          <article className='cw-reader-article' style={{ fontSize: size }}>
            <span className='cw-eyebrow'>{chapter.volume}</span>
            <h1>{chapter.title}</h1>
            <div className='cw-reader-meta'>
              陈茂林 著 · 全文免费 · 阅读单元 {index + 1} /{' '}
              {book.chapters.length}
            </div>
            {chapter.blocks.map((block, i) => (
              <ReadBlock
                key={chapter.id + '-' + i}
                block={block}
                query={find}
              />
            ))}
          </article>
          {message && (
            <p className='cw-reader-message' role='status'>
              {message}
            </p>
          )}
          <nav className='cw-reader-chapter-nav' aria-label='章节翻页'>
            {previous && (
              <Link href={`/books/yingxu/${previous.id}`}>
                <small>上一单元</small>
                {previous.title}
              </Link>
            )}
            {next ? (
              <Link href={`/books/yingxu/${next.id}`}>
                <small>下一单元</small>
                {next.title}
              </Link>
            ) : (
              <Link href='/books/yingxu'>
                <small>全书阅读结束</small>返回目录
              </Link>
            )}
          </nav>
        </div>
      </div>
    </div>
  )
}
Reader.culture = true
export function getStaticPaths() {
  return {
    paths: manifest.chapters.map(c => ({ params: { chapter: c.id } })),
    fallback: false
  }
}
export function getStaticProps({ params }) {
  const chapter = readChapter(params.chapter)
  if (chapter)
    chapter.blocks = chapter.blocks.map(({ text, ...block }) => block)
  return chapter ? { props: { chapter, book: manifest } } : { notFound: true }
}
