import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import Icon from './Icon'

const navigation = [
  ['思想与研究', '/explore'],
  ['读书札记', '/notes'],
  ['电子书房', '/library'],
  ['文化商店', '/shop'],
  ['交流社区', '/community']
]

export function PageMeta({
  title,
  description = '陈茂林的原创著作、东西方哲学研究、国学读书札记与科技文化思考。'
}) {
  return (
    <Head>
      {['我的空间', '网站管理', '写一篇分享'].includes(title) && (
        <meta name='robots' content='noindex, nofollow' />
      )}
      <title>
        {title ? `${title} · 量子文化` : '量子文化 · 陈茂林的思想与作品'}
      </title>
      <meta name='description' content={description} />
      <meta property='og:title' content={title || '量子文化 · 陈茂林'} />
      <meta property='og:description' content={description} />
      <meta name='theme-color' content='#101f28' />
    </Head>
  )
}

export function BookCover({ small = false, book }) {
  const newer = book?.slug === 'yiliang'
  return (
    <div
      className={`cw-book ${small ? 'cw-book-small' : ''} ${newer ? 'cw-book-yiliang' : ''}`}
      aria-label={`${book?.title || '盈虚赋'}，陈茂林著`}
    >
      <span className='cw-book-author'>陈茂林 著</span>
      <span className='cw-book-title'>{book?.title || '盈虚赋'}</span>
      <span className='cw-book-subtitle'>
        {book?.subtitle || '权力、阶层与财赋之周期'}
      </span>
      <span className='cw-book-seal'>{newer ? '会通' : '盈虚'}</span>
      <span className='cw-book-line' />
      <span className='cw-book-footer'>
        {book?.en || 'YING XU FU'}
        <br />
        {book?.footer || 'A STUDY OF CYCLES'}
      </span>
    </div>
  )
}

export default function Shell({ children, post }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const reader = router.pathname.endsWith('/[chapter]')
  useEffect(() => {
    setOpen(false)
  }, [router.asPath])
  useEffect(() => {
    const close = e => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [])
  return (
    <div className={`cw-site ${reader ? 'cw-reader-site' : ''}`}>
      <a href='#cw-content' className='cw-skip'>
        跳至正文
      </a>
      <header className='cw-header'>
        <Link
          href='/'
          className='cw-brand'
          onClick={() => setOpen(false)}
          aria-label='量子文化首页'
        >
          <span className='cw-brand-icon'>量</span>
          <span>
            量子文化<small>CHEN MAOLIN · CULTURE & IDEAS</small>
          </span>
        </Link>
        <nav
          id='cw-main-navigation'
          className={open ? 'cw-nav cw-nav-open' : 'cw-nav'}
          aria-label='主导航'
        >
          {navigation.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={router.asPath.startsWith(href) ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className='cw-header-actions'>
          <Link href='/account' className='cw-account-link'>
            我的空间
          </Link>
          <button
            className='cw-menu'
            type='button'
            aria-label={open ? '收起导航' : '展开导航'}
            aria-expanded={open}
            aria-controls='cw-main-navigation'
            onClick={() => setOpen(!open)}
          >
            {open ? '关闭' : '菜单'}
          </button>
        </div>
      </header>
      {open && (
        <button
          className='cw-menu-backdrop'
          aria-label='关闭导航'
          onClick={() => setOpen(false)}
        />
      )}
      <main id='cw-content' tabIndex={-1}>
        {post?.title && (
          <div className='cw-legacy-title cw-wrap'>
            <Link href='/explore'>思想与研究</Link>
            <h1>{post.title}</h1>
            <p>陈茂林 · {post.category || '阅读与思考'}</p>
          </div>
        )}
        {children}
      </main>
      {!reader && (
        <footer className='cw-footer'>
          <div className='cw-wrap cw-footer-grid'>
            <div>
              <Link href='/' className='cw-footer-brand'>
                量子文化
              </Link>
              <p>古典智慧，与当下对话。</p>
              <small>陈茂林的思想、作品与生活美学。</small>
            </div>
            <div>
              <span className='cw-eyebrow'>EXPLORE</span>
              <Link href='/about'>关于陈茂林</Link>
              <Link href='/archive'>文章归档</Link>
              <Link href='/library'>原创著作</Link>
            </div>
            <div>
              <span className='cw-eyebrow'>CONNECT</span>
              <Link href='/community'>交流社区</Link>
              <a
                href='https://shenaai.cc'
                target='_blank'
                rel='noopener noreferrer'
              >
                ShenaAI
              </a>
              <a href='mailto:cml3366@gmail.com'>联系作者</a>
            </div>
          </div>
          <div className='cw-wrap cw-footer-bottom'>
            <span>© {new Date().getFullYear()} 陈茂林</span>
            <Link href='/policies'>使用说明与隐私</Link>
            <span>内容源自思考，交流始于尊重。</span>
          </div>
        </footer>
      )}
      {!reader && (
        <nav className='cw-mobile-dock' aria-label='手机快捷导航'>
          {[
            ['/', '首页', 'home'],
            ['/explore', '探索', 'ideas'],
            ['/library', '书房', 'book'],
            ['/account', '我的', 'user']
          ].map(([href, label, icon]) => (
            <Link
              key={href}
              href={href}
              aria-current={
                (
                  href === '/'
                    ? router.asPath === '/'
                    : router.asPath.startsWith(href) ||
                      (href === '/library' &&
                        router.asPath.startsWith('/books/'))
                )
                  ? 'page'
                  : undefined
              }
            >
              <Icon name={icon} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  )
}

export function SectionIntro({ eyebrow, title, description, children }) {
  return (
    <div className='cw-section-intro'>
      <div>
        <span className='cw-eyebrow'>{eyebrow}</span>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  )
}

export function PostList({
  posts = [],
  empty = '这个专题正在整理中。你也可以先阅读其他专题或《盈虚赋》。'
}) {
  if (!posts.length)
    return (
      <div className='cw-empty'>
        <span className='cw-empty-symbol'>阅</span>
        <p>{empty}</p>
        <Link href='/library' className='cw-text-link'>
          进入电子书房
        </Link>
      </div>
    )
  return (
    <div className='cw-post-grid'>
      {posts.map(post => (
        <Link href={post.href} className='cw-post-card' key={post.id}>
          <span className='cw-eyebrow'>{post.category || '读书札记'}</span>
          <h3>{post.title}</h3>
          <p>
            {post.summary?.replace(/<[^>]+>/g, '').slice(0, 110) ||
              '在文字中重访问题，在经典中展开思考。'}
          </p>
          <span className='cw-post-bottom'>
            阅读文章<span>陈茂林</span>
          </span>
        </Link>
      ))}
    </div>
  )
}
