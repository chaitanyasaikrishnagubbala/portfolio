import { getMissingEnvVars, verifySessionRequest } from '../_auth.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  }

  const missing = getMissingEnvVars({ requireGitHub: false });
  const githubConfigured = Boolean(process.env.GITHUB_DISPATCH_TOKEN);
  const session = verifySessionRequest(req);

  if (missing.length > 0) {
    return res.status(200).json({
      authenticated: false,
      configured: false,
      githubConfigured,
      missing,
      user: null,
    });
  }

  if (!session) {
    return res.status(200).json({
      authenticated: false,
      configured: true,
      githubConfigured,
      user: null,
    });
  }

  return res.status(200).json({
    authenticated: true,
    configured: true,
    githubConfigured,
    user: { username: session.sub, role: session.role },
  });
}
