import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { fetchPortfolioData } from '../services/portfolioService';

const PortfolioContext = createContext(null);

const emptyData = {
  meta: null,
  profile: null,
  skills: [],
  projects: [],
  certifications: [],
  education: [],
  achievements: [],
  experience: [],
  customSections: [],
};

export const PortfolioProvider = ({ children }) => {
  const [portfolio, setPortfolio] = useState(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadPortfolio = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPortfolioData();
      setPortfolio({
        ...data,
        // Public site only shows published custom sections
        customSections: (data.customSections || []).filter((s) => s.published !== false),
      });
    } catch (err) {
      console.error('[PortfolioContext] Failed to load portfolio.json:', err);
      setError(err?.message || 'Unable to load portfolio data.');
      setPortfolio(emptyData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio]);

  return (
    <PortfolioContext.Provider
      value={{
        ...portfolio,
        loading,
        error,
        refetch: loadPortfolio,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
};
