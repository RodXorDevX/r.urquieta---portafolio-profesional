import React, { useState } from 'react';
import { motion } from 'motion/react';
import { SKILL_CATEGORIES, CERTIFICATIONS } from '../data';
import { Code, Cpu, Layers, Settings, Search, Award, GraduationCap, ArrowRight } from 'lucide-react';

export function SkillMatrix() {
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'code': return <Code className="w-4 h-4" />;
      case 'cpu': return <Cpu className="w-4 h-4" />;
      case 'layers': return <Layers className="w-4 h-4" />;
      default: return <Settings className="w-4 h-4" />;
    }
  };

  const filteredCategories = SKILL_CATEGORIES.filter(cat => {
    if (activeTab === 'all') return true;
    return cat.id === activeTab;
  });

  // Flat list of all matching skills for search
  const matchesSearch = (skillName: string) => {
    if (!searchQuery) return true;
    return skillName.toLowerCase().includes(searchQuery.toLowerCase());
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Header and Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <span className="text-xs font-mono text-emerald-400 tracking-widest uppercase">Competencias Avanzadas</span>
          <h3 className="text-2xl font-display font-bold text-white mt-0.5">Matriz de Habilidades</h3>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          {/* Search bar */}
          <div className="relative flex items-center bg-slate-950 rounded-xl border border-slate-850 px-3 py-1.5 focus-within:border-emerald-500/40 transition-all">
            <Search className="w-4 h-4 text-slate-500 mr-2 shrink-0" />
            <input
              type="text"
              placeholder="Buscar tecnología (ej: React, KiCad)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full sm:w-[220px]"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-slate-500 hover:text-slate-300 text-[10px] font-mono cursor-pointer">
                Limpiar
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-900 overflow-x-auto whitespace-nowrap">
            <button
              onClick={() => setActiveTab('all')}
              className={`text-xs font-mono px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'all' ? 'bg-emerald-500/10 text-emerald-400 font-medium' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Ver Todas
            </button>
            {SKILL_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveTab(cat.id)}
                className={`text-xs font-mono px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === cat.id ? 'bg-emerald-500/10 text-emerald-400 font-medium' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {getCategoryIcon(cat.icon)}
                <span className="hidden sm:inline">{cat.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bento Layout / Skill bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredCategories.map((cat, idx) => {
          const matchedSkills = cat.skills.filter(s => matchesSearch(s.name));
          
          if (matchedSkills.length === 0) return null;

          return (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              key={cat.id}
              className="bg-slate-900/30 border border-slate-850 rounded-2xl p-6 flex flex-col gap-5 justify-between"
            >
              <div>
                <div className="flex items-center gap-2.5 text-emerald-400 font-mono text-sm border-b border-slate-800/50 pb-3">
                  <div className="p-1.5 rounded-lg bg-emerald-950/40 border border-emerald-900/40">
                    {getCategoryIcon(cat.icon)}
                  </div>
                  <h4 className="font-display font-bold text-white text-base">{cat.name}</h4>
                </div>

                <div className="flex flex-col gap-4.5 mt-4">
                  {matchedSkills.map((skill, sIdx) => (
                    <div key={sIdx} className="flex flex-col gap-1.5 group">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200 group-hover:text-emerald-400 transition-colors font-mono">
                          {skill.name}
                        </span>
                        <span className="text-[9px] text-emerald-500/60 font-mono flex items-center gap-1">
                          <span className="w-1 h-1 rounded-full bg-emerald-500 animate-ping"></span>
                          Activo
                        </span>
                      </div>

                      {/* Animated transmission trace / data bus link */}
                      <div className="h-3 bg-slate-950 rounded-lg overflow-hidden border border-slate-900/60 relative flex items-center px-2 group-hover:border-emerald-500/20 transition-colors">
                        {/* Grid lines inside trace */}
                        <div className="absolute inset-0 opacity-20 bg-[linear-gradient(90deg,rgba(16,185,129,0.15)_1px,transparent_1px)] bg-[size:8px_100%]"></div>
                        
                        {/* Pulse track line */}
                        <div className="w-full h-[1px] bg-slate-800 relative">
                          {/* Animated glowing packets */}
                          <motion.div
                            animate={{
                              left: ["-20%", "120%"],
                            }}
                            transition={{
                              duration: 2.5 + (sIdx % 3) * 0.6,
                              repeat: Infinity,
                              ease: "linear",
                            }}
                            className="absolute top-1/2 -translate-y-1/2 w-16 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent blur-[1px]"
                          />
                          
                          {/* Secondary high-speed micro-packet */}
                          <motion.div
                            animate={{
                              left: ["-10%", "110%"],
                            }}
                            transition={{
                              duration: 1.5 + (sIdx % 2) * 0.4,
                              repeat: Infinity,
                              ease: "linear",
                              delay: 0.3,
                            }}
                            className="absolute top-1/2 -translate-y-1/2 w-4 h-[2px] bg-gradient-to-r from-transparent via-emerald-300 to-transparent blur-[0.5px]"
                          />
                        </div>
                      </div>

                      {skill.note && (
                        <span className="text-[10px] text-slate-500 font-mono leading-relaxed mt-0.5 pl-0.5">
                          ↳ {skill.note}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Certifications and Studies subsection */}
      <div className="mt-6 bg-[#070c14] border border-slate-800 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="flex items-center gap-2.5 mb-6">
          <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/25 text-emerald-400">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-lg font-display font-bold text-white">Formación, Certificaciones y Educación Continua</h4>
            <p className="text-xs text-slate-400 font-mono mt-0.5">Sólido respaldo académico y autoaprendizaje permanente en vanguardia tecnológica</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CERTIFICATIONS.map((cert, idx) => (
            <div 
              key={idx} 
              className="bg-slate-900/20 border border-slate-900 hover:border-slate-800 p-4 rounded-xl flex items-start gap-3 hover:bg-slate-900/30 transition-all duration-300"
            >
              <div className="mt-0.5 p-1 rounded bg-slate-950 text-emerald-400 border border-slate-800">
                <Award className="w-4 h-4 shrink-0" />
              </div>

              <div className="flex-1 min-w-0">
                <h5 className="text-sm font-semibold text-slate-100 leading-tight">
                  {cert.name}
                </h5>
                <p className="text-xs text-slate-400 mt-1 flex items-center justify-between font-mono">
                  <span className="truncate">{cert.institution}</span>
                  {cert.period && (
                    <span className="text-[10px] text-slate-500 shrink-0 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-900 ml-1">
                      {cert.period}
                    </span>
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
