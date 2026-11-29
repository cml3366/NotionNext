import { useState } from 'react'
import Link from 'next/link'
import { PageMeta, SectionIntro } from '@/components/culture/Shell'
import { api } from '@/lib/culture/client'
export default function NewPost() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [saved, setSaved] = useState(false)
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const f = new FormData(e.currentTarget)
    try {
      await api('posts', {
        method: 'POST',
        body: JSON.stringify({
          title: f.get('title'),
          body: f.get('body'),
          category: f.get('category')
        })
      })
      setSaved(true)
    } catch (e) {
      setError(e.status === 401 ? '请先登录统一账号，再提交分享。' : e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className='cw-wrap cw-section'>
      <PageMeta title='写一篇分享' />
      <SectionIntro
        eyebrow='SHARE YOUR THOUGHTS'
        title='从一个问题，开始交流。'
      />
      <div className='cw-form-card'>
        {saved ? (
          <>
            <h2>分享已提交。</h2>
            <p>审核通过后会在社区公开。感谢你为交流留下一段认真思考。</p>
            <Link href='/community' className='cw-button cw-button-dark'>
              返回社区
            </Link>
          </>
        ) : (
          <form className='cw-form' onSubmit={submit}>
            <label>
              标题
              <input
                name='title'
                required
                minLength={4}
                maxLength={120}
                placeholder='你想讨论什么？'
              />
            </label>
            <label>
              分区
              <select name='category'>
                {[
                  '读书交流',
                  '哲学思辨',
                  '国学研读',
                  '科技文化',
                  '心性修养',
                  '意见与更正'
                ].map(x => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              正文
              <textarea
                name='body'
                required
                minLength={10}
                maxLength={10000}
                placeholder='写下你的阅读体会、问题或观点。引用作品时请注明出处。'
              />
            </label>
            <label className='cw-checkbox'>
              <input type='checkbox' required />
              <span>
                我确认内容不侵犯他人权利，同意遵守
                <Link href='/policies' target='_blank'>
                  社区说明
                </Link>
                ，并提交审核。
              </span>
            </label>
            {error && (
              <div className='cw-notice cw-error' role='alert'>
                {error} <Link href='/account'>前往登录</Link>
              </div>
            )}
            <div className='cw-action-row'>
              <button className='cw-button cw-button-dark' disabled={busy}>
                {busy ? '正在提交…' : '提交分享'}
              </button>
              <Link href='/community' className='cw-text-link'>
                返回社区
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
NewPost.culture = true
