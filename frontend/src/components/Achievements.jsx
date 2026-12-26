import React from 'react';
import { motion } from 'framer-motion';
import { FaCode, FaMedal, FaGraduationCap } from 'react-icons/fa';
import { SiLeetcode, SiCodechef, SiSpringboot } from 'react-icons/si';
import { usePortfolio } from '../context/PortfolioContext';

const getCategoryIcon = (category) => {
  const lower = (category || '').toLowerCase();
  if (lower.includes('competitive') || lower.includes('codechef')) return SiCodechef;
  if (lower.includes('spring') || lower.includes('backend')) return SiSpringboot;
  if (lower.includes('academic')) return FaGraduationCap;
  if (lower.includes('full stack') || lower.includes('web')) return FaCode;
  return SiLeetcode;
};

const Achievements = () => {
  const { achievements, loading } = usePortfolio();

  return (
    <section id="achievements" className="py-24 relative z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16 space-y-4"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-amber-500/30 text-amber-400 text-xs font-mono">
            <span>MILESTONES & RECOGNITION</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Key <span className="text-gradient">Achievements</span>
          </h2>
          <p className="text-slate-400 text-base sm:text-lg">
            Track record of continuous problem-solving practice, academic consistency, and backend engineering milestones.
          </p>
        </motion.div>

        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-amber-400" />
          </div>
        )}

        {!loading && achievements && achievements.length > 0 && (
          <div className="relative max-w-4xl mx-auto">
            {/* Vertical Connecting Line */}
            <div className="absolute left-4 sm:left-1/2 top-4 bottom-4 w-0.5 bg-gradient-to-b from-blue-500 via-purple-500 to-amber-500 transform -translate-x-1/2 opacity-40" />

            <div className="space-y-12">
              {achievements.map((item, idx) => {
                const Icon = getCategoryIcon(item.category);
                const isEven = idx % 2 === 0;
                const highlights = Array.isArray(item.highlights) ? item.highlights : [];

                return (
                  <motion.div
                    key={item.id || idx}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, delay: idx * 0.1 }}
                    className={`relative flex flex-col sm:flex-row items-center ${
                      isEven ? 'sm:flex-row-reverse' : ''
                    }`}
                  >
                    {/* Timeline Center Node */}
                    <div className="absolute left-4 sm:left-1/2 transform -translate-x-1/2 w-9 h-9 rounded-full bg-slate-950 border-2 border-cyan-400 flex items-center justify-center shadow-glow-cyan z-20">
                      <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
                    </div>

                    {/* Timeline Card */}
                    <div className={`w-full sm:w-[calc(50%-2.5rem)] ml-12 sm:ml-0 ${
                      isEven ? 'sm:pr-4 text-left' : 'sm:pl-4 text-left'
                    }`}>
                      <div className="bg-glass-card rounded-2xl p-6 border border-white/10 hover:border-purple-500/40 transition-all duration-300 shadow-xl group">
                        
                        {/* Top Header */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`p-2 rounded-xl border ${item.color || 'text-amber-400 border-amber-500/40 bg-amber-500/10'}`}>
                              <Icon className="text-lg" />
                            </div>
                            <div>
                              <span className="text-[10px] font-mono text-slate-400 uppercase">{item.category}</span>
                              <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                                {item.title}
                              </h3>
                            </div>
                          </div>
                          {item.year && (
                            <span className="px-3 py-1 rounded-full bg-slate-900 border border-white/10 text-xs font-mono text-cyan-400 shrink-0">
                              {item.year}
                            </span>
                          )}
                        </div>

                        {/* Description */}
                        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-4">
                          {item.description}
                        </p>

                        {/* Bullet Highlights */}
                        {highlights.length > 0 && (
                          <div className="space-y-1.5 pt-3 border-t border-white/10">
                            {highlights.map((hl, hIdx) => (
                              <div key={hIdx} className="flex items-center gap-2 text-xs text-slate-400">
                                <FaMedal className="text-amber-400 text-xs shrink-0" />
                                <span>{hl}</span>
                              </div>
                            ))}
                          </div>
                        )}

                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {!loading && (!achievements || achievements.length === 0) && (
          <p className="text-center text-slate-500 font-mono text-sm py-8">
            No achievements added yet.
          </p>
        )}

      </div>
    </section>
  );
};

export default Achievements;
