import Link from 'next/link'
import { useEffect, useState } from 'react'
import { PageMeta, SectionIntro } from '@/components/culture/Shell'
import { api } from '@/lib/culture/client'
export default function Admin() {
  const [stats, setStats] = useState(null),
    [queue, setQueue] = useState({ posts: [], replies: [], reports: [] }),
    [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false)
  async function load() {
    try {
      const [s, q] = await Promise.all([
        api('admin/overview'),
        api('admin/posts')
      ])
      setStats(s)
      setQueue(q)
      setError('')
    } catch (e) {
      setError(
        e.status === 401
          ? '请使用 ShenaAI 管理员账号登录。'
          : e.status === 403
            ? '当前账号没有网站管理权限。'
            : e.message
      )
    }
  }
  useEffect(() => {
    load()
  }, [])
  async function moderate(kind, id, status) {
    setBusy(true)
    try {
      await api(`admin/${kind}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      })
      setMessage('审核结果已保存。')
      await load()
    } catch (e) {
      setMessage(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className='cw-wrap cw-section'>
      <PageMeta title='网站管理' />
      <SectionIntro
        eyebrow='SITE OPERATIONS'
        title='网站管理'
        description='使用 ShenaAI 管理员身份管理个人站社区。'
      />
      {error ? (
        <div className='cw-notice cw-error' role='alert'>
          {error} <Link href='/account'>前往登录</Link>
        </div>
      ) : !stats ? (
        <p>正在验证管理权限…</p>
      ) : (
        <>
          <div className='cw-admin-stats'>
            <div>
              <strong>{stats.posts}</strong>
              <span>公开帖子</span>
            </div>
            <div>
              <strong>{stats.pending}</strong>
              <span>待审核内容</span>
            </div>
            <div>
              <strong>{stats.readers}</strong>
              <span>已同步阅读用户</span>
            </div>
          </div>
          <div className='cw-panel'>
            <h2>内容审核</h2>
            {!queue.posts.length && !queue.replies.length && (
              <p>当前没有待审核内容。</p>
            )}
            {queue.posts.map(p => (
              <div key={p.id} className='cw-admin-row'>
                <span className='cw-eyebrow'>
                  {p.category} · {p.username}
                </span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
                <div className='cw-action-row'>
                  <button
                    className='cw-button cw-button-dark'
                    disabled={busy}
                    onClick={() => moderate('posts', p.id, 'published')}
                  >
                    审核通过
                  </button>
                  <button
                    className='cw-button cw-button-light'
                    disabled={busy}
                    onClick={() => moderate('posts', p.id, 'rejected')}
                  >
                    不予发布
                  </button>
                </div>
              </div>
            ))}
            {queue.replies.map(r => (
              <div key={r.id} className='cw-admin-row'>
                <h3>回复 · {r.username}</h3>
                <p>{r.body}</p>
                <div className='cw-action-row'>
                  <button
                    disabled={busy}
                    className='cw-button cw-button-dark'
                    onClick={() => moderate('replies', r.id, 'published')}
                  >
                    审核通过
                  </button>
                  <button
                    disabled={busy}
                    className='cw-button cw-button-light'
                    onClick={() => moderate('replies', r.id, 'rejected')}
                  >
                    不予发布
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className='cw-panel' style={{ marginTop: 24 }}>
            <h2>举报与更正</h2>
            {!queue.reports?.length && <p>当前没有待处理举报。</p>}
            {queue.reports?.map(report => (
              <div key={report.id} className='cw-admin-row'>
                <p>{report.reason}</p>
                <div className='cw-action-row'>
                  <Link
                    href={`/community/${report.post_id}`}
                    className='cw-text-link'
                  >
                    查看帖子
                  </Link>
                  <button
                    className='cw-button cw-button-light'
                    disabled={busy}
                    onClick={() =>
                      moderate('posts', report.post_id, 'rejected')
                    }
                  >
                    撤下帖子
                  </button>
                  <button
                    className='cw-button cw-button-dark'
                    disabled={busy}
                    onClick={() => moderate('reports', report.id, 'resolved')}
                  >
                    标记已处理
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className='cw-panel' style={{ marginTop: 24 }}>
            <h2>商店与支付</h2>
            <p>当前商品为筹备模板，没有在售商品。</p>
            <p>
              微信支付服务：
              {stats.commerce?.wechat_configured
                ? '已连接 ShenaAI 商户服务'
                : '暂不可用'}
              ；个人站收款：未启用。
            </p>
            <p className='cw-fineprint'>
              实际商品上架前需补齐价格、规格、库存、交付及售后说明，不能对模板商品发起收款。
            </p>
          </div>
          {message && (
            <div className='cw-notice' role='status'>
              {message}
            </div>
          )}
        </>
      )}
    </div>
  )
}
Admin.culture = true
