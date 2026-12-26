/**
 * Admin session authentication via server-side HttpOnly cookies.
 * Zero credentials or tokens are stored in localStorage, sessionStorage, or the JS bundle.
 */

export const checkSession = async () => {
  try {
    const response = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        authenticated: false,
        configured: false,
        githubConfigured: false,
        apiAvailable: false,
        missing: [],
        user: null,
      };
    }

    const data = await response.json();
    return {
      authenticated: Boolean(data.authenticated),
      configured: Boolean(data.configured),
      githubConfigured: Boolean(data.githubConfigured),
      apiAvailable: true,
      missing: Array.isArray(data.missing) ? data.missing : [],
      vercelEnv: data.vercelEnv || null,
      user: data.user || null,
    };
  } catch {
    return {
      authenticated: false,
      configured: false,
      githubConfigured: false,
      apiAvailable: false,
      missing: [],
      vercelEnv: null,
      user: null,
    };
  }
};

export const login = async (username, password) => {
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ username: username.trim(), password }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        success: false,
        user: null,
        error:
          'Admin API endpoint (/api/auth/login) is unavailable in this environment. Deploy to Vercel or run "vercel dev" locally.',
      };
    }

    const data = await response.json();
    if (!response.ok || !data.success) {
      return {
        success: false,
        user: null,
        error: data.message || 'Authentication failed.',
      };
    }

    return {
      success: true,
      user: data.user,
      githubConfigured: Boolean(data.githubConfigured),
      error: null,
    };
  } catch (error) {
    return {
      success: false,
      user: null,
      error: error?.message || 'Network error while signing in.',
    };
  }
};

export const logout = async () => {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
    });
  } catch {
    // Best-effort cookie clear
  }
};
