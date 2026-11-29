const AUTH_ROUTES = {
  'auth/launch-status': ['GET'],
  'auth/register': ['POST'],
  'auth/login': ['POST'],
  'auth/profile': ['GET', 'PUT'],
  'auth/logout': ['POST'],
  'auth/refresh': ['POST'],
  'auth/password/reset-request': ['POST'],
  'auth/password/reset-confirm': ['POST'],
  'auth/verify-email': ['POST']
}
const BUSINESS_ROUTES = [
  [/^health$/, ['GET']],
  [/^commerce\/status$/, ['GET']],
  [/^posts$/, ['GET', 'POST']],
  [/^posts\/[a-f0-9-]{36}$/, ['GET', 'DELETE']],
  [/^posts\/[a-f0-9-]{36}\/replies$/, ['POST']],
  [/^posts\/[a-f0-9-]{36}\/report$/, ['POST']],
  [/^reading\/(?:yingxu|yiliang)$/, ['GET', 'PUT', 'DELETE']],
  [/^admin\/overview$/, ['GET']],
  [/^admin\/posts$/, ['GET']],
  [/^admin\/posts\/[a-f0-9-]{36}$/, ['PATCH']],
  [/^admin\/replies\/[a-f0-9-]{36}$/, ['PATCH']],
  [/^admin\/reports\/[a-f0-9-]{36}$/, ['PATCH']],
  [/^admin\/products$/, ['GET']]
]
export const config = {
  api: { bodyParser: { sizeLimit: '64kb' }, responseLimit: '1mb' }
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const path = (req.query.path || []).join('/')
  const authRoute = Object.prototype.hasOwnProperty.call(AUTH_ROUTES, path)
  const methods =
    (authRoute ? AUTH_ROUTES[path] : null) ||
    BUSINESS_ROUTES.find(([pattern]) => pattern.test(path))?.[1]
  if (!methods) return res.status(404).json({ error: '接口不存在。' })
  if (!methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '))
    return res.status(405).json({ error: '不支持此操作。' })
  }
  if (!['GET', 'HEAD'].includes(req.method)) {
    let host
    try {
      host = new URL(req.headers.origin || '').host
    } catch {}
    if (!host || host !== req.headers.host)
      return res
        .status(403)
        .json({ error: '请求来源校验失败，请从本站页面重试。' })
  }
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Auth-Mode': 'cookie',
    'User-Agent': req.headers['user-agent'] || 'CML3366-Web'
  }
  // Forward only the explicitly shared auth cookies, never arbitrary site cookies.
  headers.Cookie = (req.headers.cookie || '')
    .split(';')
    .map(s => s.trim())
    .filter(s => /^shenaai_(access|refresh|csrf)=/.test(s))
    .join('; ')
  if (req.headers['x-csrf-token'])
    headers['X-CSRF-Token'] = req.headers['x-csrf-token']
  // The BFF checks the browser origin above; upstream sees its own trusted origin.
  headers.Origin = authRoute ? 'https://shenaai.cc' : 'https://www.cml3366.cn'
  const base = authRoute
    ? 'https://shenaai.cc/api/v3/'
    : 'https://shenaai.cc/cml-api/v1/'
  const query = new URLSearchParams()
  for (const key of ['category', 'search', 'status', 'offset'])
    if (typeof req.query[key] === 'string') query.set(key, req.query[key])
  try {
    const response = await fetch(
      base + path + (query.size ? '?' + query : ''),
      {
        method: req.method,
        headers,
        redirect: 'manual',
        signal: AbortSignal.timeout(20000),
        ...(!['GET', 'HEAD'].includes(req.method)
          ? { body: JSON.stringify(req.body || {}) }
          : {})
      }
    )
    if (response.status >= 300 && response.status < 400)
      return res
        .status(502)
        .json({ error: '账号服务返回了意外跳转，请稍后重试。' })
    const cookies = response.headers.getSetCookie?.() || []
    if (cookies.length)
      res.setHeader(
        'Set-Cookie',
        cookies.map(cookie => cookie.replace(/;\s*domain=[^;]+/gi, ''))
      )
    const data = await response
      .json()
      .catch(() => ({ error: '服务暂时不可用。' }))
    // Tokens stay in HttpOnly cookies; never send them to browser JS or logs.
    delete data.access_token
    delete data.refresh_token
    return res.status(response.status).json(data)
  } catch {
    return res
      .status(503)
      .json({ error: '连接服务超时，请稍后重试。阅读功能不受影响。' })
  }
}
