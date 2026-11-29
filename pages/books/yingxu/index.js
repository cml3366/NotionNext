import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BookCover, PageMeta, SectionIntro } from '@/components/culture/Shell'
import manifest from '@/content/books/yingxu/manifest.json'
export default function Book() {
  const [resume, setResume] = useState(null)
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('cw:yingxu:progress') || 'null'
      )
      if (manifest.chapters.some(c => c.id === saved?.chapter))
        setResume(saved.chapter)
    } catch {}
  }, [])
  return (
    <div className='cw-wrap cw-section'>
      <PageMeta
        title='盈虚赋'
        description='陈茂林《盈虚赋》全文免费在线阅读。八卷正文，讨论权力、阶层、财赋、土地、信任与数字技术。'
      />
      <SectionIntro
        eyebrow='YING XU FU · CHEN MAOLIN'
        title='盈虚赋'
        description='权力、阶层与财赋之周期'
      />
      <div className='cw-library-card'>
        <div className='cw-library-art'>
          <BookCover />
        </div>
        <div>
          <span className='cw-badge'>全文免费在线阅读</span>
          <h2>天地盈虚，与时消息。</h2>
          <p>陈茂林 著 · {manifest.edition}</p>
          <p>
            以赋体为文，以历史为镜。围绕权力与官僚、财政与债务、土地与不动产、阶层流动、治理与信任、数字技术及改革路径展开讨论。
          </p>
          <div className='cw-book-facts'>
            <span>八卷正文</span>
            <span>约 {Math.round(manifest.characters / 10000)} 万字</span>
            <span>{manifest.tableCount} 张表格</span>
          </div>
          <div className='cw-book-landing-controls'>
            <Link
              href={`/books/yingxu/${resume || 'c001'}`}
              className='cw-button cw-button-dark'
            >
              {resume ? '继续上次阅读' : '从自序开始'}
            </Link>
            <a href='#book-contents' className='cw-text-link'>
              查看完整目录
            </a>
          </div>
          <p className='cw-fineprint'>
            无需登录即可阅读全文。正文按原稿转换，支持目录、章内查找、字号、夜间模式及本机进度保存。
          </p>
        </div>
      </div>
      <section id='book-contents' className='cw-section'>
        <div className='cw-section-heading'>
          <div>
            <span className='cw-eyebrow'>TABLE OF CONTENTS</span>
            <h2>全书目录</h2>
          </div>
          <span className='cw-result-count'>
            {manifest.chapters.length} 个阅读单元
          </span>
        </div>
        <div className='cw-book-contents'>
          {manifest.volumes.map(volume => (
            <details key={volume} open={volume === '自序'}>
              <summary>{volume}</summary>
              {manifest.chapters
                .filter(c => c.volume === volume)
                .map(chapter => (
                  <Link key={chapter.id} href={`/books/yingxu/${chapter.id}`}>
                    {chapter.title}
                    <small>
                      {' '}
                      · {Math.max(1, Math.ceil(chapter.characters / 500))} 分钟
                    </small>
                  </Link>
                ))}
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
Book.culture = true
