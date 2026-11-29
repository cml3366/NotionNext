import Link from 'next/link'
import { BookCover, PageMeta, PostList } from './Shell'
import { topics } from '@/lib/culture/catalog'
import { bookSummaries as books } from '@/lib/culture/books'
import Icon from './Icon'

export default function Home({ posts = [] }) {
  return (
    <>
      <PageMeta />
      <section className='cw-hero'>
        <div className='cw-hero-grid' />
        <div className='cw-wrap cw-hero-inner'>
          <div className='cw-hero-copy'>
            <span className='cw-eyebrow'>
              CLASSICAL WISDOM. CONTEMPORARY QUESTIONS.
            </span>
            <p className='cw-hero-kicker'>陈茂林 · 思想与作品</p>
            <h1>
              以思想，
              <br />
              照见<span>时代。</span>
            </h1>
            <p className='cw-hero-description'>
              在古典与未来之间，寻找当下的尺度。
              <br />
              从东西方哲学、国学与科技文化，走向日常的理解与实践。
            </p>
            <div className='cw-button-row'>
              <Link href='/books/yiliang' className='cw-button cw-button-jade'>
                新作《易量通赋》
              </Link>
              <Link href='/explore' className='cw-button cw-button-outline'>
                探索思想与笔记
              </Link>
            </div>
            <div className='cw-hero-note'>
              <span className='cw-line-dot' />
              《易量通赋》《盈虚赋》 · 两部原创著作全文免费
            </div>
          </div>
          <div className='cw-hero-art'>
            <div className='cw-orbit cw-orbit-one' />
            <div className='cw-orbit cw-orbit-two' />
            <div className='cw-orbit-core' />
            <div className='cw-hero-book'>
              <BookCover book={books[0]} />
            </div>
            <span className='cw-art-caption'>
              通其意而存其别。<small>《易量通赋》 · 通而不附</small>
            </span>
            <span className='cw-art-coordinate'>
              YI / QUANTUM
              <br />
              DIALOGUE & DISTINCTION
            </span>
          </div>
        </div>
        <div className='cw-hero-bottom cw-wrap'>
          <span>文化 · 哲学 · 科技 · 生活</span>
          <span>让阅读成为一种生活方式</span>
        </div>
      </section>
      <section className='cw-wrap cw-section'>
        <div className='cw-section-heading'>
          <div>
            <span className='cw-eyebrow'>FIELDS OF THOUGHT</span>
            <h2>循着问题，走进思想。</h2>
          </div>
          <Link href='/explore' className='cw-text-link'>
            全部研究与文章
          </Link>
        </div>
        <div className='cw-topic-grid'>
          {topics.map((topic, index) => (
            <Link
              href={`/topics/${topic.slug}`}
              key={topic.slug}
              className={`cw-topic cw-topic-${index}`}
            >
              <span className='cw-eyebrow'>{topic.en}</span>
              <span className='cw-topic-symbol' aria-hidden='true'>
                {topic.symbol}
              </span>
              <div>
                <h3>{topic.title}</h3>
                <p>{topic.description}</p>
              </div>
              <span className='cw-topic-link'>进入专题</span>
            </Link>
          ))}
        </div>
      </section>
      <section className='cw-selected-works cw-wrap cw-section'>
        <div className='cw-section-heading'>
          <div>
            <span className='cw-eyebrow'>TWO BOOKS. AN OPEN CONVERSATION.</span>
            <h2>
              向历史追问，
              <br />
              与未来对话。
            </h2>
          </div>
          <Link href='/library' className='cw-text-link'>
            走进电子书房 <Icon name='arrow' />
          </Link>
        </div>
        <div className='cw-home-works'>
          {books.map(book => (
            <Link
              href={`/books/${book.slug}`}
              className={`cw-home-work cw-home-work-${book.slug}`}
              key={book.slug}
            >
              <span className='cw-work-number'>
                0{book.number === '02' ? 2 : 1} / ORIGINAL WORKS
              </span>
              <div className='cw-home-work-cover'>
                <BookCover book={book} />
              </div>
              <div className='cw-home-work-copy'>
                <span className='cw-eyebrow'>{book.category} · 全文免费</span>
                <h3>{book.title}</h3>
                <p>{book.subtitle}</p>
                <span>
                  约{Math.round(book.characters / 10000)}万字 ·{' '}
                  {book.chapterCount}个阅读单元
                </span>
                <b>
                  展开阅读 <Icon name='arrow' />
                </b>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className='cw-wrap cw-section'>
        <div className='cw-section-heading'>
          <div>
            <span className='cw-eyebrow'>READING & REFLECTIONS</span>
            <h2>在阅读中，拓宽世界。</h2>
          </div>
          <Link href='/notes' className='cw-text-link'>
            更多读书札记
          </Link>
        </div>
        <PostList posts={posts.slice(0, 6)} />
      </section>
      <section className='cw-wrap cw-section cw-bottom-grid'>
        <div className='cw-shop-teaser'>
          <span className='cw-eyebrow'>CULTURE, IN EVERYDAY LIFE</span>
          <h2>
            让文化，
            <br />
            可感、可触。
          </h2>
          <p>
            文化器物、艺术生活与数字作品。
            <br />
            一间正在准备中的文化商店。
          </p>
          <Link href='/shop' className='cw-button cw-button-dark'>
            走进文化商店
          </Link>
          <span className='cw-teaser-glyph' aria-hidden='true'>
            物
          </span>
        </div>
        <div className='cw-community-teaser'>
          <span className='cw-eyebrow'>A SPACE FOR CONVERSATION</span>
          <h2>
            一同阅读，
            <br />
            也一同追问。
          </h2>
          <p>
            分享一本书、一段思考，
            <br />
            让不同的经验在此相遇。
          </p>
          <Link href='/community' className='cw-button cw-button-outline'>
            加入交流
          </Link>
        </div>
      </section>
      <section className='cw-author-strip cw-wrap'>
        <span className='cw-author-monogram'>陈</span>
        <div>
          <span className='cw-eyebrow'>ABOUT THE AUTHOR</span>
          <h2>陈茂林</h2>
          <p>从实践走向思考，在国学、哲学与科技之间持续阅读与写作。</p>
        </div>
        <Link href='/about' className='cw-text-link'>
          认识作者
        </Link>
      </section>
    </>
  )
}
