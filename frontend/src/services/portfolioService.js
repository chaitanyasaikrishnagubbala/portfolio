/**
 * GitHub-backed Portfolio CMS service.
 *
 * Reads live published portfolio data directly from `/data/portfolio.json`
 * (stored at `frontend/public/data/portfolio.json` in the repo).
 * Publishes updates via the authenticated Vercel serverless endpoint
 * `/api/portfolio/update`, which dispatches the GitHub Actions workflow
 * `.github/workflows/update-portfolio.yml`. No GitHub tokens exist in the browser.
 */

const DATA_URL = '/data/portfolio.json';

const sortByOrder = (items) =>
  Array.isArray(items)
    ? [...items].sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
    : [];

export const normalizePortfolio = (raw) => {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Portfolio data file is empty or invalid.');
  }
  return {
    meta: raw.meta || { schemaVersion: 1, updatedAt: '' },
    profile: raw.profile || {},
    skills: sortByOrder(raw.skills),
    projects: sortByOrder(raw.projects),
    certifications: sortByOrder(raw.certifications),
    education: sortByOrder(raw.education),
    achievements: sortByOrder(raw.achievements),
    experience: sortByOrder(raw.experience),
    customSections: sortByOrder(raw.customSections),
  };
};

export const fetchPortfolioData = async () => {
  const response = await fetch(`${DATA_URL}?v=${Date.now()}`, {
    method: 'GET',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Failed to load ${DATA_URL} (HTTP ${response.status}).`);
  }

  const raw = await response.json();
  return normalizePortfolio(raw);
};

export const publishPortfolioToGitHub = async (portfolioData, commitMessage) => {
  try {
    const response = await fetch('/api/portfolio/update', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        portfolio: normalizePortfolio(portfolioData),
        commitMessage,
      }),
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok || !payload?.success) {
      return {
        success: false,
        message: null,
        actionsUrl: null,
        error:
          payload?.message ||
          `Publish request failed (HTTP ${response.status}). If running locally, use "vercel dev" or Download JSON.`,
      };
    }

    return {
      success: true,
      message: payload.message,
      actionsUrl: payload.actionsUrl || null,
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      message: null,
      actionsUrl: null,
      error: error?.message || 'Network error while reaching /api/portfolio/update.',
    };
  }
};

export const generateItemId = (prefix = 'item') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export const downloadPortfolioJson = (portfolioData) => {
  const normalized = normalizePortfolio(portfolioData);
  const blob = new Blob([JSON.stringify(normalized, null, 2) + '\n'], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'portfolio.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
