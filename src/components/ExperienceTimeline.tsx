import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { EXPERIENCES } from '../data';
import { Briefcase, Calendar, CheckSquare, Layers, Wrench, CircleAlert, MapPin } from 'lucide-react';

export function ExperienceTimeline() {
  const [expandedId, setExpandedId] = useState<string | null>('freelance'); // default expanded

  return (
    <div className="flex flex-col gap-6">
      <div className="border-b border-slate-800/80 pb-4">
        <span className="text-xs font-mono text-emerald-400 tracking-widest uppercase">Trayectoria Profesional</span>
        <h3 className="text-2xl font-display font-bold text-white mt-0.5">Historial de Ingeniería</h3>
      </div>

      <div className="relative pl-6 sm:pl-8 flex flex-col gap-8">
        {/* Timeline main vertical line */}
        <div className="absolute left-[11px] sm:left-[15px] top-4 bottom-4 w-[2px] bg-gradient-to-b from-emerald-500/50 via-slate-800 to-slate-900"></div>

        {EXPERIENCES.map((exp, idx) => {
          const isExpanded = expandedId === exp.id;
          
          return (
            <div key={exp.id} className="relative group">
              {/* Timeline dot node */}
              <button
                onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                className={`absolute -left-[20px] sm:-left-[24px] top-1.5 w-5 h-5 rounded-full border-2 transition-all duration-300 flex items-center justify-center cursor-pointer ${
                  isExpanded 
                    ? 'bg-emerald-500 border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.5)] scale-110' 
                    : 'bg-[#090d16] border-slate-700 hover:border-emerald-500'
                }`}
              >
                <div className={`w-1.5 h-1.5 rounded-full ${isExpanded ? 'bg-white' : 'bg-transparent'}`}></div>
              </button>

              <div className="flex flex-col gap-2">
                <div 
                  onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <h4 className="text-lg font-display font-bold text-white tracking-tight group-hover:text-emerald-400 transition-colors">
                      {exp.role}
                    </h4>
                    <p className="text-sm text-emerald-400 font-medium font-mono flex items-center gap-1.5 mt-0.5">
                      <Briefcase className="w-3.5 h-3.5 shrink-0" />
                      {exp.company}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-slate-400 bg-slate-950/60 px-3 py-1.5 rounded-lg border border-slate-900 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      {exp.period}
                    </span>
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <div className="bg-slate-950/30 border border-slate-800/60 p-5 rounded-2xl mt-3 flex flex-col gap-4">
                        {/* Highlights list */}
                        <div className="flex flex-col gap-2.5">
                          {exp.description.map((bullet, bIdx) => (
                            <div key={bIdx} className="flex gap-3 items-start">
                              <CheckSquare className="w-4 h-4 text-emerald-400 mt-1 shrink-0" />
                              <p className="text-sm text-slate-300 leading-relaxed">
                                {bullet}
                              </p>
                            </div>
                          ))}
                        </div>

                        {/* Tech list for this role */}
                        <div className="pt-4 border-t border-slate-900 flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mr-1">
                            Habilidades aplicadas:
                          </span>
                          {exp.technologies.map((tech, tIdx) => (
                            <span 
                              key={tIdx} 
                              className="text-xs font-mono bg-slate-900/80 text-slate-300 border border-slate-800/80 px-2.5 py-1 rounded-md"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {!isExpanded && (
                  <p className="text-xs font-mono text-slate-500 mt-1 italic pl-1 cursor-pointer" onClick={() => setExpandedId(exp.id)}>
                    Haz clic para expandir actividades y tecnologías ({exp.description.length} hitos)...
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
