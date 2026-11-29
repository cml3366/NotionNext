import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import { PageMeta } from '@/components/culture/Shell'
import { api } from '@/lib/culture/client'
export default function Post() {
  const router = useRouter(),
    { id } = router.query
  const [data, setData] = useState(null),
    [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false)
  async function load() {
    try {
      setData(await api('posts/' + id))
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }
  useEffect(() => {
    if (id) load()
  }, [id])
  async function reply(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    const f = new FormData(e.currentTarget),
      form = e.currentTarget
    try {
      await api(`posts/${id}/replies`, {
        method: 'POST',
        body: JSON.stringify({ body: f.get('body') })
      })
      setMessage('回复已提交，审核通过后公开。')
      form.reset()
    } catch (e) {
      setMessage(e.status === 401 ? '请登录后再回复。' : e.message)
    } finally {
      setBusy(false)
    }
  }
  async function report() {
    try {
      await api(`posts/${id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: '用户申请审核该帖' })
      })
      setMessage('举报已提交，管理员会进行核查。')
    } catch (e) {
      setMessage(e.status === 401 ? '请登录后提交举报。' : e.message)
    }
  }
  async function remove() {
    if (!window.confirm('撤下你发布的这篇帖子？')) return
    try {
      await api(`posts/${id}`, { method: 'DELETE' })
      router.push('/community')
    } catch (e) {
      setMessage(e.message)
    }
  }
  return (
    <div className='cw-wrap cw-section cw-prose'>
      <PageMeta title={data?.post?.title || '社区交流'} />
      <Link href='/community' className='cw-forum-breadcrumb'>
        交流社区
      </Link>
      {error ? (
        <div className='cw-notice cw-error' role='alert'>
          {error}
        </div>
      ) : !data ? (
        <p role='status'>正在加载…</p>
      ) : (
        <>
          <div className='cw-section-intro'>
            <div>
              <span className='cw-eyebrow'>{data.post.category}</span>
              <h1>{data.post.title}</h1>
              <p>
                {data.post.username} ·{' '}
                {new Date(data.post.created_at).toLocaleDateString('zh-CN')}
              </p>
            </div>
          </div>
          <article className='cw-forum-body'>{data.post.body}</article>
          <div className='cw-action-row'>
            <button className='cw-plain-button' onClick={report}>
              举报或申请更正
            </button>
            {data.can_delete && (
              <button className='cw-plain-button' onClick={remove}>
                撤下我的帖子
              </button>
            )}
          </div>
          <h2>交流与回复</h2>
          {data.replies.length ? (
            data.replies.map(r => (
              <div key={r.id} className='cw-reply'>
                <div className='cw-forum-meta'>
                  {r.username} ·{' '}
                  {new Date(r.created_at).toLocaleDateString('zh-CN')}
                </div>
                <p>{r.body}</p>
              </div>
            ))
          ) : (
            <p className='cw-fineprint'>还没有公开回复，欢迎留下你的思考。</p>
          )}
          <form onSubmit={reply} className='cw-form'>
            <label>
              写一条回复
              <textarea name='body' required minLength={2} maxLength={3000} />
            </label>
            <button className='cw-button cw-button-dark' disabled={busy}>
              {busy ? '正在提交…' : '提交回复'}
            </button>
          </form>
          {message && (
            <div className='cw-notice' role='status'>
              {message} <Link href='/account'>我的空间</Link>
            </div>
          )}
        </>
      )}
    </div>
  )
}
Post.culture = true
