export async function api(path, options = {}) {
  const csrf =
    typeof document !== 'undefined'
      ? document.cookie
          .split('; ')
          .find(s => s.startsWith('shenaai_csrf='))
          ?.split('=')
          .slice(1)
          .join('=')
      : ''
  const request = () =>
    fetch('/api/culture/' + path, {
      ...options,
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...(csrf ? { 'X-CSRF-Token': decodeURIComponent(csrf) } : {}),
        ...options.headers
      }
    })
  let response = await request()
  if (
    response.status === 401 &&
    !/auth\/(login|register|refresh|password)/.test(path) &&
    !options.headers?.['X-CML-Retried']
  ) {
    const refreshed = await fetch('/api/culture/auth/refresh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(csrf ? { 'X-CSRF-Token': decodeURIComponent(csrf) } : {})
      },
      body: '{}'
    })
    if (refreshed.ok)
      return api(path, {
        ...options,
        headers: { ...options.headers, 'X-CML-Retried': '1' }
      })
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(
      typeof data.detail === 'string'
        ? data.detail
        : data.error || '服务暂时不可用，请稍后再试。'
    )
    error.status = response.status
    throw error
  }
  return data
}
