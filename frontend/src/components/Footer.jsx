import React from 'react';
import { Link } from 'react-router-dom';
import { FaGithub, FaLinkedin, FaEnvelope, FaChevronUp, FaHeart } from 'react-icons/fa';
import { SiLeetcode, SiCodechef, SiGithub, SiReact } from 'react-icons/si';
import { usePortfolio } from '../context/PortfolioContext';

const Footer = () => {
  const { profile } = usePortfolio();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const fullName = profile?.fullName || 'Gubbala Chaitanya Sai Krishna';
  const role = profile?.role || 'Java Backend Developer | Aspiring Software Engineer';
  const email = profile?.email || 'chaitanyasaikrishnagubbala@gmail.com';
  const githubUrl = profile?.githubUrl || 'https://github.com/chaitanyasaikrishnagubbala';
  const linkedinUrl = profile?.linkedinUrl || 'https://www.linkedin.com/in/chaitanya-sai-krishna-gubbala-01775a343/';
  const leetcodeUrl = profile?.leetcodeUrl || 'https://leetcode.com/u/Chaitanya_-4123/';
  const codechefUrl = profile?.codechefUrl || (profile?.codechefHandle ? `https://www.codechef.com/users/${profile.codechefHandle}` : 'https://www.codechef.com/users/chaitanya_ssai');

  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#0B1120]/90 backdrop-blur-md pt-12 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-white/10 text-center md:text-left">
          
          {/* Brand Info */}
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white tracking-tight">{fullName}</h3>
            <p className="text-xs text-slate-400 font-mono">{role}</p>
          </div>

          {/* Social Links Bar */}
          <div className="flex items-center gap-3">
            <a href={githubUrl} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:text-white hover:border-blue-500 transition-all cursor-pointer" aria-label="GitHub">
              <FaGithub className="text-lg" />
            </a>
            <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:text-blue-400 hover:border-blue-500 transition-all cursor-pointer" aria-label="LinkedIn">
              <FaLinkedin className="text-lg" />
            </a>
            <a href={leetcodeUrl} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:text-amber-400 hover:border-amber-500 transition-all cursor-pointer" aria-label="LeetCode">
              <SiLeetcode className="text-lg" />
            </a>
            <a href={codechefUrl} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:text-orange-400 hover:border-orange-500 transition-all cursor-pointer" aria-label="CodeChef">
              <SiCodechef className="text-lg" />
            </a>
            <a href={`mailto:${email}`} className="p-2.5 rounded-xl bg-slate-900 border border-white/10 text-slate-300 hover:text-cyan-400 hover:border-cyan-500 transition-all cursor-pointer" aria-label="Email">
              <FaEnvelope className="text-lg" />
            </a>
          </div>

          {/* Back to Top Button */}
          <button
            onClick={scrollToTop}
            className="p-3 rounded-xl bg-slate-900 border border-white/10 hover:border-cyan-500/50 text-cyan-400 hover:bg-slate-800 transition-all flex items-center gap-2 text-xs font-mono cursor-pointer"
          >
            <span>Back to Top</span>
            <FaChevronUp />
          </button>
        </div>

        {/* Bottom Copyright & Tech Stack Mention */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-1.5 font-medium">
            <span>Made with</span>
            <FaHeart className="text-red-500 animate-pulse text-xs" />
            <span>using</span>
            <span className="text-cyan-400 font-semibold flex items-center gap-1">
              <SiReact className="text-xs" /> React
            </span>
            <span>+</span>
            <span className="text-slate-200 font-semibold flex items-center gap-1">
              <SiGithub className="text-xs" /> GitHub + Vercel
            </span>
          </div>

          <div className="font-mono text-slate-500 flex items-center gap-3">
            <span>© {new Date().getFullYear()} {fullName}. All rights reserved.</span>
            <span>•</span>
            <Link to="/admin/login" className="hover:text-cyan-400 transition-colors underline decoration-dashed">Admin Login</Link>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
