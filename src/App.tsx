import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PERSONAL_INFO
} from './data';
import { CyberPhysicalDiagram } from './components/CyberPhysicalDiagram';
import { ProjectSection } from './components/ProjectSection';
import { SkillMatrix } from './components/SkillMatrix';
import { ExperienceTimeline } from './components/ExperienceTimeline';
import { ContactForm } from './components/ContactForm';
import { SignalScope } from './components/SignalScope';
import {
  Binary,
  Linkedin,
  Github,
  Mail,
  Phone,
  MapPin,
  Download,
  MessageSquare,
  Cpu,
  CheckCircle2,
  Terminal,
  ArrowRight,
  Gauge,
  Boxes,
  Zap,
  Menu,
  X
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [terminalCommand, setTerminalCommand] = useState<string>('');
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    'Iniciando sistema de auditoria de Rodrigo Urquieta...',
    'Cargando módulos de Firmware (ESP32/PIC) [OK]',
    'Estableciendo conexión con Base de Datos PostgreSQL [OK]',
    'Inicializando panel de control de React 19 [OK]',
    'Listo para recibir comandos. Escribe "help" para ver las opciones disponibles.'
  ]);

  const handleTerminalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = terminalCommand.trim().toLowerCase();
    if (!cmd) return;

    let response = '';
    switch (cmd) {
      case 'help':
        response = 'Comandos: bio, contact, skills, clear';
        break;
      case 'bio':
        response = `Rodrigo Urquieta Carvajal. Residencia: ${PERSONAL_INFO.location}. Ingeniero de Software & Electrónica.`;
        break;
      case 'contact':
        response = `Email: ${PERSONAL_INFO.email} | WhatsApp: ${PERSONAL_INFO.phone}`;
        break;
      case 'skills':
        response = 'Full Stack JS, React, Node, PostgreSQL, C++, ESP32, PIC, KiCad, SOLIDWORKS, PLCs.';
        break;
      case 'clear':
        setTerminalLogs([]);
        setTerminalCommand('');
        return;
      default:
        response = `Comando no reconocido: "${cmd}". Escribe "help" para ver la lista de comandos.`;
    }

    setTerminalLogs(prev => [...prev, `> ${terminalCommand}`, response]);
    setTerminalCommand('');
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        const navHeight = 72; // Fixed navbar offset
        const elementPosition = el.getBoundingClientRect().top + window.scrollY;
        const offsetPosition = elementPosition - navHeight;

        window.scrollTo({
          top: Math.max(0, offsetPosition),
          behavior: 'smooth'
        });
      }
    }, 100);
  };

  return (
    <div className="min-h-screen bg-[#060a12] text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-300 font-sans antialiased circuit-grid pb-20">

      {/* Sleek Fixed Navbar */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-[#060a12]/80 backdrop-blur-md border-b border-slate-900/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 font-mono text-emerald-400 font-bold text-sm">
                RU
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              </div>
              <div>
                <span className="font-display font-bold text-white tracking-tight block text-sm leading-none">Rodrigo Urquieta</span>
                <span className="text-[10px] font-mono text-slate-400 block mt-1">Full-Stack & Electronics</span>
              </div>
            </div>

            {/* Desktop Nav Links */}
            <div className="hidden md:flex items-center gap-6">
              {[
                { label: 'Esquema Dev', target: 'playground' },
                { label: 'Simulaciones', target: 'osciloscopio' },
                { label: 'Proyectos', target: 'proyectos' },
                { label: 'Habilidades', target: 'habilidades' },
                { label: 'Trayectoria', target: 'trayectoria' },
                { label: 'Contacto', target: 'contacto' }
              ].map((link, idx) => (
                <button
                  key={idx}
                  onClick={() => scrollToSection(link.target)}
                  className="text-xs font-mono text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  {link.label}
                </button>
              ))}
            </div>

            {/* Desktop CTAs */}
            <div className="hidden md:flex items-center gap-3">
              <a
                href={PERSONAL_INFO.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs font-mono px-3.5 py-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all font-semibold"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Chat Activo
              </a>
            </div>

            {/* Mobile menu toggle */}
            <div className="md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-[#070c14] border-b border-slate-800"
            >
              <div className="px-4 pt-2 pb-6 flex flex-col gap-3.5">
                {[
                  { label: 'Esquema Dev', target: 'playground' },
                  { label: 'Simulaciones', target: 'osciloscopio' },
                  { label: 'Proyectos', target: 'proyectos' },
                  { label: 'Habilidades', target: 'habilidades' },
                  { label: 'Trayectoria', target: 'trayectoria' },
                  { label: 'Contacto', target: 'contacto' }
                ].map((link, idx) => (
                  <button
                    key={idx}
                    onClick={() => scrollToSection(link.target)}
                    className="text-sm font-mono text-slate-200 hover:text-emerald-400 text-left py-2.5 px-2 rounded-lg hover:bg-slate-900/60 transition-colors border-b border-slate-900/60 cursor-pointer w-full flex items-center justify-between"
                  >
                    <span>{link.label}</span>
                    <span className="text-slate-600 text-xs font-sans">→</span>
                  </button>
                ))}
                <a
                  href={PERSONAL_INFO.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 text-xs font-mono py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-bold"
                >
                  <MessageSquare className="w-4 h-4" /> Hablar por WhatsApp
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <header className="pt-32 pb-16 px-4 max-w-7xl mx-auto sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

          {/* Main Hero Presentation */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 text-emerald-400 font-mono text-[10px] uppercase tracking-widest self-start">
              <Binary className="w-3.5 h-3.5 animate-pulse" /> Sinergia Cyber-Física Completa
            </div>

            <div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold text-white tracking-tight leading-none">
                Rodrigo Urquieta
              </h1>
              <h2 className="text-xl sm:text-2xl font-mono text-emerald-400 font-medium mt-3">
                Full-Stack JavaScript Developer | SolidWorks CAD | Hardware & Firmware Developer
              </h2>
              <p className="text-base text-slate-400 mt-5 leading-relaxed max-w-xl">
                {PERSONAL_INFO.bio}
              </p>
            </div>

            {/* Quick Stats Bento */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-2">
              <div className="p-4 bg-slate-900/40 border border-slate-850 rounded-xl">
                <span className="block text-2xl font-mono font-bold text-white leading-none">10+</span>
                <span className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mt-1.5">Años de Experiencia Profesional</span>
              </div>
              <div className="p-4 bg-slate-900/40 border border-slate-850 rounded-xl">
                <span className="block text-2xl font-mono font-bold text-white leading-none">500+</span>
                <span className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mt-1.5">Equipos Diagnosticados y Reparados</span>
              </div>
              <div className="p-4 bg-slate-900/40 border border-slate-850 rounded-xl col-span-2 sm:col-span-1">
                <span className="block text-2xl font-mono font-bold text-white leading-none">100%</span>
                <span className="block text-[10px] font-mono text-slate-500 uppercase tracking-wider mt-1.5"> Funcional de Integración Física-Digital</span>
              </div>
            </div>

            {/* Main Action buttons */}
            <div className="flex flex-wrap gap-3.5 mt-2">
              <button
                onClick={() => scrollToSection('contacto')}
                className="px-5 py-3 rounded-xl font-mono text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 transition-all flex items-center gap-2 cursor-pointer"
              >
                Cotizar Proyecto <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => scrollToSection('proyectos')}
                className="px-5 py-3 rounded-xl font-mono text-xs font-bold bg-slate-900 text-slate-300 border border-slate-850 hover:bg-slate-850 transition-all flex items-center gap-2 cursor-pointer"
              >
                Ver Portafolio
              </button>
            </div>
          </div>

          {/* Interactive Micro Terminal Widget */}
          <div className="lg:col-span-5">
            <div className="bg-[#050912] border border-slate-850 rounded-2xl overflow-hidden shadow-[0_0_30px_rgba(16,185,129,0.03)] flex flex-col h-[320px]">

              {/* Terminal Window Header */}
              <div className="bg-slate-950 px-4 py-3 flex items-center justify-between border-b border-slate-900">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-red-500/80"></span>
                    <span className="w-3 h-3 rounded-full bg-yellow-500/80"></span>
                    <span className="w-3 h-3 rounded-full bg-green-500/80"></span>
                  </div>
                  <span className="text-xs font-mono text-slate-500 ml-2">rodrigo@root-pcb:~</span>
                </div>
                <span className="text-[9px] font-mono text-emerald-500 bg-emerald-950/40 border border-emerald-900/50 px-1.5 py-0.5 rounded">
                  SHELL INTERACTIVA
                </span>
              </div>

              {/* Terminal Outputs */}
              <div className="p-4 flex-1 overflow-y-auto font-mono text-xs text-emerald-400/90 space-y-2 flex flex-col justify-end">
                {terminalLogs.map((log, lIdx) => (
                  <p key={lIdx} className="leading-relaxed">
                    {log}
                  </p>
                ))}
              </div>

              {/* Terminal Input Form */}
              <form onSubmit={handleTerminalSubmit} className="bg-slate-950 border-t border-slate-900 p-3 flex gap-2">
                <span className="text-emerald-500 font-mono text-xs select-none pl-1">$</span>
                <input
                  type="text"
                  value={terminalCommand}
                  onChange={(e) => setTerminalCommand(e.target.value)}
                  placeholder="Escribe 'help', 'bio', 'skills' o 'contact'..."
                  className="bg-transparent text-xs text-white placeholder-slate-600 focus:outline-none flex-1 font-mono"
                />
                <button
                  type="submit"
                  className="text-emerald-400 hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

        </div>
      </header>

      {/* Main Sections Wrapper */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24">

        {/* Interactive Diagram Section */}
        <section id="playground" className="scroll-mt-24">
          <CyberPhysicalDiagram />
        </section>

        {/* Oscilloscope Signal Synthesizer Section */}
        <section id="osciloscopio" className="scroll-mt-24">
          <SignalScope />
        </section>

        {/* Catalog of Projects Section */}
        <section id="proyectos" className="scroll-mt-24">
          <ProjectSection />
        </section>

        {/* Skill Grid Bento Section */}
        <section id="habilidades" className="scroll-mt-24">
          <SkillMatrix />
        </section>

        {/* Professional History Timeline Section */}
        <section id="trayectoria" className="scroll-mt-24">
          <ExperienceTimeline />
        </section>

        {/* Dynamic Quote Matchmaker & Contact section */}
        <section id="contacto" className="scroll-mt-24">
          <div className="border-b border-slate-800/80 pb-4 mb-8">
            <span className="text-xs font-mono text-emerald-400 tracking-widest uppercase">Canales Directos</span>
            <h3 className="text-2xl font-display font-bold text-white mt-0.5">Hablemos de tu Proyecto</h3>
          </div>
          <ContactForm />
        </section>

      </main>

      {/* Clean elegant developer Footer */}
      <footer className="mt-24 border-t border-slate-900 pt-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center sm:text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono text-slate-500 block">
            © {new Date().getFullYear()} Rodrigo Urquieta Carvajal. Diseñado con precisión técnica.
          </span>
          <span className="text-[10px] font-mono text-slate-600 block mt-1">
            Quilicura, Santiago, Chile • WhatsApp & Email Activos
          </span>
        </div>

        <div className="flex items-center justify-center gap-4 text-xs font-mono">
          <a href={PERSONAL_INFO.linkedin} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-emerald-400 transition-colors">
            LinkedIn
          </a>
          <span className="text-slate-800">•</span>
          <a href={PERSONAL_INFO.github} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-emerald-400 transition-colors">
            GitHub
          </a>
          <span className="text-slate-800">•</span>
          <a href={`mailto:${PERSONAL_INFO.email}`} className="text-slate-500 hover:text-emerald-400 transition-colors">
            Email
          </a>
        </div>
      </footer>

    </div>
  );
}
