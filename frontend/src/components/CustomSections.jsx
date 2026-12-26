import React from 'react';
import { motion } from 'framer-motion';
import { FaExternalLinkAlt, FaLayerGroup } from 'react-icons/fa';
import { usePortfolio } from '../context/PortfolioContext';

const CustomSections = () => {
  const { customSections, loading } = usePortfolio();

  if (loading || !customSections || customSections.length === 0) {
    return null;
  }

  return (
    <>
      {customSections.map((section) => {
        const sectionId = `section-${section.id}`;
        const items = Array.isArray(section.items) ? section.items : [];

        return (
          <section key={section.id} id={sectionId} className="py-24 relative z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="text-center max-w-3xl mx-auto mb-16 space-y-4"
              >
                {section.badge && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/80 border border-purple-500/30 text-purple-400 text-xs font-mono uppercase">
                    <span>{section.badge}</span>
                  </div>
                )}
                <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
                  <span className="text-gradient">{section.title}</span>
                </h2>
                {section.subtitle && (
                  <p className="text-slate-400 text-base sm:text-lg">{section.subtitle}</p>
                )}
              </motion.div>

              {items.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
                  {items.map((item, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.5, delay: idx * 0.08 }}
                      className="bg-glass-card rounded-2xl p-6 border border-white/10 hover:border-blue-500/40 transition-all duration-300 flex flex-col justify-between shadow-xl"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="p-2.5 rounded-xl bg-slate-900 border border-white/10 text-cyan-400">
                            <FaLayerGroup className="text-base" />
                          </div>
                          {item.tag && (
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[10px] font-mono">
                              {item.tag}
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-white leading-snug">{item.heading}</h3>
                        {item.description && (
                          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                      </div>

                      {item.link && (
                        <div className="mt-5 pt-3 border-t border-white/10">
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-300 hover:text-white transition-colors"
                          >
                            <span>Learn More</span>
                            <FaExternalLinkAlt className="text-[10px]" />
                          </a>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
};

export default CustomSections;
