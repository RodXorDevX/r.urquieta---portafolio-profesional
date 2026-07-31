import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PROJECTS } from '../data';
import { Project } from '../types';
import { 
  ArrowUpRight, Cpu, Code, Settings, Layers, Star, CheckCircle, 
  Info, Github, ExternalLink 
} from 'lucide-react';
import { ProjectPreview } from './ProjectPreview';

export function ProjectSection() {
  const [filter, setFilter] = useState<string>('all');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const filteredProjects = PROJECTS.filter(p => {
    if (filter === 'all') return true;
    if (filter === 'software' && p.tags.includes('React')) return true;
    if (filter === 'firmware' && p.type === 'firmware') return true;
    if (filter === 'hardware' && p.type === 'hardware') return true;
    if (filter === 'automation' && p.type === 'automation') return true;
    return false;
  });

  const getIcon = (type: string) => {
    switch (type) {
      case 'firmware': return <Cpu className="w-4 h-4 text-emerald-400" />;
      case 'automation': return <Settings className="w-4 h-4 text-orange-400" />;
      case 'hardware': return <Layers className="w-4 h-4 text-amber-400" />;
      default: return <Code className="w-4 h-4 text-cyan-400" />;
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Filters Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div>
          <span className="text-xs font-mono text-emerald-400 tracking-widest uppercase">Especialidades</span>
          <h3 className="text-2xl font-display font-bold text-white mt-0.5">Catálogo de Proyectos</h3>
        </div>
        
        <div className="flex flex-wrap gap-1.5 bg-slate-950/60 p-1 rounded-xl border border-slate-900">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'firmware', label: 'IoT / Firmware' },
            { id: 'hardware', label: 'PCB / Hardware' },
            { id: 'automation', label: 'Automatización' },
            { id: 'software', label: 'Desarrollo Web' }
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => {
                setFilter(btn.id);
                setSelectedProject(null);
              }}
              className={`text-xs font-mono px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                filter === btn.id
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Projects */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredProjects.map((project, idx) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              key={project.id}
              onClick={() => setSelectedProject(selectedProject?.id === project.id ? null : project)}
              className={`bg-slate-900/40 border rounded-2xl p-5 hover:bg-slate-900/70 transition-all duration-300 flex flex-col justify-between cursor-pointer group ${
                selectedProject?.id === project.id 
                  ? 'border-emerald-500/40 bg-slate-900 shadow-[0_0_20px_rgba(16,185,129,0.05)]' 
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-850">
                    {getIcon(project.type)}
                    <span className="text-[10px] font-mono text-slate-300 uppercase tracking-widest">
                      {project.type === 'mixed' ? 'Ingeniería Híbrida' : project.type}
                    </span>
                  </div>
                  
                  {project.metrics && (
                    <span className="text-[10px] font-mono text-emerald-400/90 bg-emerald-950/40 border border-emerald-900/50 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Star className="w-2.5 h-2.5 fill-current" /> Validado
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="text-lg font-display font-bold text-white tracking-tight group-hover:text-emerald-400 transition-colors">
                    {project.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 font-mono">
                    {project.subtitle}
                  </p>
                  <p className="text-sm text-slate-300 mt-3 leading-relaxed line-clamp-3">
                    {project.description}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800/60 flex flex-col gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {project.tags.slice(0, 3).map((tag, i) => (
                    <span key={i} className="text-[10px] font-mono bg-slate-950 text-slate-400 border border-slate-800/80 px-2 py-0.5 rounded-md">
                      {tag}
                    </span>
                  ))}
                  {project.tags.length > 3 && (
                    <span className="text-[10px] font-mono text-slate-500 px-1 py-0.5">
                      +{project.tags.length - 3} más
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between mt-1 text-xs text-emerald-400/90 font-mono">
                  <span>{selectedProject?.id === project.id ? 'Ocultar detalles ▲' : 'Ver especificaciones ▼'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Expanded Specifications Panel */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="overflow-hidden bg-[#070c14] border border-emerald-500/20 rounded-2xl p-6"
          >
            <div className="flex flex-col lg:flex-row justify-between gap-6">
              <div className="flex-1 flex flex-col gap-4">
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 tracking-widest uppercase">Ficha Técnica Detallada</span>
                  <h4 className="text-xl font-display font-bold text-white mt-0.5">{selectedProject.title}</h4>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">{selectedProject.subtitle}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                  {selectedProject.specs?.map((spec, i) => (
                    <div key={i} className="flex gap-2.5 items-start p-3 rounded-xl bg-slate-900/30 border border-slate-900">
                      <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <span className="text-xs text-slate-300 leading-relaxed">{spec}</span>
                    </div>
                  ))}
                </div>

                {/* Animated Interactive Project Preview / Simulation */}
                <ProjectPreview 
                  projectId={selectedProject.id} 
                  previewType={selectedProject.previewType} 
                />
              </div>

              {/* Sidebar stats/metrics of selected project */}
              <div className="lg:w-[320px] bg-slate-900/60 p-5 rounded-xl border border-slate-800 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-4">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1.5 mb-2">
                      <Info className="w-3.5 h-3.5 text-emerald-400" /> Rendimiento & Impacto
                    </span>
                    <p className="text-sm font-mono text-white leading-relaxed">
                      "{selectedProject.metrics || 'Prototipo robusto, diseñado bajo estándares industriales con redundancia eléctrica.'}"
                    </p>
                  </div>

                  <div>
                    <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Stack Tecnológico</div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedProject.tags.map((tag, i) => (
                        <span key={i} className="text-[10px] font-mono bg-emerald-950/20 text-emerald-400 border border-emerald-900/30 px-2 py-0.5 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Project Links Section */}
                {(selectedProject.githubUrl || selectedProject.demoUrl) && (
                  <div className="flex flex-col gap-2 mt-2 pt-4 border-t border-slate-800/80">
                    <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-1">Enlaces del Proyecto</div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      {selectedProject.githubUrl && (
                        <a
                          href={selectedProject.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-850 hover:border-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-mono transition-all cursor-pointer"
                        >
                          <Github className="w-3.5 h-3.5 text-slate-400" /> Código
                        </a>
                      )}
                      {selectedProject.demoUrl && (
                        <a
                          href={selectedProject.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs font-mono transition-all cursor-pointer font-bold shadow-[0_0_10px_rgba(16,185,129,0.05)]"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-emerald-400" /> Demo
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
