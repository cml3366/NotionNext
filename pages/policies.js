import { PageMeta, SectionIntro } from '@/components/culture/Shell'
export default function Policies() {
  return (
    <div className='cw-wrap cw-section cw-prose'>
      <PageMeta title='使用说明与隐私' />
      <SectionIntro eyebrow='READING & COMMUNITY' title='使用说明与隐私' />
      <h2>原创内容与阅读</h2>
      <p>
        本站由陈茂林运营。《盈虚赋》开放免费在线阅读；免费阅读不表示转让著作权。转载、再版或商业使用，请先联系作者取得授权。
      </p>
      <h2>账号与个人数据</h2>
      <p>
        本站使用 ShenaAI 统一账号服务。登录和注册信息由 ShenaAI
        现有服务处理；密码不会保存在本机阅读记录中。个人空间使用账号标识保存你的阅读进度、社区内容和管理记录。登录状态通过安全会话
        Cookie 维持。
      </p>
      <p>
        未登录时，阅读进度、书签及字号偏好仅保存在当前浏览器。你可以在阅读设置中清除本机记录。登录后同步进度需主动选择；本机书签不会自动上传。
      </p>
      <h2>交流社区</h2>
      <p>
        请围绕阅读、文化与研究理性交流，尊重他人隐私与作品权利。发帖和回复经过审核后公开。你可以删除自己的内容，或举报需处理的帖子。请勿在公开帖子中填写联系方式、身份信息或其他敏感资料。
      </p>
      <h2>商品与支付</h2>
      <p>
        当前商品区仅为筹备展示，没有在售商品，不收取费用。未来商品上线时，将在购买前列出价格、交付内容与售后规则。
      </p>
      <h2>联系与更正</h2>
      <p>
        如需更正内容、申请处理个人数据或反馈使用问题，请联系{' '}
        <a href='mailto:cml3366@gmail.com'>cml3366@gmail.com</a>
        。读书札记中的引文及事实请以所用原著版本为准。
      </p>
    </div>
  )
}
Policies.culture = true
