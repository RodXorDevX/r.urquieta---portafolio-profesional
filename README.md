# 🚀 Rodrigo Urquieta - Portafolio Profesional

Portafolio web interactivo y moderno que presenta la trayectoria profesional de **Rodrigo Urquieta Carvajal**, un Desarrollador multidisciplinario que combina el desarrollo de software Full-Stack con la ingeniería de hardware, firmware y automatización industrial.

## ✨ Características

- 🎯 **Diseño Cyber-Physical**: Estética inspirada en circuitos PCB y tecnología industrial
- 🔬 **Simulaciones Interactivas**: 
  - Osciloscopio de señales biomédicas (ECG/EMG)
  - Sistema de monitoreo hidropónico IoT
  - Casco minero sensorial con telemetría en tiempo real
  - Rastreo GPS de flotas y drones
- 📊 **Visualizaciones Técnicas**: Diagramas cyber-físicos, matrices de habilidades, timelines interactivos
- 🎨 **Animaciones Fluidas**: Framer Motion para micro-interacciones premium
- 📱 **Responsive Design**: Optimizado para desktop, tablet y móvil
- ⚡ **Tecnología Moderna**: React 19, TypeScript, Tailwind CSS v4, Vite 6

## 🛠️ Stack Tecnológico

### Frontend
- **React 19** - Rendering de última generación
- **TypeScript** - Tipado estático para mayor robustez
- **Vite 6** - Build tool ultrarrápido
- **Tailwind CSS v4** - Utilidades CSS modernas con tema custom
- **Motion (Framer Motion)** - Animaciones fluidas
- **Lucide React** - Iconos modernos

### Mapas & Geolocalización
- **Leaflet** - Mapas interactivos open-source
- **Google Maps Platform** - Visualización satelital alternativa
- **Geolinker API** - Simulación de telemetría IoT/GPS

### Servicios & APIs
- **OSRM** - Rutas viales reales para el simulador de flotas (con respaldo offline)
- **Telemetría simulada** - Flujo de paquetes IoT/GPS generado en el navegador (sin backend)

## 📦 Instalación

**Prerrequisitos:**
- Node.js 20+
- pnpm

**Pasos:**

1. **Instalar dependencias:**
   ```bash
   pnpm install
   ```

2. **Configurar variables de entorno:**
   
   Opcional. Copia `.env.example` a `.env.local`:
   ```env
   # Key de Google Maps (AIza...) para la vista satelital.
   # Sin ella se usa el mapa Leaflet, que no requiere key.
   VITE_GEOLINKER_API_KEY=
   ```

3. **Ejecutar en modo desarrollo:**
   ```bash
   pnpm dev
   ```
   
   La aplicación estará disponible en `http://localhost:3000`

## 🏗️ Estructura del Proyecto

```
├── src/
│   ├── components/        # Componentes React
│   │   ├── SignalScope.tsx         # Simulador de osciloscopio
│   │   ├── LeafletFleetView.tsx    # Visualización de flotas GPS
│   │   ├── CyberPhysicalDiagram.tsx # Diagrama cyber-físico interactivo
│   │   ├── ProjectSection.tsx       # Catálogo de proyectos
│   │   ├── SkillMatrix.tsx          # Matriz de habilidades
│   │   ├── ExperienceTimeline.tsx   # Timeline profesional
│   │   └── ContactForm.tsx          # Formulario de contacto
│   ├── services/          # Servicios y APIs
│   │   ├── geolinkerApi.ts          # Cliente API telemetría IoT
│   │   └── roadRouting.ts           # Servicio de rutas viales
│   ├── data.ts            # Datos estáticos (proyectos, experiencia, etc.)
│   ├── types.ts           # Definiciones TypeScript
│   ├── App.tsx            # Componente principal
│   ├── main.tsx           # Punto de entrada
│   └── index.css          # Estilos globales
├── public/                # Archivos estáticos
├── index.html             # Template HTML
├── vite.config.ts         # Configuración de Vite
├── package.json           # Dependencias y scripts
├── tsconfig.json          # Configuración de TypeScript
└── README.md              # Este archivo
```

## 🎮 Modos de Simulación

El portafolio incluye 4 simuladores técnicos interactivos:

### 1. 🔬 Osciloscopio (Señales Biomédicas)
- Senoidal, Cuadrada, Triangular, Sierra
- ECG (Electrocardiograma)
- EMG (Electromiografía)
- Control de frecuencia, amplitud y ruido EMC

### 2. 🌱 Sistema Hidropónico IoT
- Control de bomba, válvula y aireador
- Monitoreo de pH, conductividad eléctrica (EC)
- Sensor de nivel de agua
- Telemetría MQTT/HTTP simulada

### 3. ⛑️ Casco Minero IoT
- Sensores biométricos (ECG, SpO2, FC)
- Sensores ambientales (CO2, PM2.5, temperatura)
- Filtros HEPA con autolimpieza
- Sistema de presión positiva
- Telemetría LoRaWAN Mesh

### 4. 🚚 Flota GPS & Drones
- Rastreo satelital en tiempo real
- Industrias: Forestal y Minera
- Unidades: Camiones, drones, maquinaria
- Monitoreo de combustible, batería, geocercas

## 📂 Scripts Disponibles

```bash
# Desarrollo
pnpm dev             # Inicia servidor de desarrollo (localhost:3000)

# Producción
pnpm build           # Construye para producción
pnpm preview         # Previsualiza build de producción

# Mantenimiento
pnpm clean           # Limpia dist
pnpm lint            # Verificación TypeScript
```

## 🎨 Personalización

### Colores del Tema

Los colores principales se definen en `src/index.css`:

```css
@theme {
  --color-cyber-green: #10b981;    /* Verde esmeralda */
  --color-cyber-green-glow: #34d399;
  --color-pcb-copper: #f97316;      /* Naranja cobre */
  --color-pcb-dark: #060a12;        /* Fondo oscuro */
}
```

### Datos del Portafolio

Edita `src/data.ts` para modificar:
- Información personal
- Proyectos y tecnologías
- Experiencia laboral
- Habilidades técnicas
- Certificaciones

## 🚀 Despliegue

### Vercel (Recomendado)
Conecta el repositorio en Vercel: `vercel.json` ya define la instalación con pnpm y la salida en `dist`.
Si quieres la vista satelital de Google Maps, agrega `VITE_GEOLINKER_API_KEY` en *Environment Variables*.

### Otro hosting estático (Netlify, GitHub Pages, etc.)
```bash
pnpm build
# Publica la carpeta 'dist'
```

## 📄 Licencia

Este proyecto es de código abierto y está disponible bajo la Licencia MIT.

## 👤 Contacto

- 📧 **Email:** r.urquieta00@gmail.com
- 📱 **WhatsApp:** +56 9 7974 8655
- 💼 **LinkedIn:** [linkedin.com/in/rodrigo-urquieta-c-11779579](https://www.linkedin.com/in/rodrigo-urquieta-c-11779579)
- 🐙 **GitHub:** [github.com/RodXorDevX](https://github.com/RodXorDevX)

---

Desarrollado con ❤️ y mucha precisión técnica por Rodrigo Urquieta Carvajal
