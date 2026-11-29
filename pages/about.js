import Link from 'next/link'
import { PageMeta, SectionIntro } from '@/components/culture/Shell'
export default function About() {
  return (
    <div className='cw-wrap cw-section cw-prose'>
      <PageMeta title='关于陈茂林' />
      <SectionIntro
        eyebrow='ABOUT CHEN MAOLIN'
        title='从实践出发，向思想深处。'
      />
      <p className='cw-prose-lead'>我是陈茂林，欢迎来到量子文化。</p>
      <p>
        曾深耕房地产开发二十余年，自 2020
        年起转入国学与哲学研究、阅读和写作。在这里，我记录对东西方哲学、传统文化、科技与社会的思考，也分享原创著作与读书札记。
      </p>
      <h2>写作与研究</h2>
      <p>
        以传统为骨，以创新为翼。立足经典，也把问题带回现实：人的处境、制度的变化、技术的发展，以及日常生活中的理解与实践。
      </p>
      <h2>原创作品</h2>
      <p>
        《四字国学》《正宗预测》《囚歌》，以及持续整理的《见思录文集》《新易》《新易应用》等作品，构成我的写作与研究脉络。
      </p>
      <p>《盈虚赋》《易量通赋》现已在本站开放全文免费阅读。</p>
      <Link href='/library' className='cw-button cw-button-dark'>
        阅读原创著作
      </Link>
      <h2>联系与交流</h2>
      <p>
        欢迎通过<a href='mailto:cml3366@gmail.com'> cml3366@gmail.com </a>
        联系，也欢迎在社区分享读书体会与更正建议。
      </p>
      <p className='cw-fineprint'>
        部分读书札记使用 AI
        辅助检索和整理；具体史实、引文及版本请以原著为准。本站研究与文化讨论不替代医疗、法律或投资等专业服务。
      </p>
    </div>
  )
}
About.culture = true
