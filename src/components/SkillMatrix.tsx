import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SKILL_CATEGORIES, CERTIFICATIONS, PERSONAL_INFO } from '../data';
import { skillMatches } from '../skills/skillSearch';
import { Code, Cpu, Layers, Settings, Search, Award, GraduationCap, ExternalLink } from 'lucide-react';

/** Short, unambiguous tab labels; the full category name goes in aria-label and title. */
const TAB_LABELS: Record<string, string> = {
  fullstack: 'Web',
  firmware: 'Firmware',
  hardware: 'Hardware/PCB',
  industrial: 'Industrial',
};

const LINKEDIN_CERTIFICATIONS_URL = `${PERSONAL_INFO.linkedin.replace(/\/$/, '')}/details/certifications/`;

export function SkillMatrix() {
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const reduceMotion = useReducedMotion();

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

  const visibleCategories = filteredCategories
    .map(cat => ({ ...cat, skills: cat.skills.filter(s => skillMatches(s, searchQuery)) }))
    .filter(cat => cat.skills.length > 0);

  const clearFilters = () => {
    setSearchQuery('');
    setActiveTab('all');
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
              type="search"
              aria-label="Buscar tecnología"
              placeholder="Buscar tecnología (ej: React, KiCad)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full sm:w-[220px]"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} aria-label="Limpiar búsqueda" className="text-slate-500 hover:text-slate-300 text-[10px] font-mono cursor-pointer">
                Limpiar
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div role="group" aria-label="Filtrar por categoría" className="flex bg-slate-950 p-1 rounded-xl border border-slate-900 overflow-x-auto whitespace-nowrap">
            <button
              type="button"
              aria-pressed={activeTab === 'all'}
              onClick={() => setActiveTab('all')}
              className={`text-xs font-mono px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'all' ? 'bg-emerald-500/10 text-emerald-400 font-medium' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Ver Todas
            </button>
            {SKILL_CATEGORIES.map(cat => (
              <button
                type="button"
                key={cat.id}
                aria-pressed={activeTab === cat.id}
                aria-label={cat.name}
                title={cat.name}
                onClick={() => setActiveTab(cat.id)}
                className={`text-xs font-mono px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === cat.id ? 'bg-emerald-500/10 text-emerald-400 font-medium' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {getCategoryIcon(cat.icon)}
                <span className="hidden sm:inline">{TAB_LABELS[cat.id] ?? cat.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bento Layout / Skill bars */}
      {visibleCategories.length === 0 ? (
        <div role="status" className="flex flex-col items-center gap-3 py-12 text-center border border-dashed border-slate-800 rounded-2xl">
          <p className="text-sm text-slate-400 font-mono">
            Sin resultados para <span className="text-slate-200">“{searchQuery.trim()}”</span>
            {activeTab !== 'all' && ' en esta categoría'}
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-mono px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors cursor-pointer"
          >
            Ver todas las habilidades
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleCategories.map((cat, idx) => (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 15 }}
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
                  {cat.skills.map(skill => (
                    <div key={skill.name} className="flex flex-col gap-1.5 group">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-slate-200 group-hover:text-emerald-400 transition-colors font-mono">
                          {skill.name}
                        </span>
                        <span className="text-[9px] text-emerald-500/60 font-mono flex items-center gap-1">
                          <span aria-hidden="true" className="w-1 h-1 rounded-full bg-emerald-500"></span>
                          Activo
                        </span>
                      </div>

                      {/* Static data-bus trace; one packet crosses it on hover (skipped with reduced motion) */}
                      <div aria-hidden="true" className="h-3 bg-slate-950 rounded-lg overflow-hidden border border-slate-900/60 relative flex items-center px-2 group-hover:border-emerald-500/20 transition-colors">
                        <div className="absolute inset-0 opacity-20 bg-[linear-gradient(90deg,rgba(16,185,129,0.15)_1px,transparent_1px)] bg-[size:8px_100%]"></div>
                        <div className="w-full h-[1px] bg-slate-800 group-hover:bg-emerald-900/60 transition-colors relative">
                          <div className="hidden motion-safe:group-hover:block motion-safe:animate-packet absolute top-1/2 -translate-y-1/2 w-16 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent blur-[1px]" />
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
        ))}
      </div>
      )}

      {/* Certifications and Studies subsection */}
      <div className="mt-6 bg-[#070c14] border border-slate-800 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="flex items-center gap-2.5 mb-6">
          <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/25 text-emerald-400">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-lg font-display font-bold text-white">Formación, Certificaciones y Educación Continua</h4>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Sólido know-how y aprendizaje permanente.{' '}
              <a
                href={LINKEDIN_CERTIFICATIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 underline-offset-2 hover:underline"
              >
                Ver certificados en LinkedIn
                <ExternalLink aria-hidden="true" className="w-3 h-3" />
              </a>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CERTIFICATIONS.map(cert => (
            <div 
              key={cert.name}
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
