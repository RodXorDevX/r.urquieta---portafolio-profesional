import { Project, Experience, SkillCategory, Certification } from './types';

export const PERSONAL_INFO = {
  name: "Rodrigo Andrés Urquieta Carvajal",
  title: "Full-Stack Developer & Hardware Engineer",
  subtitle: "La sinergia perfecta entre el desarrollo de software moderno y la ingeniería de hardware de nivel industrial.",
  bio: "Soy un profesional multidisciplinario con +10 años de experiencia integrando mundos: desde el servicio técnico electrónico especializado, diseño de circuitos impresos (PCB), la programación de microcontroladores con el desarrollo de firmware eficiente, diseño CAD con Solidworks, hasta la creación de paneles web interactivos de alto rendimiento utilizando React, Node.js y bases de datos relacionales. Mi especialidad es traducir ideas complejas y requerimientos físicos en productos Hardware o Software funcionales, seguros y listos para producción.",
  email: "r.urquieta00@gmail.com",
  phone: "+56 9 7974 8655",
  location: "Quilicura, Santiago, Chile",
  linkedin: "https://www.linkedin.com/in/rodrigo-urquieta-c-11779579",
  github: "https://github.com/RodXorDevX",
  whatsapp: "https://wa.me/56979748655",
};

export const PROJECTS: Project[] = [
  {
    id: "market-fullstack",
    title: "E-Commerce Market Full-Stack",
    subtitle: "Arquitectura Desacoplada y Despliegue en la Nube",
    description: "Plataforma de comercio electrónico de alto rendimiento que conecta un frontend SPA optimizado y moderno con un backend robusto de administración. El sistema implementa operaciones CRUD completas de productos, gestión de inventario y sesiones de usuario con un diseño responsivo excelente.",
    type: "firmware", // can also be 'firmware' to match existing filter categories or 'automation' / 'hardware' / 'mixed'
    tags: ["React", "Vite", "Node.js", "Express.js", "JavaScript", "REST API", "Vercel"],
    specs: [
      "Frontend SPA responsivo construido con React, Vite y Tailwind CSS para máxima velocidad",
      "Backend modular basado en Node.js y Express con rutas limpias para la API de productos",
      "Estructura desacoplada preparada para despliegue en la nube (Vercel, Heroku o contenedores)",
      "Manejo de estado interactivo para filtrado, búsqueda e interactividad fluida de catálogo"
    ],
    metrics: "Desplegado en producción en Vercel con carga instantánea y API REST integrada.",
    interactiveSchema: "fullstack-api",
    githubUrl: "https://github.com/RodXorDevX/FrontEnd_Market_For_Deploy",
    demoUrl: "https://github.com/RodXorDevX/BackEnd_Market_For_Deploy",
    previewType: "marketplace" as any
  },
  {
    id: "iot-monitor",
    title: "Sistema IoT de Monitoreo Analógico",
    subtitle: "Integración de Sensores de Campo y Dashboard Web",
    description: "Diseño y despliegue de un ecosistema completo para medir y registrar variables industriales críticas en tiempo real. Un microcontrolador lee bucles de corriente industrial, procesa las señales en firmware de baja latencia y las transmite mediante WebSockets a un panel web moderno para telemetría interactiva.",
    type: "firmware",
    tags: ["React", "Express.js", "PostgreSQL", "ESP32", "Modbus", "4-20mA"],
    specs: [
      "Conversor analógico-digital (ADC) de precisión para lecturas de 4-20mA y 0-10V",
      "Filtrado digital por software para eliminar ruidos electromagnéticos industriales",
      "Transmisión inalámbrica segura y reconexión automática en caso de pérdida de señal",
      "Visualización en dashboard reactivo con alertas en tiempo real y persistencia en base de datos"
    ],
    metrics: "Exactitud de lectura de sensores del 99.4% con muestreos por debajo de los 50ms.",
    interactiveSchema: "sensor-to-db",
    githubUrl: "https://github.com/RodXorDevX/DRIVER_8-MOTOR_MEGA_DISTANCE_SENSOR_V1.0",
    demoUrl: "https://github.com/RodXorDevX",
    previewType: "chart"
  },
  {
    id: "ozone-machine",
    title: "Ozonizador de Aceites Industrial",
    subtitle: "Automatización de Proceso con HMI y Estructura CAD 3D",
    description: "Modelado mecánico en SOLIDWORKS y programación del algoritmo de automatización para una máquina de ozonización de aceites de grado industrial. Incorpora un controlador lógico programable (PLC) sincronizado con una interfaz hombre-máquina (HMI) para el control milimétrico de tiempos de reacción, flujos y niveles.",
    type: "automation",
    tags: ["SOLIDWORKS", "PLC DELTA", "Pantallas HMI", "Control Industrial", "CAD 3D"],
    specs: [
      "Modelado CAD 3D completo de la estructura de soporte, recipientes de reacción and ruteo de cañerías",
      "Programación de lógica de enclavamiento físico y protección térmica del generador de ozono",
      "Interfaz gráfica de usuario HMI interactiva para parametrización en tiempo real por operarios",
      "Integración de sensores de flujo y sensores de ozono MQ131 para monitoreo ambiental de seguridad"
    ],
    metrics: "Aumento del 40% en la eficiencia del ciclo de ozonización y automatización 100% autónoma.",
    interactiveSchema: "plc-to-hmi",
    githubUrl: "https://github.com/RodXorDevX/Arduino-MQ131-driver",
    demoUrl: "https://github.com/RodXorDevX/Arduino-MQ131-driver/blob/master/README.md",
    previewType: "plc"
  },
  {
    id: "prp-medical",
    title: "Equipo Plasma Rico en Plaquetas (PRP)",
    subtitle: "Diseño de Dispositivo Médico de Alta Precisión",
    description: "Participación destacada en el diseño electrónico, ruteo de PCB y firmware para un controlador de centrifugación de plasma rico en plaquetas (PRP). Incorpora un driver de potencia para controlar las revoluciones del motor y temporizar ciclos precisos de centrifugado clínico de forma segura.",
    type: "hardware",
    tags: ["KiCad", "MPLAB X", "Microcontroladores PIC", "Prototipado Médico", "Ruteo PCB"],
    specs: [
      "Esquemático electrónico de precisión y ruteo multicapa minimizando ruidos parasitarios",
      "Programación de firmware con temporización exacta y control de RPM de motores eléctricos",
      "Monitoreo de distancia / seguridad de la tapa para evitar accidentes durante la centrifugación masiva",
      "Fabricación física y ensamblaje de prototipo listo para validación de ambiente clínico"
    ],
    metrics: "Lanzamiento del prototipo funcional validado en tan solo 28 días desde la fase de diseño.",
    interactiveSchema: "pcb-routing",
    githubUrl: "https://github.com/RodXorDevX/DRIVER_8-MOTOR_MEGA_DISTANCE_SENSOR_V1.0",
    demoUrl: "https://github.com/RodXorDevX/DRIVER_8-MOTOR_MEGA_DISTANCE_SENSOR_V1.0/blob/main/README.md",
    previewType: "centrifuge"
  },
  {
    id: "ozone-retro",
    title: "Modernización de Equipos de Ozonoterapia",
    subtitle: "Ingeniería Inversa y Rediseño Electrónico",
    description: "Modernización completa de máquinas de ozonoterapia obsoletas. Se rediseñó el hardware para adaptarlo a componentes contemporáneos, se reescribió el firmware desde cero con el driver del sensor MQ131 para un control preciso de O3, y se desarrolló un software de conectividad remota.",
    type: "mixed" as any,
    tags: ["Altium Designer", "C/C++", "Firmware", "IoT", "MQ131 Driver", "Gestión de Arriendos"],
    specs: [
      "Ingeniería inversa de placas electrónicas de control descontinuadas y sin documentación",
      "Integración del driver especializado para sensores de gas MQ131 de ozono con calibración estable",
      "Rediseño y ensamble de PCBs más compactas utilizando soldadura SMD avanzada",
      "Control de licencias y tiempo de arriendo seguro mediante encriptación Modbus en el firmware"
    ],
    metrics: "Reducción del 55% en fallas técnicas post-mantenimiento y extensión de vida útil de 10 años.",
    interactiveSchema: "reverse-eng",
    githubUrl: "https://github.com/RodXorDevX/Arduino-MQ131-driver",
    demoUrl: "https://github.com/RodXorDevX/Arduino-MQ131-driver/blob/master/MQ131.h",
    previewType: "license"
  },
  {
    id: "pcb-rev",
    title: "Ingeniería Inversa de Tarjetas Industriales",
    subtitle: "Diagnóstico y Re-fabricación de Módulos Electrónicos",
    description: "Servicio de alta exigencia técnica destinado a recuperar maquinaria pesada y de laboratorio fuera de servicio debido a fallas en tarjetas electrónicas descontinuadas por los fabricantes originales.",
    type: "hardware",
    tags: ["KiCad", "Proteus", "Microsoldadura SMD", "Análisis de Fallas", "Instrumentación"],
    specs: [
      "Extracción manual de esquemáticos mediante trazado de pistas y mediciones pasivas",
      "Sustitución de componentes críticos obsoletos por equivalentes modernos de alta confiabilidad",
      "Fabricación de placas de repuesto idénticas para calzar milimétricamente en chasis existentes",
      "Pruebas de estrés eléctrico, térmico y aislamiento galvánico de alta tensión"
    ],
    metrics: "Recuperación exitosa de más de 80 equipos médicos e industriales de alta complejidad.",
    interactiveSchema: "diagnostics",
    githubUrl: "https://github.com/RodXorDevX",
    demoUrl: "https://github.com/RodXorDevX",
    previewType: "multimeter"
  }
];

export const EXPERIENCES: Experience[] = [
  {
    id: "freelance",
    role: "Desarrollador Independiente / Freelancer",
    company: "Proyectos de Ingeniería",
    period: "2012 - Actualidad",
    description: [
      "Desarrollo personalizado de soluciones de hardware, firmware y software para clientes de diversos sectores industriales y clínicos.",
      "Diseño, fabricación e implementación de sistemas IoT embebidos, controladores industriales, máquinas de automatización y sistemas de monitoreo y control remoto.",
      "Realización de ingeniería inversa de PCB complejas, diseño mecánico 3D y armado de prototipos listos para validación de mercado.",
      "Programación de paneles de administración web full-stack para conectar, supervisar y controlar sistemas físicos desde cualquier lugar."
    ],
    technologies: ["JavaScript", "React", "Node.js", "Express", "PostgreSQL", "ESP32", "C/C++", "KiCad", "SOLIDWORKS"],
    type: "mixed"
  },
  {
    id: "microkits",
    role: "Especialista de Servicio Técnico",
    company: "Microkits / Sociedad de Servicios en Tecnología e Importaciones Ltda.",
    period: "Enero 2022 - Septiembre 2024",
    description: [
      "Evaluación, diagnóstico avanzado y reparación de equipos estéticos complejos, maquinaria médica, instrumentación de laboratorio y tarjetas electrónicas de baja, media y alta tensión.",
      "Mantenimiento correctivo y preventivo de fuentes de poder conmutadas, variadores de frecuencia, controladores PLC, pantallas industriales HMI, encoders y sondas mineras de alta precisión.",
      "Uso experto de osciloscopios, analizadores de espectro, estaciones de soldadura convencional y microsoldadura SMD para soldaduras de componentes microscópicos.",
      "Trabajo de campo en ambientes de alta exigencia técnica resolviendo problemas críticos bajo presión para minimizar tiempos de inactividad de clientes."
    ],
    technologies: ["Instrumentación Avanzada", "Microsoldadura SMD", "PLCs", "Pantallas HMI", "Variadores de Frecuencia", "Análisis de Circuitos"],
    type: "hardware"
  },
  {
    id: "go3",
    role: "Desarrollador y Programador de Microcontroladores",
    company: "Go3 Advance S.P.A / Bantech Medical",
    period: "Marzo 2013 - Agosto 2016",
    description: [
      "Diseño y desarrollo de circuitos esquemáticos y trazados de PCB para prototipos biomédicos, equipos estéticos y de laboratorio con estándares de seguridad clínica.",
      "Programación y optimización de firmware de bajo nivel para microcontroladores PIC y Atmel en ensamblador y C++, utilizando MPLAB X, CCS PIC y Arduino.",
      "Integración avanzada de sensores analógicos, digitales y bioseñales (temperatura, flujo, electrodos, termopares, sensores ópticos).",
      "Diseño CAD de cajas protectoras y piezas mecánicas de soporte utilizando SOLIDWORKS para encaje perfecto de la electrónica."
    ],
    technologies: ["MPLAB X", "CCS PIC", "C/C++", "Atmel / Arduino", "KiCad", "SOLIDWORKS", "Sensores Biomédicos"],
    type: "mixed"
  },
  {
    id: "mundolab",
    role: "Servicio Técnico de Equipos de Laboratorio",
    company: "Mundolab S.A.",
    period: "2007 - Febrero 2011",
    description: [
      "Capacitación en terreno a profesionales de la salud y personal de laboratorio clínico para el uso seguro de tecnologías de diagnóstico.",
      "Mantenimiento técnico y calibración de sistemas ópticos, hidráulicos y térmicos de analizadores hematológicos y químicos.",
      "Fabricación e implementación de tarjetas de adaptación electrónica como repuestos alternativos autorizados ante quiebres de stock."
    ],
    technologies: ["Equipos Clínicos", "Sistemas de Diagnóstico", "Calibración Física", "Adaptadores Electrónicos"],
    type: "hardware"
  },
  {
    id: "insaut",
    role: "Técnico de Sistemas de Automatización",
    company: "Insaut Ltda.",
    period: "2002 - 2006",
    description: [
      "Instalación, cableado y puesta en marcha de tableros de fuerza y control, bancos de sensores y actuadores neumáticos/hidráulicos.",
      "Programación básica de controladores lógicos programables PLC (Siemens, Mitsubishi, Array) para automatización secuencial de procesos industriales.",
      "Mantenimiento preventivo planificado de variadores de frecuencia, servomotores y fuentes de poder."
    ],
    technologies: ["PLC Siemens", "PLC Mitsubishi", "Tableros Eléctricos", "Lógica de Relevadores", "Servomotores"],
    type: "hardware"
  }
];

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: "fullstack",
    name: "Desarrollo Web & Software",
    icon: "code",
    skills: [
      { name: "JavaScript / TypeScript", level: 90, note: "React, Node.js y lógica asíncrona" },
      { name: "React / Next.js", level: 85, note: "Arquitecturas interactivas, estados complejos y animaciones" },
      { name: "Node.js / Express.js", level: 88, note: "APIs REST seguras, WebSockets y servicios IoT" },
      { name: "Python", level: 80, note: "Scripts de automatización, análisis de datos y microservicios" },
      { name: "PostgreSQL / SQL", level: 82, note: "Bases de datos relacionales robustas, modelado y consultas optimizadas" },
      { name: "Tailwind CSS & HTML5", level: 90, note: "Diseño responsivo, animaciones fluidas e interfaces premium" }
    ]
  },
  {
    id: "firmware",
    name: "Firmware & Microcontroladores",
    icon: "cpu",
    skills: [
      { name: "C / C++ (Embebidos)", level: 88, note: "Programación directa de registros, punteros y gestión de memoria eficiente" },
      { name: "ESP32 & Arduino", level: 92, note: "Conectividad Wi-Fi, BLE, protocolos de red e integraciones IoT" },
      { name: "PIC (MPLAB X / CCS)", level: 85, note: "Microcontroladores de 8 y 16 bits, periféricos de hardware, timers" },
      { name: "Raspberry Pi & Linux", level: 80, note: "Sistemas embebidos, scripts en Python, configuración de red" },
      { name: "PlatformIO / VS Code", level: 85, note: "Entorno de desarrollo moderno para gestión eficiente de firmware" }
    ]
  },
  {
    id: "hardware",
    name: "Diseño de Hardware & PCB",
    icon: "layers",
    skills: [
      { name: "KiCad & Eagle", level: 90, note: "Ruteo multicapa de alta velocidad, esquemáticos y generación de Gerber" },
      { name: "Altium Designer", level: 80, note: "Diseño profesional avanzado, simulaciones de pista y modelado 3D" },
      { name: "SOLIDWORKS (CAD 3D)", level: 82, note: "Diseño mecánico de carcasas, cajas protectoras, piezas a medida y ensamble mecánico" },
      { name: "Microsoldadura SMD", level: 92, note: "Estaciones de aire caliente, microscopios, soldadura de encapsulados QFN/BGA" },
      { name: "Ingeniería Inversa de PCB", level: 88, note: "Reconstrucción completa de circuitos descontinuados sin planos originales" }
    ]
  },
  {
    id: "industrial",
    name: "Automatización & Protocolos",
    icon: "settings",
    skills: [
      { name: "PLCs (Delta, Siemens, etc.)", level: 82, note: "Programación Ladder, automatización secuencial, sistemas redundantes" },
      { name: "Pantallas HMI", level: 85, note: "Interfaces hombre-máquina gráficas, alarmas históricas y ajustes rápidos" },
      { name: "Protocolos Industriales", level: 88, note: "I2C, SPI, CAN, RS485, Modbus, RS232, 1-Wire" },
      { name: "Bucles de Corriente 4-20mA", level: 90, note: "Sensores analógicos estándar, acondicionamiento de señales y calibración" },
      { name: "Análisis de Fallas Eléctricas", level: 95, note: "Diagnóstico profundo de fuentes de poder, motores y equipos electromédicos" }
    ]
  }
];

export const CERTIFICATIONS: Certification[] = [
  {
    name: "Programación Full Stack JavaScript",
    institution: "Academia Desafío LATAM",
    period: "2024 - 2025"
  },
  {
    name: "Técnico Profesional en Electrónica",
    institution: "Colegio Industrial Vasco Núñez de Balboa",
    period: "1998 - 2001"
  },
  {
    name: "Ensamble de Dispositivos Médicos",
    institution: "Cursa Academy"
  },
  {
    name: "MATLAB OnRamp",
    institution: "MathWorks Academy"
  },
  {
    name: "Ingeniería de Prompts & Introducción a LLMs",
    institution: "SoloLearn"
  },
  {
    name: "Desarrollo Python & Machine Learning Basics",
    institution: "SoloLearn"
  },
  {
    name: "Ingeniería de Ejecución en Sonido",
    institution: "Instituto Profesional AIEP",
    period: "2009 - 2011"
  }
];
