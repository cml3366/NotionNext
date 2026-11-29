import Link from 'next/link'
import { useEffect, useState } from 'react'
import { PageMeta, SectionIntro } from '@/components/culture/Shell'
import { api } from '@/lib/culture/client'
import { books } from '@/lib/culture/books'
export default function Account() {
  const [user, setUser] = useState(null),
    [mode, setMode] = useState('login'),
    [busy, setBusy] = useState(false),
    [checking, setChecking] = useState(true),
    [error, setError] = useState(''),
    [message, setMessage] = useState(''),
    [reading, setReading] = useState(null)
  async function load() {
    try {
      const p = await api('auth/profile')
      setUser(p)
      try {
        setReading(
          Object.fromEntries(
            await Promise.all(
              books.map(async book => {
                try {
                  return [book.slug, await api(`reading/${book.slug}`)]
                } catch {
                  return [book.slug, null]
                }
              })
            )
          )
        )
      } catch {}
    } catch (e) {
      if (e.status !== 401) setError(e.message)
    } finally {
      setChecking(false)
    }
  }
  useEffect(() => {
    load()
  }, [])
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    const form = new FormData(e.currentTarget)
    try {
      if (mode === 'reset') {
        await api('auth/password/reset-request', {
          method: 'POST',
          body: JSON.stringify({ email: form.get('email') })
        })
        setMessage('请求已提交。如果邮箱对应有效账号，账号服务会发送重置说明。')
      } else {
        const data =
          mode === 'login'
            ? {
                identifier: form.get('identifier'),
                password: form.get('password'),
                totp_code: form.get('totp') || null,
                remember: true
              }
            : {
                email: form.get('email'),
                username: form.get('username'),
                password: form.get('password'),
                source: 'cml3366'
              }
        await api('auth/' + (mode === 'login' ? 'login' : 'register'), {
          method: 'POST',
          body: JSON.stringify(data)
        })
        await load()
        if (mode === 'register')
          setMessage('注册已提交，请按账号服务发送的邮件完成验证。')
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function logout() {
    setBusy(true)
    try {
      await api('auth/logout', { method: 'POST', body: '{}' })
      setUser(null)
      setReading(null)
      setMessage('已退出当前浏览器的登录状态。')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className='cw-wrap cw-section'>
      <PageMeta title='我的空间' />
      <SectionIntro
        eyebrow='YOUR PERSONAL SPACE'
        title='让阅读，有所积累。'
        description='使用 ShenaAI 统一账号，保存阅读进度，参与文化交流。'
      />
      <div className='cw-account-grid'>
        <div className='cw-account-aside'>
          <span className='cw-eyebrow'>READ · THINK · CONNECT</span>
          <h2>
            一本书，
            <br />
            一段思考，
            <br />
            一个自己的空间。
          </h2>
          <p>
            两部原创著作，始终免费开放。
            <br />
            登录后，可将阅读进度同步到个人空间。
          </p>
        </div>
        <div className='cw-account-panel'>
          {checking ? (
            <p role='status'>正在检查登录状态…</p>
          ) : user ? (
            <>
              <div className='cw-avatar'>
                {(user.username || '读者').slice(0, 1)}
              </div>
              <h2>你好，{user.username || '读者'}</h2>
              <p className='cw-account-details'>{user.email}</p>
              {message && (
                <div className='cw-notice' role='status'>
                  {message}
                </div>
              )}
              <h3>我的阅读</h3>
              <div className='cw-account-books'>
                {books.map(book => {
                  const chapter = book.chapters.find(
                    c => c.id === reading?.[book.slug]?.chapter
                  )
                  return (
                    <div key={book.slug}>
                      <span className='cw-eyebrow'>{book.category}</span>
                      <h4>{book.title}</h4>
                      <p>
                        {chapter
                          ? `上次阅读：${chapter.title}`
                          : '尚未同步云端进度。可直接免费阅读。'}
                      </p>
                      <Link
                        className='cw-text-link'
                        href={
                          chapter
                            ? `/books/${book.slug}/${chapter.id}?cloud=1`
                            : `/books/${book.slug}`
                        }
                      >
                        {chapter ? '继续阅读' : '开始阅读'} →
                      </Link>
                    </div>
                  )
                })}
              </div>
              <Link className='cw-text-link' href='/community'>
                参与交流 →
              </Link>
              {user.is_admin && (
                <p>
                  <Link href='/admin' className='cw-text-link'>
                    网站管理
                  </Link>
                </p>
              )}
              <button
                className='cw-plain-button'
                onClick={logout}
                disabled={busy}
              >
                退出登录
              </button>
            </>
          ) : (
            <>
              <div className='cw-tabs' role='tablist' aria-label='账号操作'>
                {[
                  ['login', '登录'],
                  ['register', '注册'],
                  ['reset', '找回密码']
                ].map(([id, label]) => (
                  <button
                    key={id}
                    role='tab'
                    aria-selected={mode === id}
                    onClick={() => {
                      setMode(id)
                      setError('')
                      setMessage('')
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <form className='cw-form' onSubmit={submit}>
                {mode === 'login' ? (
                  <label>
                    邮箱或用户名
                    <input
                      name='identifier'
                      autoComplete='username'
                      required
                      maxLength={254}
                    />
                  </label>
                ) : (
                  <label>
                    邮箱
                    <input
                      name='email'
                      type='email'
                      autoComplete='email'
                      required
                      maxLength={254}
                    />
                  </label>
                )}
                {mode === 'register' && (
                  <label>
                    公开昵称
                    <input
                      name='username'
                      required
                      maxLength={40}
                      autoComplete='nickname'
                    />
                  </label>
                )}
                {mode !== 'reset' && (
                  <label>
                    密码
                    <input
                      name='password'
                      type='password'
                      required
                      minLength={8}
                      autoComplete={
                        mode === 'register'
                          ? 'new-password'
                          : 'current-password'
                      }
                      maxLength={128}
                    />
                  </label>
                )}
                {mode === 'login' && (
                  <label>
                    两步验证码（仅已启用的账号填写）
                    <input
                      name='totp'
                      inputMode='numeric'
                      autoComplete='one-time-code'
                      pattern='[0-9]{6}'
                      maxLength={6}
                    />
                  </label>
                )}
                {mode === 'register' && (
                  <>
                    <p className='cw-fineprint'>
                      密码至少 8 位，需同时包含字母和数字。此账号也可用于
                      ShenaAI。
                    </p>
                    <label className='cw-checkbox'>
                      <input name='consent' type='checkbox' required />
                      <span>
                        我已阅读并同意本站
                        <Link href='/policies' target='_blank'>
                          使用说明与隐私
                        </Link>
                        ，并知晓注册由 ShenaAI 统一账号服务处理。
                      </span>
                    </label>
                  </>
                )}
                {error && (
                  <div className='cw-notice cw-error' role='alert'>
                    {error}
                  </div>
                )}
                {message && (
                  <div className='cw-notice' role='status'>
                    {message}
                  </div>
                )}
                <button className='cw-button cw-button-dark' disabled={busy}>
                  {busy
                    ? '正在处理…'
                    : mode === 'login'
                      ? '登录个人空间'
                      : mode === 'register'
                        ? '注册统一账号'
                        : '发送重置说明'}
                </button>
              </form>
              <p className='cw-fineprint'>
                账号与验证邮件由 ShenaAI 统一服务提供；本机不保存你的密码。
              </p>
            </>
          )}
          {user && error && (
            <p className='cw-notice cw-error' role='alert'>
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
Account.culture = true
