import { getAdminEnv, verifySessionRequest, readJsonBody } from '../_auth.js';

const DEFAULT_REPO = 'chaitanyasaikrishnagubbala/portfolio';
const DEFAULT_WORKFLOW = 'update-portfolio.yml';
const DEFAULT_BRANCH = 'main';
const MAX_WORKFLOW_INPUT_CHARS = 60000; // Stay safely under GitHub's 65,535 char workflow_dispatch limit

const REQUIRED_KEYS = [
  'profile',
  'skills',
  'projects',
  'certifications',
  'education',
  'achievements',
  'experience',
  'customSections',
];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  }

  const session = verifySessionRequest(req);
  if (!session) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized. Please log in as admin first.',
    });
  }

  const { githubDispatchToken: githubToken } = getAdminEnv();
  if (!githubToken) {
    return res.status(503).json({
      success: false,
      message: 'GITHUB_DISPATCH_TOKEN is not configured in Vercel environment variables.',
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({ success: false, message: 'Invalid JSON request body.' });
  }

  const portfolio = body?.portfolio;
  if (!portfolio || typeof portfolio !== 'object' || Array.isArray(portfolio)) {
    return res.status(400).json({ success: false, message: 'Missing or invalid portfolio payload.' });
  }

  for (const key of REQUIRED_KEYS) {
    if (!(key in portfolio)) {
      return res.status(400).json({ success: false, message: `Missing required section: "${key}".` });
    }
  }

  const normalized = {
    meta: {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
    },
    profile: portfolio.profile,
    skills: portfolio.skills,
    projects: portfolio.projects,
    certifications: portfolio.certifications,
    education: portfolio.education,
    achievements: portfolio.achievements,
    experience: portfolio.experience,
    customSections: portfolio.customSections,
  };

  const jsonPayload = JSON.stringify(normalized);
  if (jsonPayload.length > MAX_WORKFLOW_INPUT_CHARS) {
    return res.status(413).json({
      success: false,
      message: `Portfolio JSON is too large (${jsonPayload.length} chars; max ${MAX_WORKFLOW_INPUT_CHARS} chars for workflow dispatch).`,
    });
  }

  const commitMessage = String(
    body.commitMessage || 'chore(content): update portfolio data via admin dashboard'
  )
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 120);

  const repo = process.env.GITHUB_REPO || DEFAULT_REPO;
  const workflow = process.env.GITHUB_WORKFLOW_FILE || DEFAULT_WORKFLOW;
  const ref = process.env.GITHUB_BRANCH || DEFAULT_BRANCH;

  const ghUrl = `https://api.github.com/repos/${repo}/actions/workflows/${workflow}/dispatches`;

  try {
    const ghRes = await fetch(ghUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        'User-Agent': 'chaitanya-portfolio-admin',
      },
      body: JSON.stringify({
        ref,
        inputs: {
          portfolio_json: jsonPayload,
          commit_message: commitMessage,
        },
      }),
    });

    if (ghRes.status === 204) {
      return res.status(200).json({
        success: true,
        message: 'Update submitted to GitHub Actions. It will validate, commit to portfolio.json, and trigger Vercel auto-deploy within ~1 minute.',
        actionsUrl: `https://github.com/${repo}/actions/workflows/${workflow}`,
      });
    }

    const errText = await ghRes.text();
    return res.status(ghRes.status >= 400 ? ghRes.status : 502).json({
      success: false,
      message: `GitHub API rejected workflow dispatch (HTTP ${ghRes.status}). Check GITHUB_DISPATCH_TOKEN permissions (needs actions:write) and that ${workflow} exists on branch "${ref}".`,
      details: errText.slice(0, 300),
    });
  } catch (err) {
    return res.status(502).json({
      success: false,
      message: `Failed to reach GitHub API: ${err?.message || 'Network error'}`,
    });
  }
}
