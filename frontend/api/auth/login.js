import {
  getAdminEnv,
  getMissingEnvVars,
  safeEqual,
  verifyPassword,
  createSessionToken,
  setSessionCookie,
  readJsonBody,
} from '../_auth.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  }

  const missing = getMissingEnvVars({ requireGitHub: false });
  if (missing.length > 0) {
    return res.status(503).json({
      success: false,
      configured: false,
      missing,
      message: `Admin API is missing environment variables in this deployment: ${missing.join(', ')}. Save them for Production in Vercel and trigger a Redeploy.`,
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({ success: false, message: 'Invalid JSON request body.' });
  }

  const username = String(body.username || '').trim();
  const password = String(body.password || '');

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password are required.' });
  }

  const { username: expectedUsername, githubDispatchToken } = getAdminEnv();
  const userOk = safeEqual(username.toLowerCase(), expectedUsername.toLowerCase());
  const passOk = verifyPassword(password);

  if (!userOk || !passOk) {
    return res.status(401).json({ success: false, message: 'Invalid username or password.' });
  }

  const token = createSessionToken(expectedUsername);
  setSessionCookie(res, token);

  return res.status(200).json({
    success: true,
    user: { username: expectedUsername, role: 'ADMIN' },
    githubConfigured: Boolean(githubDispatchToken),
  });
}
