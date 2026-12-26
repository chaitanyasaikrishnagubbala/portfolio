import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FaUserCheck, FaShareAlt, FaTools, FaFolderOpen, FaCertificate,
  FaGraduationCap, FaTrophy, FaBriefcase, FaLayerGroup,
  FaPlus, FaEdit, FaTrash, FaSignOutAlt, FaTimes, FaSave,
  FaExternalLinkAlt, FaSearch, FaSyncAlt, FaDownload, FaCopy,
  FaCloudUploadAlt, FaUndo, FaExclamationTriangle, FaCheckCircle
} from 'react-icons/fa';
import { checkSession, logout } from '../../services/authService';
import {
  fetchPortfolioData,
  publishPortfolioToGitHub,
  downloadPortfolioJson,
  generateItemId,
  normalizePortfolio,
} from '../../services/portfolioService';

const tabs = [
  { id: 'profile', label: 'Profile & Bio', icon: FaUserCheck, singular: 'Profile' },
  { id: 'socials', label: 'Social Links', icon: FaShareAlt, singular: 'Social Links' },
  { id: 'skills', label: 'Skills', icon: FaTools, singular: 'Skill' },
  { id: 'projects', label: 'Projects', icon: FaFolderOpen, singular: 'Project' },
  { id: 'certifications', label: 'Certifications', icon: FaCertificate, singular: 'Certification' },
  { id: 'education', label: 'Education', icon: FaGraduationCap, singular: 'Education' },
  { id: 'achievements', label: 'Achievements', icon: FaTrophy, singular: 'Achievement' },
  { id: 'experience', label: 'Opportunities', icon: FaBriefcase, singular: 'Opportunity' },
  { id: 'customSections', label: 'Custom Sections', icon: FaLayerGroup, singular: 'Section' },
];

const toPipeString = (val) => (Array.isArray(val) ? val.join(' | ') : val || '');
const fromPipeString = (val) =>
  Array.isArray(val)
    ? val
    : String(val || '')
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);

const toLineString = (val) => (Array.isArray(val) ? val.join('\n') : val || '');
const fromLineString = (val) =>
  Array.isArray(val)
    ? val
    : String(val || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

const inputCls =
  'w-full p-2.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-colors';
const labelCls = 'block text-[11px] font-mono text-slate-300 uppercase tracking-wide mb-1';

const AdminDashboard = () => {
  const navigate = useNavigate();

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [githubConfigured, setGithubConfigured] = useState(false);

  const [activeTab, setActiveTab] = useState('profile');
  const [publishedData, setPublishedData] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [dirty, setDirty] = useState(false);

  const [publishing, setPublishing] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');
  const [publishResult, setPublishResult] = useState(null);
  const [toast, setToast] = useState({ message: '', type: '' });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev.message === message ? { message: '', type: '' } : prev));
    }, 5000);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchPortfolioData();
      setPublishedData(data);
      setDraft(structuredClone(data));
      setDirty(false);
    } catch (err) {
      setLoadError(err?.message || 'Failed to load /data/portfolio.json');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    checkSession().then((session) => {
      if (!active) return;
      if (!session.authenticated) {
        navigate('/admin/login', { replace: true });
        return;
      }
      setUser(session.user);
      setGithubConfigured(session.githubConfigured);
      setAuthReady(true);
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    if (authReady && user) {
      loadData();
    }
  }, [authReady, user, loadData]);

  const handleLogout = async () => {
    if (dirty && !window.confirm('You have unpublished changes. Log out anyway?')) return;
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const updateDraft = (updater) => {
    setDraft((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      return next;
    });
    setDirty(true);
    setPublishResult(null);
  };

  const updateProfileField = (field, value) => {
    updateDraft((prev) => ({
      ...prev,
      profile: {
        ...(prev?.profile || {}),
        [field]: value,
      },
    }));
  };

  const handleDiscardDraft = () => {
    if (!publishedData) return;
    if (!window.confirm('Discard all unpublished changes and revert to live portfolio.json?')) return;
    setDraft(structuredClone(publishedData));
    setDirty(false);
    setPublishResult(null);
    showToast('Draft reverted to live portfolio.json');
  };

  const handlePublish = async () => {
    if (!draft) return;
    setPublishing(true);
    setPublishResult(null);

    const msg =
      commitMessage.trim() || `chore(content): update ${activeTab} via admin dashboard`;

    const res = await publishPortfolioToGitHub(draft, msg);
    setPublishing(false);

    if (res.success) {
      setPublishedData(structuredClone(normalizePortfolio(draft)));
      setDirty(false);
      setCommitMessage('');
      setPublishResult({ type: 'success', message: res.message, actionsUrl: res.actionsUrl });
      showToast('Published update to GitHub Actions!');
    } else {
      setPublishResult({ type: 'error', message: res.error, actionsUrl: null });
      showToast(res.error || 'Publish failed.', 'error');
    }
  };

  const handleCopyJson = async () => {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(normalizePortfolio(draft), null, 2) + '\n');
      showToast('portfolio.json copied to clipboard.');
    } catch {
      showToast('Could not copy automatically. Use Download JSON instead.', 'error');
    }
  };

  const getDefaultFormData = (tab) => {
    const nextOrder = ((draft?.[tab] || []).length || 0) + 1;
    switch (tab) {
      case 'skills':
        return { name: '', category: 'backend', level: 85, description: '', sortOrder: nextOrder };
      case 'projects':
        return {
          title: '',
          subtitle: '',
          description: '',
          longDescription: '',
          stackText: '',
          featuresText: '',
          architectureText: '',
          githubUrl: '',
          demoUrl: '',
          imageUrl: '',
          status: 'Completed',
          sortOrder: nextOrder,
        };
      case 'certifications':
        return {
          title: '',
          issuer: '',
          date: '',
          credentialUrl: '',
          description: '',
          sortOrder: nextOrder,
        };
      case 'education':
        return {
          degree: '',
          institution: '',
          location: '',
          duration: '',
          scoreLabel: 'CGPA',
          score: '',
          highlight: '',
          description: '',
          sortOrder: nextOrder,
        };
      case 'achievements':
        return {
          title: '',
          category: '',
          description: '',
          year: new Date().getFullYear().toString(),
          highlightsText: '',
          color: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
          sortOrder: nextOrder,
        };
      case 'experience':
        return {
          title: '',
          type: '',
          detailsText: '',
          color: 'from-blue-500/20 to-indigo-500/20 text-blue-400 border-blue-500/40',
          sortOrder: nextOrder,
        };
      case 'customSections':
        return {
          title: '',
          badge: '',
          subtitle: '',
          published: true,
          sortOrder: nextOrder,
          items: [{ heading: '', description: '', tag: '', link: '' }],
        };
      default:
        return {};
    }
  };

  const openModal = (item = null) => {
    setEditingItem(item);
    if (item) {
      const formatted = { ...item };
      if (activeTab === 'projects') {
        formatted.stackText = toPipeString(item.stack);
        formatted.featuresText = toPipeString(item.features);
        formatted.architectureText = toPipeString(item.architecture);
      } else if (activeTab === 'achievements') {
        formatted.highlightsText = toPipeString(item.highlights);
      } else if (activeTab === 'experience') {
        formatted.detailsText = toPipeString(item.details);
      } else if (activeTab === 'customSections') {
        formatted.items =
          Array.isArray(item.items) && item.items.length > 0
            ? item.items.map((it) => ({ heading: '', description: '', tag: '', link: '', ...it }))
            : [{ heading: '', description: '', tag: '', link: '' }];
      }
      setFormData(formatted);
    } else {
      setFormData(getDefaultFormData(activeTab));
    }
    setIsModalOpen(true);
  };

  const buildItem = (tab, raw) => {
    const id = editingItem?.id || generateItemId(tab.slice(0, 4));
    if (tab === 'skills') {
      return {
        id,
        name: raw.name?.trim() || '',
        category: raw.category || 'backend',
        level: Number(raw.level) || 80,
        description: raw.description?.trim() || '',
        sortOrder: Number(raw.sortOrder) || 0,
      };
    }
    if (tab === 'projects') {
      return {
        id,
        title: raw.title?.trim() || '',
        subtitle: raw.subtitle?.trim() || '',
        description: raw.description?.trim() || '',
        longDescription: raw.longDescription?.trim() || '',
        stack: fromPipeString(raw.stackText),
        features: fromPipeString(raw.featuresText),
        architecture: fromPipeString(raw.architectureText),
        githubUrl: raw.githubUrl?.trim() || '',
        demoUrl: raw.demoUrl?.trim() || '',
        imageUrl: raw.imageUrl?.trim() || '',
        status: raw.status || 'Completed',
        sortOrder: Number(raw.sortOrder) || 0,
      };
    }
    if (tab === 'certifications') {
      return {
        id,
        title: raw.title?.trim() || '',
        issuer: raw.issuer?.trim() || '',
        date: raw.date?.trim() || '',
        credentialUrl: raw.credentialUrl?.trim() || '',
        description: raw.description?.trim() || '',
        sortOrder: Number(raw.sortOrder) || 0,
      };
    }
    if (tab === 'education') {
      return {
        id,
        degree: raw.degree?.trim() || '',
        institution: raw.institution?.trim() || '',
        location: raw.location?.trim() || '',
        duration: raw.duration?.trim() || '',
        scoreLabel: raw.scoreLabel?.trim() || 'CGPA',
        score: raw.score?.trim() || '',
        highlight: raw.highlight?.trim() || '',
        description: raw.description?.trim() || '',
        sortOrder: Number(raw.sortOrder) || 0,
      };
    }
    if (tab === 'achievements') {
      return {
        id,
        title: raw.title?.trim() || '',
        category: raw.category?.trim() || '',
        description: raw.description?.trim() || '',
        year: raw.year?.trim() || '',
        highlights: fromPipeString(raw.highlightsText),
        color: raw.color || 'text-amber-400 border-amber-500/40 bg-amber-500/10',
        sortOrder: Number(raw.sortOrder) || 0,
      };
    }
    if (tab === 'experience') {
      return {
        id,
        title: raw.title?.trim() || '',
        type: raw.type?.trim() || '',
        details: fromPipeString(raw.detailsText),
        color: raw.color || 'from-blue-500/20 to-indigo-500/20 text-blue-400 border-blue-500/40',
        sortOrder: Number(raw.sortOrder) || 0,
      };
    }
    if (tab === 'customSections') {
      return {
        id,
        title: raw.title?.trim() || '',
        badge: raw.badge?.trim() || '',
        subtitle: raw.subtitle?.trim() || '',
        published: raw.published !== false,
        sortOrder: Number(raw.sortOrder) || 0,
        items: (raw.items || [])
          .map((it) => ({
            heading: (it.heading || '').trim(),
            description: (it.description || '').trim(),
            tag: (it.tag || '').trim(),
            link: (it.link || '').trim(),
          }))
          .filter((it) => it.heading),
      };
    }
    return raw;
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    const item = buildItem(activeTab, formData);

    updateDraft((prev) => {
      const list = Array.isArray(prev[activeTab]) ? prev[activeTab] : [];
      const nextList = editingItem
        ? list.map((existing) => (existing.id === editingItem.id ? item : existing))
        : [...list, item];
      nextList.sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0));
      return { ...prev, [activeTab]: nextList };
    });

    setIsModalOpen(false);
    showToast('Added to draft. Click "Publish to GitHub" to commit and deploy.');
  };

  const handleDelete = (id) => {
    if (!window.confirm('Remove this item from your draft? (Remember to click Publish to GitHub to commit.)')) return;
    updateDraft((prev) => ({
      ...prev,
      [activeTab]: (prev[activeTab] || []).filter((item) => item.id !== id),
    }));
    showToast('Removed from draft. Click "Publish to GitHub" to commit.');
  };

  const updateCustomItemField = (index, field, value) => {
    const nextItems = [...(formData.items || [])];
    nextItems[index] = { ...nextItems[index], [field]: value };
    setFormData({ ...formData, items: nextItems });
  };

  const addCustomItemRow = () => {
    setFormData({
      ...formData,
      items: [...(formData.items || []), { heading: '', description: '', tag: '', link: '' }],
    });
  };

  const removeCustomItemRow = (index) => {
    setFormData({
      ...formData,
      items: (formData.items || []).filter((_, i) => i !== index),
    });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-cyan-400" />
      </div>
    );
  }

  const currentTabMeta = tabs.find((t) => t.id === activeTab) || tabs[0];
  const isProfileTab = activeTab === 'profile' || activeTab === 'socials';
  const currentList = Array.isArray(draft?.[activeTab]) ? draft[activeTab] : [];
  const filteredList = currentList.filter((item) => {
    if (!searchTerm.trim()) return true;
    const s = searchTerm.toLowerCase();
    return (
      (item.title && item.title.toLowerCase().includes(s)) ||
      (item.name && item.name.toLowerCase().includes(s)) ||
      (item.degree && item.degree.toLowerCase().includes(s)) ||
      (item.institution && item.institution.toLowerCase().includes(s)) ||
      (item.category && item.category.toLowerCase().includes(s)) ||
      (item.issuer && item.issuer.toLowerCase().includes(s))
    );
  });

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col selection:bg-blue-500/30 selection:text-cyan-300">
      {/* Toast */}
      {toast.message && (
        <div
          className={`fixed top-5 right-5 z-[60] max-w-sm px-5 py-3 rounded-xl border shadow-2xl backdrop-blur-lg flex items-center gap-3 text-xs sm:text-sm font-semibold ${
            toast.type === 'error'
              ? 'bg-red-500/20 border-red-500/50 text-red-200'
              : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
          }`}
        >
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 bg-slate-950/85 border-b border-white/10 backdrop-blur-xl px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-extrabold text-lg shadow-glow-blue">
            A
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-tight">Admin Dashboard</h1>
            <p className="text-[11px] text-cyan-400 font-mono">GitHub JSON CMS → Auto Vercel Deploy</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={loadData}
            disabled={loading}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs font-mono text-slate-300 hover:text-white hover:border-cyan-500/40 transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Reload live portfolio.json"
          >
            <FaSyncAlt className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Reload</span>
          </button>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs font-mono text-slate-300 hover:text-white hover:border-cyan-500/40 transition-colors items-center gap-2"
          >
            <FaExternalLinkAlt className="text-xs" />
            <span>View Site</span>
          </a>

          <div className="hidden md:flex flex-col text-right">
            <span className="text-xs font-semibold text-white">{user?.username}</span>
            <span className="text-[10px] text-emerald-400 font-mono">HttpOnly Session</span>
          </div>

          <button
            onClick={handleLogout}
            className="px-3.5 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
          >
            <FaSignOutAlt />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Publish Bar */}
      <div className="bg-slate-900/90 border-b border-white/10 px-4 sm:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                dirty ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
              }`}
            />
            <span className={dirty ? 'text-amber-300' : 'text-emerald-300'}>
              {dirty ? 'Unpublished draft changes' : 'In sync with live portfolio.json'}
            </span>
            {!githubConfigured && (
              <span className="ml-2 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-200 text-[10px]">
                GITHUB_DISPATCH_TOKEN not set
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Commit message (optional)"
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              maxLength={100}
              className="w-48 sm:w-56 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              onClick={handleCopyJson}
              disabled={!draft}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Copy JSON"
            >
              <FaCopy className="text-[11px]" />
              <span className="hidden sm:inline">Copy</span>
            </button>
            <button
              onClick={() => draft && downloadPortfolioJson(draft)}
              disabled={!draft}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Download portfolio.json"
            >
              <FaDownload className="text-[11px]" />
              <span className="hidden sm:inline">JSON</span>
            </button>
            {dirty && (
              <button
                onClick={handleDiscardDraft}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
              >
                <FaUndo className="text-[11px]" />
                <span>Discard</span>
              </button>
            )}
            <button
              onClick={handlePublish}
              disabled={publishing || !draft || !dirty}
              className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white text-xs font-bold flex items-center gap-2 shadow-glow-cyan cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <FaCloudUploadAlt className={publishing ? 'animate-bounce' : ''} />
              <span>{publishing ? 'Dispatching...' : 'Publish to GitHub'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 gap-6">
        <aside className="w-full md:w-64 bg-slate-950/60 border border-white/10 rounded-2xl p-3 flex md:flex-col gap-1.5 overflow-x-auto shrink-0 shadow-xl h-fit md:sticky md:top-24">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const count = Array.isArray(draft?.[tab.id]) ? draft[tab.id].length : null;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearchTerm('');
                }}
                className={`w-full px-4 py-2.5 rounded-xl text-left font-medium text-xs sm:text-sm flex items-center gap-3 transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-glow-blue font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/80'
                }`}
              >
                <Icon className={`text-sm ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {count !== null && (
                  <span className="ml-auto px-2 py-0.5 rounded-full bg-slate-900 border border-white/10 text-[10px] font-mono text-slate-300">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <main className="flex-1 bg-glass-card rounded-2xl p-5 sm:p-8 border border-white/10 flex flex-col shadow-xl min-w-0 space-y-6">
          {loadError && (
            <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs flex items-start gap-3 text-left">
              <FaExclamationTriangle className="text-red-400 text-base shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Failed to Load Data</p>
                <p className="mt-0.5">{loadError}</p>
              </div>
            </div>
          )}

          {publishResult && (
            <div
              className={`p-4 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-3 text-left ${
                publishResult.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-red-500/15 border-red-500/40 text-red-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {publishResult.type === 'success' ? (
                  <FaCheckCircle className="text-emerald-400 text-base shrink-0 mt-0.5" />
                ) : (
                  <FaExclamationTriangle className="text-red-400 text-base shrink-0 mt-0.5" />
                )}
                <span>{publishResult.message}</span>
              </div>
              {publishResult.actionsUrl && (
                <a
                  href={publishResult.actionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-white font-semibold inline-flex items-center gap-1.5"
                >
                  <span>View Action Run</span>
                  <FaExternalLinkAlt className="text-[10px]" />
                </a>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10 text-left">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">{currentTabMeta.label}</h2>
              <p className="text-xs text-slate-400">
                Edits update your draft. Click <strong>Publish to GitHub</strong> to validate, commit <code className="text-cyan-300">portfolio.json</code>, and trigger Vercel deployment.
              </p>
            </div>

            {!isProfileTab && (
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-48">
                  <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs" />
                  <input
                    type="text"
                    placeholder="Filter..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <button
                  onClick={() => openModal(null)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold text-xs flex items-center gap-2 shadow-glow-blue hover:scale-105 transition-all cursor-pointer whitespace-nowrap"
                >
                  <FaPlus />
                  <span>Add {currentTabMeta.singular}</span>
                </button>
              </div>
            )}
          </div>

          {loading || !draft ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-cyan-400" />
            </div>
          ) : (
            <div className="text-left">
              {activeTab === 'profile' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Full Name *</label>
                      <input type="text" value={draft.profile.fullName || ''} onChange={(e) => updateProfileField('fullName', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Short Navbar Name</label>
                      <input type="text" value={draft.profile.shortName || ''} onChange={(e) => updateProfileField('shortName', e.target.value)} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Role / Headline *</label>
                    <input type="text" value={draft.profile.role || ''} onChange={(e) => updateProfileField('role', e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Hero Typing Titles (One per line)</label>
                    <textarea
                      rows={4}
                      value={toLineString(draft.profile.typingRoles)}
                      onChange={(e) => updateProfileField('typingRoles', fromLineString(e.target.value))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Professional Summary *</label>
                    <textarea rows={3} value={draft.profile.summary || ''} onChange={(e) => updateProfileField('summary', e.target.value)} className={inputCls} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>About Bio Paragraph 1</label>
                      <textarea rows={4} value={draft.profile.bio || ''} onChange={(e) => updateProfileField('bio', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>About Bio Paragraph 2</label>
                      <textarea rows={4} value={draft.profile.extendedBio || ''} onChange={(e) => updateProfileField('extendedBio', e.target.value)} className={inputCls} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>Degree</label>
                      <input type="text" value={draft.profile.educationDegree || ''} onChange={(e) => updateProfileField('educationDegree', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>College Short Name</label>
                      <input type="text" value={draft.profile.college || ''} onChange={(e) => updateProfileField('college', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Current CGPA</label>
                      <input type="text" value={draft.profile.cgpa || ''} onChange={(e) => updateProfileField('cgpa', e.target.value)} className={inputCls} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>College Full Name</label>
                      <input type="text" value={draft.profile.collegeFullName || ''} onChange={(e) => updateProfileField('collegeFullName', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Graduation Status</label>
                      <input type="text" value={draft.profile.graduationStatus || ''} onChange={(e) => updateProfileField('graduationStatus', e.target.value)} className={inputCls} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>Email</label>
                      <input type="email" value={draft.profile.email || ''} onChange={(e) => updateProfileField('email', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Location</label>
                      <input type="text" value={draft.profile.location || ''} onChange={(e) => updateProfileField('location', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>DSA Solved Badge</label>
                      <input type="text" value={draft.profile.dsaSolved || ''} onChange={(e) => updateProfileField('dsaSolved', e.target.value)} className={inputCls} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Availability Badge</label>
                      <input type="text" value={draft.profile.availabilityBadge || ''} onChange={(e) => updateProfileField('availabilityBadge', e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Resume URL (optional)</label>
                      <input type="url" placeholder="https://..." value={draft.profile.resumeUrl || ''} onChange={(e) => updateProfileField('resumeUrl', e.target.value)} className={inputCls} />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'socials' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>GitHub URL</label>
                    <input type="url" value={draft.profile.githubUrl || ''} onChange={(e) => updateProfileField('githubUrl', e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>LinkedIn URL</label>
                    <input type="url" value={draft.profile.linkedinUrl || ''} onChange={(e) => updateProfileField('linkedinUrl', e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>LeetCode URL</label>
                    <input type="url" value={draft.profile.leetcodeUrl || ''} onChange={(e) => updateProfileField('leetcodeUrl', e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>CodeChef URL</label>
                    <input type="url" value={draft.profile.codechefUrl || ''} onChange={(e) => updateProfileField('codechefUrl', e.target.value)} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>CodeChef Username</label>
                    <input type="text" value={draft.profile.codechefHandle || ''} onChange={(e) => updateProfileField('codechefHandle', e.target.value)} className={inputCls} />
                  </div>
                </div>
              )}

              {activeTab === 'skills' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredList.map((skill) => (
                    <div key={skill.id} className="bg-slate-950/80 border border-white/10 rounded-xl p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-white text-sm">{skill.name}</h3>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-white/10 text-cyan-300 capitalize shrink-0">
                            {skill.category === 'core' ? 'Core CS' : skill.category}
                          </span>
                        </div>
                        {skill.description && <p className="text-xs text-slate-400 mt-1 line-clamp-2">{skill.description}</p>}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-white/10">
                        <span className="text-[10px] font-mono text-slate-500">Order: {skill.sortOrder ?? 0}</span>
                        <div className="flex items-center gap-2">
                          <button onClick={() => openModal(skill)} className="p-1.5 rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 text-xs cursor-pointer"><FaEdit /></button>
                          <button onClick={() => handleDelete(skill.id)} className="p-1.5 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs cursor-pointer"><FaTrash /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredList.length === 0 && <p className="text-slate-500 text-center py-8 text-sm font-mono col-span-full">No skills found.</p>}
                </div>
              )}

              {activeTab === 'projects' && (
                <div className="grid grid-cols-1 gap-4">
                  {filteredList.map((project) => (
                    <div key={project.id} className="bg-slate-950/80 border border-white/10 rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="font-bold text-white text-base">{project.title}</h3>
                          <span className="px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-mono">
                            {project.status || 'Completed'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-2">{project.description}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(project.stack || []).map((tech, idx) => (
                            <span key={idx} className="px-2 py-0.5 bg-slate-900 border border-white/10 rounded text-[10px] font-mono text-cyan-300">
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                        <button onClick={() => openModal(project)} className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"><FaEdit /> Edit</button>
                        <button onClick={() => handleDelete(project.id)} className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"><FaTrash /> Delete</button>
                      </div>
                    </div>
                  ))}
                  {filteredList.length === 0 && <p className="text-slate-500 text-center py-8 text-sm font-mono">No projects found.</p>}
                </div>
              )}

              {activeTab === 'certifications' && (
                <div className="grid grid-cols-1 gap-4">
                  {filteredList.map((cert) => (
                    <div key={cert.id} className="bg-slate-950/80 border border-white/10 rounded-xl p-5 flex items-center justify-between gap-4">
                      <div>
                        <h3 className="font-bold text-white text-base">{cert.title}</h3>
                        <p className="text-xs text-slate-400">{cert.issuer} {cert.date ? `• ${cert.date}` : ''}</p>
                        {cert.description && <p className="text-xs text-slate-500 mt-1">{cert.description}</p>}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={() => openModal(cert)} className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500/20 text-xs font-semibold cursor-pointer">Edit</button>
                        <button onClick={() => handleDelete(cert.id)} className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-xs font-semibold cursor-pointer">Delete</button>
                      </div>
                    </div>
                  ))}
                  {filteredList.length === 0 && <p className="text-slate-500 text-center py-8 text-sm font-mono">No certifications found.</p>}
                </div>
              )}

              {activeTab === 'education' && (
                <div className="grid grid-cols-1 gap-4">
                  {filteredList.map((edu) => (
                    <div key={edu.id} className="bg-slate-950/80 border border-white/10 rounded-xl p-5 flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <h3 className="font-bold text-white text-base">{edu.degree}</h3>
                        <p className="text-xs text-cyan-400">{edu.institution} {edu.duration ? `(${edu.duration})` : ''}</p>
                        <p className="text-xs text-slate-400">{edu.scoreLabel}: <strong className="text-white">{edu.score}</strong></p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={() => openModal(edu)} className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500/20 text-xs font-semibold cursor-pointer">Edit</button>
                        <button onClick={() => handleDelete(edu.id)} className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-xs font-semibold cursor-pointer">Delete</button>
                      </div>
                    </div>
                  ))}
                  {filteredList.length === 0 && <p className="text-slate-500 text-center py-8 text-sm font-mono">No education records found.</p>}
                </div>
              )}

              {activeTab === 'achievements' && (
                <div className="grid grid-cols-1 gap-4">
                  {filteredList.map((ach) => (
                    <div key={ach.id} className="bg-slate-950/80 border border-white/10 rounded-xl p-5 flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-white text-base">{ach.title}</h3>
                          {ach.year && <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-amber-400 border border-amber-500/30">{ach.year}</span>}
                        </div>
                        <p className="text-xs text-slate-400">{ach.description}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={() => openModal(ach)} className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500/20 text-xs font-semibold cursor-pointer">Edit</button>
                        <button onClick={() => handleDelete(ach.id)} className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-xs font-semibold cursor-pointer">Delete</button>
                      </div>
                    </div>
                  ))}
                  {filteredList.length === 0 && <p className="text-slate-500 text-center py-8 text-sm font-mono">No achievements found.</p>}
                </div>
              )}

              {activeTab === 'experience' && (
                <div className="grid grid-cols-1 gap-4">
                  {filteredList.map((exp) => (
                    <div key={exp.id} className="bg-slate-950/80 border border-white/10 rounded-xl p-5 flex items-center justify-between gap-4">
                      <div>
                        <h3 className="font-bold text-white text-base">{exp.title}</h3>
                        <p className="text-xs text-cyan-400">{exp.type}</p>
                        <p className="text-xs text-slate-400 mt-1">{(exp.details || []).join(' • ')}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={() => openModal(exp)} className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500/20 text-xs font-semibold cursor-pointer">Edit</button>
                        <button onClick={() => handleDelete(exp.id)} className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-xs font-semibold cursor-pointer">Delete</button>
                      </div>
                    </div>
                  ))}
                  {filteredList.length === 0 && <p className="text-slate-500 text-center py-8 text-sm font-mono">No opportunity cards found.</p>}
                </div>
              )}

              {activeTab === 'customSections' && (
                <div className="grid grid-cols-1 gap-4">
                  {filteredList.map((sec) => (
                    <div key={sec.id} className="bg-slate-950/80 border border-white/10 rounded-xl p-5 flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-white text-base">{sec.title}</h3>
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                            sec.published !== false
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-slate-800 border-slate-600 text-slate-300'
                          }`}>
                            {sec.published !== false ? 'Published' : 'Draft'}
                          </span>
                        </div>
                        {sec.subtitle && <p className="text-xs text-slate-400">{sec.subtitle}</p>}
                        <p className="text-[11px] font-mono text-slate-500">{(sec.items || []).length} item(s) • Order: {sec.sortOrder ?? 0}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={() => openModal(sec)} className="px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 hover:bg-blue-500/20 text-xs font-semibold cursor-pointer">Edit</button>
                        <button onClick={() => handleDelete(sec.id)} className="px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-xs font-semibold cursor-pointer">Delete</button>
                      </div>
                    </div>
                  ))}
                  {filteredList.length === 0 && (
                    <p className="text-slate-500 text-center py-8 text-sm font-mono">
                      No custom sections yet. Click &quot;Add Section&quot; to add sections like Workshops or Open Source.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* CREATE / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-2xl bg-slate-900 border border-white/10 rounded-2xl p-6 shadow-2xl space-y-4 my-8 text-left"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-lg font-extrabold text-white">
                {editingItem ? 'Edit' : 'Add'} {currentTabMeta.singular}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer">
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              {activeTab === 'skills' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Skill Name *</label>
                      <input type="text" required value={formData.name || ''} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Category</label>
                      <select value={formData.category || 'backend'} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className={inputCls}>
                        <option value="languages">Programming</option>
                        <option value="backend">Backend</option>
                        <option value="database">Databases</option>
                        <option value="frontend">Frontend</option>
                        <option value="core">Core CS</option>
                        <option value="tools">Tools</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Proficiency (0-100)</label>
                      <input type="number" min={0} max={100} value={formData.level ?? 85} onChange={(e) => setFormData({ ...formData, level: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Sort Order</label>
                      <input type="number" value={formData.sortOrder ?? 0} onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Description</label>
                    <textarea rows={2} value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className={inputCls} />
                  </div>
                </>
              )}

              {activeTab === 'projects' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Project Title *</label>
                      <input type="text" required value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Subtitle / Type</label>
                      <input type="text" value={formData.subtitle || ''} onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Short Description *</label>
                    <textarea required rows={2} value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Long Description (Modal)</label>
                    <textarea rows={3} value={formData.longDescription || ''} onChange={(e) => setFormData({ ...formData, longDescription: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Technologies (Pipe &quot;|&quot; separated)</label>
                    <input type="text" placeholder="Java | Spring Boot | MySQL" value={formData.stackText || ''} onChange={(e) => setFormData({ ...formData, stackText: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Features (Pipe &quot;|&quot; separated)</label>
                    <input type="text" placeholder="REST API | Transactional Safety" value={formData.featuresText || ''} onChange={(e) => setFormData({ ...formData, featuresText: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Architecture Notes (Pipe &quot;|&quot; separated)</label>
                    <input type="text" placeholder="Eureka Server | API Gateway | OpenFeign" value={formData.architectureText || ''} onChange={(e) => setFormData({ ...formData, architectureText: e.target.value })} className={inputCls} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>GitHub URL</label>
                      <input type="url" value={formData.githubUrl || ''} onChange={(e) => setFormData({ ...formData, githubUrl: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Live Demo URL</label>
                      <input type="url" value={formData.demoUrl || ''} onChange={(e) => setFormData({ ...formData, demoUrl: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>Image URL (optional)</label>
                      <input type="url" value={formData.imageUrl || ''} onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Status</label>
                      <select value={formData.status || 'Completed'} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className={inputCls}>
                        <option value="Completed">Completed</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Production">Production</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Sort Order</label>
                      <input type="number" value={formData.sortOrder ?? 0} onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'certifications' && (
                <>
                  <div>
                    <label className={labelCls}>Certification Title *</label>
                    <input type="text" required value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className={inputCls} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>Issuer</label>
                      <input type="text" value={formData.issuer || ''} onChange={(e) => setFormData({ ...formData, issuer: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Date / Year</label>
                      <input type="text" value={formData.date || ''} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Sort Order</label>
                      <input type="number" value={formData.sortOrder ?? 0} onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Credential URL (optional)</label>
                    <input type="url" value={formData.credentialUrl || ''} onChange={(e) => setFormData({ ...formData, credentialUrl: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Description</label>
                    <textarea rows={2} value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className={inputCls} />
                  </div>
                </>
              )}

              {activeTab === 'education' && (
                <>
                  <div>
                    <label className={labelCls}>Degree *</label>
                    <input type="text" required value={formData.degree || ''} onChange={(e) => setFormData({ ...formData, degree: e.target.value })} className={inputCls} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Institution *</label>
                      <input type="text" required value={formData.institution || ''} onChange={(e) => setFormData({ ...formData, institution: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Location</label>
                      <input type="text" value={formData.location || ''} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Duration / Status</label>
                      <input type="text" placeholder="Third year, CSE, 5th semester" value={formData.duration || ''} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Score Label</label>
                      <input type="text" placeholder="CGPA" value={formData.scoreLabel || ''} onChange={(e) => setFormData({ ...formData, scoreLabel: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Score</label>
                      <input type="text" placeholder="9.16" value={formData.score || ''} onChange={(e) => setFormData({ ...formData, score: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Highlight</label>
                    <input type="text" value={formData.highlight || ''} onChange={(e) => setFormData({ ...formData, highlight: e.target.value })} className={inputCls} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="sm:col-span-3">
                      <label className={labelCls}>Description</label>
                      <textarea rows={2} value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Sort Order</label>
                      <input type="number" value={formData.sortOrder ?? 0} onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'achievements' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Title *</label>
                      <input type="text" required value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Category</label>
                      <input type="text" value={formData.category || ''} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Description</label>
                    <textarea rows={2} value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Highlights (Pipe &quot;|&quot; separated)</label>
                    <input type="text" value={formData.highlightsText || ''} onChange={(e) => setFormData({ ...formData, highlightsText: e.target.value })} className={inputCls} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Year</label>
                      <input type="text" value={formData.year || ''} onChange={(e) => setFormData({ ...formData, year: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Sort Order</label>
                      <input type="number" value={formData.sortOrder ?? 0} onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'experience' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Title *</label>
                      <input type="text" required value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Type / Subtitle</label>
                      <input type="text" value={formData.type || ''} onChange={(e) => setFormData({ ...formData, type: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Bullet Details (Pipe &quot;|&quot; separated)</label>
                    <input type="text" placeholder="Spring Boot | Microservices | MySQL" value={formData.detailsText || ''} onChange={(e) => setFormData({ ...formData, detailsText: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className={labelCls}>Sort Order</label>
                    <input type="number" value={formData.sortOrder ?? 0} onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })} className={inputCls} />
                  </div>
                </>
              )}

              {activeTab === 'customSections' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls}>Section Title *</label>
                      <input type="text" required placeholder="e.g. Open Source & Workshops" value={formData.title || ''} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Badge Text</label>
                      <input type="text" placeholder="e.g. EXTRA HIGHLIGHTS" value={formData.badge || ''} onChange={(e) => setFormData({ ...formData, badge: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>Subtitle</label>
                    <input type="text" value={formData.subtitle || ''} onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })} className={inputCls} />
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.published !== false}
                        onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                        className="rounded border-white/20 bg-slate-950"
                      />
                      <span>Published (visible on public portfolio)</span>
                    </label>
                    <div className="w-28">
                      <label className={labelCls}>Sort Order</label>
                      <input type="number" value={formData.sortOrder ?? 0} onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })} className={inputCls} />
                    </div>
                  </div>
                  <div className="space-y-3 pt-3 border-t border-white/10">
                    <div className="flex items-center justify-between">
                      <span className={labelCls}>Section Items</span>
                      <button type="button" onClick={addCustomItemRow} className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 cursor-pointer">
                        + Add Item
                      </button>
                    </div>
                    {(formData.items || []).map((item, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-white/10 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono text-slate-400">Item #{idx + 1}</span>
                          {(formData.items || []).length > 1 && (
                            <button type="button" onClick={() => removeCustomItemRow(idx)} className="text-[10px] text-red-400 hover:text-red-300 cursor-pointer">
                              Remove
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input type="text" placeholder="Heading" value={item.heading || ''} onChange={(e) => updateCustomItemField(idx, 'heading', e.target.value)} className={inputCls} />
                          <input type="text" placeholder="Tag (optional)" value={item.tag || ''} onChange={(e) => updateCustomItemField(idx, 'tag', e.target.value)} className={inputCls} />
                        </div>
                        <textarea rows={2} placeholder="Description" value={item.description || ''} onChange={(e) => updateCustomItemField(idx, 'description', e.target.value)} className={inputCls} />
                        <input type="url" placeholder="Link URL (optional)" value={item.link || ''} onChange={(e) => updateCustomItemField(idx, 'link', e.target.value)} className={inputCls} />
                      </div>
                    ))}
                  </div>
                </>
              )}

              <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-semibold shadow-glow-blue flex items-center gap-2 cursor-pointer"
                >
                  <FaSave />
                  <span>Save to Draft</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
