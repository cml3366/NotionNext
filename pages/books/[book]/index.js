import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BookCover, PageMeta } from '@/components/culture/Shell'
import Icon from '@/components/culture/Icon'
import { books, getBook } from '@/lib/culture/books'

export default function Book({ book }) {
  const [resume, setResume] = useState(null)
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    setResume(null)
    setQuery('')
    try {
      const saved = JSON.parse(
        localStorage.getItem(`cw:${book.slug}:progress`) || 'null'
      )
      if (book.chapters.some(c => c.id === saved?.chapter))
        setResume(saved.chapter)
    } catch {}
  }, [book.slug])
  const filtered = book.chapters.filter(c =>
    (c.title + c.volume).includes(query.trim())
  )
  const other = books.find(b => b.slug !== book.slug)
  return (
    <>
      <PageMeta
        title={book.title}
        description={`陈茂林《${book.title}》全文免费在线阅读。${book.description}`}
      />
      <section className={`cw-book-masthead cw-masthead-${book.slug}`}>
        <div className='cw-wrap'>
          <nav className='cw-breadcrumb' aria-label='位置'>
            <Link href='/library'>电子书房</Link>
            <span>/</span>
            <span>{book.title}</span>
          </nav>
          <div className='cw-book-masthead-grid'>
            <div className='cw-masthead-art'>
              <div className='cw-edition-orbit' />
              <BookCover book={book} />
              <span className='cw-edition-caption'>
                CHEN MAOLIN · VOL. {book.number}
              </span>
            </div>
            <div className='cw-masthead-copy'>
              <span className='cw-eyebrow'>{book.en} · ORIGINAL WORKS</span>
              <div className='cw-book-labels'>
                <span className='cw-badge'>全文免费</span>
                <span>{book.edition}</span>
              </div>
              <h1>{book.title}</h1>
              <p className='cw-masthead-subtitle'>{book.subtitle}</p>
              <p>{book.description}</p>
              <div className='cw-book-facts'>
                <span>约{Math.round(book.characters / 10000)}万字</span>
                <span>八卷正文</span>
                <span>{book.chapters.length}个阅读单元</span>
              </div>
              <div className='cw-button-row'>
                <Link
                  className='cw-button cw-button-dark'
                  href={`/books/${book.slug}/${resume || 'c001'}`}
                >
                  {resume ? '继续上次阅读' : '开始免费阅读'}{' '}
                  <Icon name='arrow' />
                </Link>
                <a href='#book-contents' className='cw-text-link'>
                  浏览目录 ↓
                </a>
              </div>
              <p className='cw-fineprint'>
                陈茂林 著 · 免登录阅读 · 支持夜间模式、书签与字号调整
              </p>
            </div>
          </div>
          {book.notice && (
            <div className='cw-edition-note'>
              <span>版本说明</span>
              <p>{book.notice}</p>
            </div>
          )}
        </div>
      </section>
      <section
        id='book-contents'
        className='cw-wrap cw-section cw-contents-section'
      >
        <div className='cw-section-heading'>
          <div>
            <span className='cw-eyebrow'>A MAP OF THE BOOK</span>
            <h2>循着目录，展开阅读。</h2>
          </div>
          <span className='cw-result-count'>
            {book.volumes.length}个篇卷 · {book.chapters.length}个阅读单元
          </span>
        </div>
        <div className='cw-contents-tools'>
          <label className='cw-library-search'>
            <Icon name='search' />
            <span className='cw-sr-only'>搜索全书目录</span>
            <input
              type='search'
              placeholder='搜索篇卷、章节或关键词'
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </label>
          <button
            className='cw-plain-button'
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? '收起全部' : '展开全部'}
          </button>
        </div>
        <div className='cw-volume-grid'>
          {book.volumes.map((volume, index) => {
            const chapters = filtered.filter(c => c.volume === volume)
            return (
              chapters.length > 0 && (
                <details
                  key={`${volume}-${expanded}-${!!query}`}
                  className='cw-volume-card'
                  open={expanded || !!query || index === 0}
                >
                  <summary>
                    <span className='cw-volume-no'>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span>
                      <strong>{volume}</strong>
                      <small>{chapters.length}个阅读单元</small>
                    </span>
                    <span className='cw-volume-plus' aria-hidden='true'>
                      ＋
                    </span>
                  </summary>
                  <div>
                    {chapters.map(chapter => (
                      <Link
                        key={chapter.id}
                        href={`/books/${book.slug}/${chapter.id}`}
                      >
                        <span>{chapter.title}</span>
                        <small>
                          {chapter.characters
                            ? `${Math.max(1, Math.ceil(chapter.characters / 500))} 分钟`
                            : '卷首'}
                        </small>
                      </Link>
                    ))}
                  </div>
                </details>
              )
            )
          })}
        </div>
        {!filtered.length && (
          <p className='cw-empty' role='status'>
            没有匹配的章节，请换一个关键词。
          </p>
        )}
      </section>
      <section className='cw-next-book cw-wrap'>
        <span className='cw-eyebrow'>KEEP THE CONVERSATION GOING</span>
        <h2>
          合上一页，
          <br />
          再打开另一种视角。
        </h2>
        <div>
          <Link
            href={`/books/${other.slug}`}
            className='cw-button cw-button-dark'
          >
            阅读《{other.title}》 <Icon name='arrow' />
          </Link>
          <Link href='/community' className='cw-text-link'>
            交流读后思考
          </Link>
        </div>
      </section>
    </>
  )
}
Book.culture = true
export function getStaticPaths() {
  return {
    paths: books.map(b => ({ params: { book: b.slug } })),
    fallback: false
  }
}
export function getStaticProps({ params }) {
  const book = getBook(params.book)
  return book ? { props: { book } } : { notFound: true }
}
