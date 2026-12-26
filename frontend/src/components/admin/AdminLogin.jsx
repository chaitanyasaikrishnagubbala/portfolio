import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaLock, FaUser, FaShieldAlt, FaArrowRight, FaExclamationTriangle } from 'react-icons/fa';
import { checkSession, login } from '../../services/authService';

const AdminLogin = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [envStatus, setEnvStatus] = useState({
    configured: true,
    apiAvailable: true,
    missing: [],
    vercelEnv: null,
  });
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    checkSession().then((session) => {
      if (!active) return;
      if (session.authenticated) {
        navigate('/admin', { replace: true });
        return;
      }
      setEnvStatus({
        configured: session.configured,
        apiAvailable: session.apiAvailable,
        missing: session.missing || [],
        vercelEnv: session.vercelEnv || null,
      });
      setStatusLoading(false);
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(username, password);
    setLoading(false);

    if (result.success) {
      navigate('/admin', { replace: true });
    } else {
      setError(result.error || 'Authentication failed. Please check your credentials.');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex items-center justify-center p-4 selection:bg-blue-500/30 selection:text-cyan-300 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md bg-slate-950/80 border border-white/10 rounded-2xl p-8 shadow-2xl backdrop-blur-xl relative z-10 space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 text-cyan-400 border border-cyan-500/30 shadow-glow-cyan mb-2">
            <FaShieldAlt className="text-3xl" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Portfolio <span className="text-gradient">Admin Panel</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Edit <code className="text-cyan-300">portfolio.json</code> and publish via GitHub Actions → Vercel
          </p>
        </div>

        {!statusLoading && !envStatus.apiAvailable && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-200 text-xs space-y-1.5 text-left">
            <div className="flex items-center gap-2 font-bold text-amber-300">
              <FaExclamationTriangle />
              <span>Admin API not running in this environment</span>
            </div>
            <p className="leading-relaxed">
              The serverless auth endpoint (<code className="text-white">/api/auth/login</code>) runs on Vercel (or locally via <code className="text-white">vercel dev</code>). No GitHub tokens or passwords are stored in browser code.
            </p>
          </div>
        )}

        {!statusLoading && envStatus.apiAvailable && !envStatus.configured && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-200 text-xs space-y-2 text-left">
            <div className="flex items-center gap-2 font-bold text-amber-300">
              <FaExclamationTriangle />
              <span>Environment Variables Not Loaded in This Deployment</span>
            </div>
            <p className="leading-relaxed">
              The live API ({envStatus.vercelEnv || 'current deployment'}) could not read:
            </p>
            <ul className="list-disc list-inside font-mono text-[11px] text-amber-100 space-y-0.5">
              {envStatus.missing.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
            <p className="leading-relaxed text-amber-100/90">
              If you already added them in Vercel, verify they are enabled for <strong>Production</strong> (no <code>VITE_</code> prefix) and click <strong>Deployments → Redeploy</strong> so this deployment picks them up.
            </p>
          </div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-mono text-center"
          >
            {error}
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <div>
            <label className="block text-xs font-mono text-slate-300 uppercase tracking-wider mb-2">
              Admin Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <FaUser className="text-sm" />
              </div>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                autoComplete="username"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900/90 border border-white/10 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder-slate-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-300 uppercase tracking-wider mb-2">
              Admin Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <FaLock className="text-sm" />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                autoComplete="current-password"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-900/90 border border-white/10 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder-slate-500 transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || statusLoading || (envStatus.apiAvailable && !envStatus.configured)}
            className="w-full mt-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold text-sm shadow-glow-blue hover:shadow-glow-purple transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white" />
            ) : (
              <>
                <span>Log In to Dashboard</span>
                <FaArrowRight className="text-xs" />
              </>
            )}
          </button>
        </form>

        <div className="pt-4 border-t border-white/10 text-center">
          <Link
            to="/"
            className="text-xs font-mono text-slate-400 hover:text-cyan-300 transition-colors"
          >
            ← Back to Public Portfolio
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default AdminLogin;
