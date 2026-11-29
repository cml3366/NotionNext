import Link from 'next/link'
import { useEffect, useState } from 'react'
import { BookCover, PageMeta } from '@/components/culture/Shell'
import Icon from '@/components/culture/Icon'
import { bookSummaries as books } from '@/lib/culture/books'

export default function Library() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('全部著作')
  const [progress, setProgress] = useState({})
  useEffect(() => {
    const saved = {}
    for (const b of books) {
      try {
        saved[b.slug] = JSON.parse(
          localStorage.getItem(`cw:${b.slug}:progress`) || 'null'
        )
      } catch {}
    }
    setProgress(saved)
  }, [])
  const filtered = books.filter(
    b =>
      (filter === '全部著作' || b.tags.includes(filter)) &&
      (b.title + b.subtitle + b.tags.join('')).includes(query.trim())
  )
  return (
    <div className='cw-wrap cw-section cw-library-page'>
      <PageMeta
        title='电子书房'
        description='陈茂林原创著作：《易量通赋》《盈虚赋》全文免费在线阅读。'
      />
      <div className='cw-library-heading'>
        <div>
          <span className='cw-eyebrow'>THE COLLECTED WORKS · CHEN MAOLIN</span>
          <h1>
            书页之间，
            <br />
            <em>思想自有回响。</em>
          </h1>
          <p>
            从古典走向当代，从历史走向未来。
            <br />
            在这里，完整阅读陈茂林的原创著作。
          </p>
        </div>
        <div className='cw-library-index'>
          <span>开放书房</span>
          <strong>0{books.length}</strong>
          <small>部原创著作 · 全文免费</small>
          <i>READ AT YOUR OWN PACE</i>
        </div>
      </div>
      <div className='cw-library-tools'>
        <div className='cw-filter-pills' role='group' aria-label='著作分类'>
          {['全部著作', '哲学', '国学', '科技', '历史'].map(tag => (
            <button
              key={tag}
              aria-pressed={filter === tag}
              onClick={() => setFilter(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
        <label className='cw-library-search'>
          <Icon name='search' />
          <span className='cw-sr-only'>搜索著作</span>
          <input
            type='search'
            placeholder='搜索书名或主题'
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className='cw-shelf-grid'>
        {filtered.map(book => (
          <article
            className={`cw-edition cw-edition-${book.slug}`}
            key={book.slug}
          >
            <Link
              href={`/books/${book.slug}`}
              className='cw-edition-art'
              aria-label={`查看${book.title}`}
            >
              <span className='cw-edition-number'>VOL. {book.number}</span>
              <span className='cw-edition-status'>
                {book.slug === 'yiliang' ? '新作上线' : '原创著作'}
              </span>
              <div className='cw-edition-orbit' />
              <BookCover book={book} />
              <span className='cw-edition-caption'>{book.en}</span>
            </Link>
            <div className='cw-edition-copy'>
              <span className='cw-eyebrow'>
                {book.category} · {book.edition}
              </span>
              <h2>
                <Link href={`/books/${book.slug}`}>{book.title}</Link>
              </h2>
              <p className='cw-edition-subtitle'>{book.subtitle}</p>
              <p>{book.description}</p>
              <div className='cw-book-facts'>
                <span>约{Math.round(book.characters / 10000)}万字</span>
                <span>{book.chapterCount}个阅读单元</span>
                <span>全文免费</span>
              </div>
              <div className='cw-edition-actions'>
                <Link href={`/books/${book.slug}`} className='cw-text-link'>
                  展开全书目录 <Icon name='arrow' />
                </Link>
                {/^c\d{3}$/.test(progress[book.slug]?.chapter || '') && (
                  <Link
                    className='cw-resume-link'
                    href={`/books/${book.slug}/${progress[book.slug].chapter}`}
                  >
                    继续阅读
                  </Link>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {!filtered.length && (
        <div className='cw-empty'>
          <h2>还没有找到这本书。</h2>
          <p>换一个主题，或浏览全部著作。</p>
          <button
            className='cw-button cw-button-dark'
            onClick={() => {
              setQuery('')
              setFilter('全部著作')
            }}
          >
            查看全部
          </button>
        </div>
      )}
      <section className='cw-reading-promise'>
        <span className='cw-eyebrow'>A QUIET PLACE FOR LONG READING</span>
        <h2>
          不必读得很快，
          <br />
          只愿思考得更深。
        </h2>
        <div>
          <p>
            <Icon name='book' />
            免登录，读完整本书
          </p>
          <p>
            <Icon name='grid' />
            章节目录，随时回到问题
          </p>
          <p>
            <Icon name='user' />
            登录后，可手动同步阅读进度
          </p>
        </div>
        <Link href='/community' className='cw-text-link'>
          把读后的思考带入交流 <Icon name='arrow' />
        </Link>
      </section>
    </div>
  )
}
Library.culture = true
