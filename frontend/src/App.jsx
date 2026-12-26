import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import Navbar from './components/Navbar';
import CustomCursor from './components/CustomCursor';
import BackgroundCanvas from './components/BackgroundCanvas';
import Hero from './components/Hero';
import About from './components/About';
import Skills from './components/Skills';
import Projects from './components/Projects';
import Achievements from './components/Achievements';
import Education from './components/Education';
import Certifications from './components/Certifications';
import Experience from './components/Experience';
import CustomSections from './components/CustomSections';
import Contact from './components/Contact';
import Footer from './components/Footer';
import AdminLogin from './components/admin/AdminLogin';
import AdminDashboard from './components/admin/AdminDashboard';

function PublicPortfolio() {
  const { error, refetch } = usePortfolio();

  return (
    <div className="relative min-h-screen bg-[#0B1120] text-slate-100 selection:bg-blue-500/30 selection:text-cyan-300">
      <BackgroundCanvas />
      <CustomCursor />
      <Navbar />

      {error && (
        <div className="relative z-20 max-w-4xl mx-auto pt-24 px-4">
          <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
            <span>Failed to load portfolio data: {error}</span>
            <button
              onClick={refetch}
              className="px-3 py-1 rounded-lg bg-red-500/20 border border-red-400/40 hover:bg-red-500/30 text-white font-semibold text-xs cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <main className="relative z-10">
        <Hero />
        <About />
        <Skills />
        <Projects />
        <Achievements />
        <Education />
        <Certifications />
        <Experience />
        <CustomSections />
        <Contact />
      </main>

      <Footer />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <PortfolioProvider>
              <PublicPortfolio />
            </PortfolioProvider>
          }
        />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/*" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
