import { getAdminEnv, getMissingEnvVars, verifySessionRequest } from '../_auth.js';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  }

  const { githubDispatchToken, vercelEnv } = getAdminEnv();
  const missing = getMissingEnvVars({ requireGitHub: false });
  const githubConfigured = Boolean(githubDispatchToken);
  const session = verifySessionRequest(req);

  if (missing.length > 0) {
    return res.status(200).json({
      authenticated: false,
      configured: false,
      githubConfigured,
      vercelEnv,
      missing,
      user: null,
    });
  }

  if (!session) {
    return res.status(200).json({
      authenticated: false,
      configured: true,
      githubConfigured,
      vercelEnv,
      user: null,
    });
  }

  return res.status(200).json({
    authenticated: true,
    configured: true,
    githubConfigured,
    vercelEnv,
    user: { username: session.sub, role: session.role },
  });
}
