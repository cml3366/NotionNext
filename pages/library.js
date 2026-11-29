import Link from 'next/link'
import { BookCover, PageMeta, SectionIntro } from '@/components/culture/Shell'
import manifest from '@/content/books/yingxu/manifest.json'
export default function Library() {
  return (
    <div className='cw-wrap cw-section'>
      <PageMeta title='电子书房' />
      <SectionIntro
        eyebrow='THE AUTHOR’S LIBRARY'
        title='把时间，留给一本书。'
        description='陈茂林原创著作在线阅读。让文字离开书架，进入生活。'
      />
      <div className='cw-library-card'>
        <Link href='/books/yingxu' className='cw-library-art'>
          <BookCover />
        </Link>
        <div>
          <span className='cw-badge'>全文免费</span>
          <h2>盈虚赋</h2>
          <p className='cw-book-subheading'>{manifest.subtitle}</p>
          <p>陈茂林 著 · {manifest.edition}</p>
          <p>
            八卷正文，及自序、前言、终章、后记与附录。以历史经验与哲学思辨，讨论制度、社会与技术的变化。
          </p>
          <div className='cw-book-facts'>
            <span>约 {Math.round(manifest.characters / 10000)} 万字</span>
            <span>{manifest.chapters.length} 个阅读单元</span>
            <span>{manifest.tableCount} 张表格</span>
          </div>
          <Link href='/books/yingxu' className='cw-button cw-button-dark'>
            开始阅读
          </Link>
        </div>
      </div>
      <p className='cw-fineprint'>
        阅读进度可保存在本机；登录统一账号后，可选择同步到个人空间。
      </p>
    </div>
  )
}
Library.culture = true
