import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PERSONAL_INFO } from '../data';
import { Mail, Phone, MapPin, Send, MessageSquare, Linkedin, Github, CheckCircle2, Award, ShieldCheck } from 'lucide-react';

export function ContactForm() {
  const [projectType, setProjectType] = useState<string>('firmware');
  const [projectScope, setProjectScope] = useState<string>('prototype');
  const [urgency, setUrgency] = useState<string>('immediate');
  const [matchScore, setMatchScore] = useState<number>(95);
  const [customMessage, setCustomMessage] = useState<string>('');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  // Compute a match percentage and description based on selectors
  useEffect(() => {
    let score = 90;
    if (projectType === 'firmware' && projectScope === 'prototype') score = 98;
    else if (projectType === 'hardware' && projectScope === 'retrofit') score = 99; // specialty in reverse engineering
    else if (projectType === 'automation' && projectScope === 'production') score = 95;
    else if (projectType === 'fullstack' && projectScope === 'prototype') score = 97;
    else if (projectType === 'fullstack' && projectScope === 'production') score = 92;
    else score = 94;

    setMatchScore(score);
  }, [projectType, projectScope, urgency]);

  const getMatchFeedback = () => {
    switch(projectType) {
      case 'firmware':
        return {
          title: "¡Sinergía Máxima Detectada!",
          desc: "Rodrigo posee más de 10 años desarrollando firmware C/C++ en ESP32 y PIC. Ideal para prototipado rápido con sensores analógicos (4-20mA), reducción de consumo y envío continuo de telemetría.",
          bullets: ["Programación RTOS multitarea", "Protocolos serie avanzados (I2C, SPI)", "Filtros digitales anti-ruido"]
        };
      case 'hardware':
        return {
          title: "¡Especialidad de Alto Calibre!",
          desc: "El rediseño y ruteo de PCBs complejas en KiCad o Altium Designer es su fuerte. Cuenta con laboratorio propio con microsoldadura SMD para ensamble y pruebas físicas inmediatas.",
          bullets: ["Ingeniería inversa sin esquemas", "Ruteo de alta densidad de componentes", "Cumplimiento térmico y mecánico"]
        };
      case 'automation':
        return {
          title: "¡Sólido Dominio Industrial!",
          desc: "Experiencia directa automatizando máquinas (como Ozonizadores y PRP clínicos) usando PLCs y pantallas HMI. Excelente capacidad de cableado de tableros y enclavamiento de seguridad.",
          bullets: ["Programación Ladder / HMI", "Variadores de frecuencia y servos", "Normas de protección eléctrica"]
        };
      case 'fullstack':
        return {
          title: "¡Despliegue Digital Moderno!",
          desc: "Capacidad para levantar servidores de base de datos relacional PostgreSQL, APIs robustas en Node.js/Express y hermosos dashboards dinámicos en React sincronizados en tiempo real.",
          bullets: ["Conexión de sensores a base de datos", "Visualizaciones fluidas con Recharts", "Despliegues seguros en la nube"]
        };
      default:
        return {
          title: "Compatibilidad Perfecta",
          desc: "Un perfil de espectro completo capaz de abarcar tanto la electrónica física como el software web para darte una solución unificada.",
          bullets: ["Un solo interlocutor técnico", "Diseño unificado de hardware/software", "Menores tiempos de integración"]
        };
    }
  };

  const matchDetails = getMatchFeedback();

  // Prefilled links
  const mailSubject = `Cotización de Proyecto: ${projectType.toUpperCase()}`;
  const mailBody = [
    'Hola Rodrigo,',
    '',
    `Tengo un proyecto del tipo ${projectType} (${projectScope}) con urgencia ${urgency}. Me gustaría conversar sobre cómo podemos trabajar juntos.`,
    '',
    `Mensaje adicional: ${customMessage}`,
    '',
    'Saludos.',
  ].join('\r\n');
  const mailtoLink = `mailto:${PERSONAL_INFO.email}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;

  const whatsappText = `Hola Rodrigo, vengo de tu portafolio. Tengo un proyecto de *${projectType.toUpperCase()}* con alcance *${projectScope}* y urgencia *${urgency}*. ¿Hablamos?`;
  const whatsappLink = `${PERSONAL_INFO.whatsapp}?text=${encodeURIComponent(whatsappText)}`;

  const copyEmailToClipboard = () => {
    navigator.clipboard.writeText(PERSONAL_INFO.email);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2500);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      {/* Interactive Project Matchmaker Column */}
      <div className="lg:col-span-7 bg-slate-900/30 border border-slate-850 rounded-2xl p-6 md:p-8 flex flex-col justify-between relative overflow-hidden">
        {/* Glowing background hint */}
        <div className="absolute top-0 left-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col gap-6">
          <div>
            <span className="text-xs font-mono text-emerald-400 tracking-widest uppercase">Motor de Compatibilidad</span>
            <h4 className="text-xl font-display font-bold text-white mt-1">Configura tu Requerimiento</h4>
            <p className="text-xs text-slate-400 mt-1">
              Selecciona los parámetros de tu proyecto y nuestro algoritmo medirá instantáneamente el índice de compatibilidad técnica con las destrezas de Rodrigo.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Project Type */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">Especialidad</label>
              <select 
                value={projectType} 
                onChange={(e) => setProjectType(e.target.value)}
                className="bg-slate-950 text-xs text-slate-200 border border-slate-800 rounded-xl p-2.5 focus:border-emerald-500/40 focus:outline-none cursor-pointer"
              >
                <option value="firmware">IoT / Firmware</option>
                <option value="hardware">Diseño de PCB / Hardware</option>
                <option value="automation">Automatización Industrial</option>
                <option value="fullstack">Desarrollo Web Full-Stack</option>
              </select>
            </div>

            {/* Scope */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">Alcance / Fase</label>
              <select 
                value={projectScope} 
                onChange={(e) => setProjectScope(e.target.value)}
                className="bg-slate-950 text-xs text-slate-200 border border-slate-800 rounded-xl p-2.5 focus:border-emerald-500/40 focus:outline-none cursor-pointer"
              >
                <option value="prototype">Prototipo Inicial Rápido</option>
                <option value="retrofit">Rediseño / Modernización</option>
                <option value="production">Despliegue Industrial Final</option>
              </select>
            </div>

            {/* Urgencia */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">Urgencia</label>
              <select 
                value={urgency} 
                onChange={(e) => setUrgency(e.target.value)}
                className="bg-slate-950 text-xs text-slate-200 border border-slate-800 rounded-xl p-2.5 focus:border-emerald-500/40 focus:outline-none cursor-pointer"
              >
                <option value="immediate">Alta prioridad (Inmediata)</option>
                <option value="medium">Planificación (Mediano plazo)</option>
              </select>
            </div>
          </div>

          {/* Match Score Display */}
          <div className="bg-slate-950/60 border border-slate-850 p-5 rounded-2xl flex flex-col md:flex-row items-center gap-5">
            {/* Large radial indicator */}
            <div className="relative shrink-0 flex items-center justify-center w-24 h-24 rounded-full border border-slate-850 bg-slate-900/40">
              <div className="text-center">
                <span className="text-2xl font-mono font-bold text-emerald-400">{matchScore}%</span>
                <span className="block text-[8px] text-slate-500 font-mono uppercase tracking-wider">Match Index</span>
              </div>
              <div className="absolute inset-1 border-2 border-emerald-500/20 rounded-full border-t-emerald-400 animate-spin" style={{ animationDuration: '8s' }}></div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <h5 className="font-display font-bold text-white text-sm">{matchDetails.title}</h5>
              </div>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                {matchDetails.desc}
              </p>
            </div>
          </div>

          {/* Matched features */}
          <div className="flex flex-col gap-2 bg-[#060a12]/80 p-4 rounded-xl border border-slate-900">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mb-1">Garantías técnicas de Rodrigo para este caso:</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {matchDetails.bullets.map((b, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="text-xs text-slate-300 font-mono truncate">{b}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Message Input */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-mono text-slate-400 uppercase tracking-wider flex justify-between">
              <span>Mensaje Adicional (Opcional)</span>
              <span className="text-[10px] text-slate-500 font-normal">Prefill en el Correo</span>
            </label>
            <textarea
              rows={2}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              placeholder="Ej: Hola Rodrigo, requiero rediseñar una tarjeta electrónica de control para una bomba de vacío y crear una app en React..."
              className="bg-slate-950 text-xs text-slate-200 border border-slate-800 rounded-xl p-3 focus:border-emerald-500/40 focus:outline-none w-full placeholder-slate-600 resize-none"
            />
          </div>
        </div>

        {/* Action triggers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-mono text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-all cursor-pointer text-center"
          >
            <MessageSquare className="w-4 h-4" /> Hablar por WhatsApp
          </a>

          <a
            href={mailtoLink}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-mono text-xs font-bold text-white bg-slate-950 hover:bg-slate-900 border border-slate-800 transition-all cursor-pointer text-center"
          >
            <Mail className="w-4 h-4 text-emerald-400" /> Generar Email
          </a>
        </div>
      </div>

      {/* Profile Card & Info Column */}
      <div className="lg:col-span-5 bg-slate-950 border border-slate-850 rounded-2xl p-6 md:p-8 flex flex-col justify-between">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4 border-b border-slate-900 pb-5">
            <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center font-display text-2xl font-bold text-emerald-400 shadow-inner">
              RU
            </div>
            <div>
              <h4 className="font-display font-bold text-white text-lg leading-snug">{PERSONAL_INFO.name}</h4>
              <p className="text-xs text-emerald-400 font-mono mt-0.5">Quilicura, Santiago, Chile</p>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <p className="text-sm text-slate-400 leading-relaxed">
              ¿Listo para dar el siguiente paso? Contáctame para discutir tus especificaciones técnicas, cotizar el desarrollo de un prototipo o agendar una consultoría de integración.
            </p>

            <div className="flex flex-col gap-3.5 mt-2">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/30 border border-slate-900">
                <Mail className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-mono text-slate-500 uppercase">Correo de Contacto</span>
                  <button 
                    onClick={copyEmailToClipboard}
                    className="text-xs text-slate-200 font-mono font-semibold truncate hover:text-emerald-400 cursor-pointer text-left w-full block"
                  >
                    {PERSONAL_INFO.email}
                  </button>
                </div>
                <button 
                  onClick={copyEmailToClipboard}
                  className="text-[10px] font-mono bg-slate-950 text-slate-400 border border-slate-850 px-2 py-1 rounded cursor-pointer hover:text-white"
                >
                  {isCopied ? '¡Copiado!' : 'Copiar'}
                </button>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/30 border border-slate-900">
                <Phone className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-mono text-slate-500 uppercase">WhatsApp / Teléfono</span>
                  <a href={PERSONAL_INFO.whatsapp} target="_blank" rel="noopener noreferrer" className="text-xs text-slate-200 font-mono font-semibold truncate hover:text-emerald-400">
                    {PERSONAL_INFO.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/30 border border-slate-900">
                <MapPin className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-mono text-slate-500 uppercase">Residencia</span>
                  <span className="text-xs text-slate-200 font-mono font-semibold">
                    {PERSONAL_INFO.location}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Social channels */}
        <div className="mt-8 pt-5 border-t border-slate-900/60 flex items-center justify-between gap-4">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Canales de Auditoría</span>
          <div className="flex items-center gap-3">
            <a
              href={PERSONAL_INFO.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 rounded-xl border border-slate-850 bg-slate-900/20 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/25 transition-all cursor-pointer"
              title="Visitar LinkedIn"
            >
              <Linkedin className="w-4 h-4" />
            </a>

            <a
              href={PERSONAL_INFO.github}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2.5 rounded-xl border border-slate-850 bg-slate-900/20 text-slate-400 hover:text-emerald-400 hover:border-emerald-500/25 transition-all cursor-pointer"
              title="Ver repositorios en GitHub"
            >
              <Github className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
