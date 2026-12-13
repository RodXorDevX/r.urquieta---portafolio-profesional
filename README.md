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
- **CircuitDigest GeoLinker** - Destino real de la telemetría GPS de la flota

### Backend
- **Vercel Functions** - `GET /api/fleet` (TypeScript, runtime Node)
- **Upstash Redis** - Candado de envío, turnos, contador diario e historial
- **OSRM** - Rutas viales reales, pre-calculadas con `pnpm fleet:routes`
- **Vitest** - Tests de la simulación, el cliente GeoLinker y el handler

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
   
   Copia `.env.example` a `.env.local` y completa lo que necesites (todo es opcional en local):
   ```env
   GEOLINKER_API_KEY=""          # clave de CircuitDigest (solo servidor, NUNCA con prefijo VITE_)
   GEOLINKER_DAILY_CAP="2000"    # tope de envíos diarios a GeoLinker
   UPSTASH_REDIS_REST_URL=""     # sin Upstash se usa memoria del proceso
   UPSTASH_REDIS_REST_TOKEN=""
   VITE_GOOGLE_MAPS_API_KEY=""   # opcional: Google Maps satelital; sin ella, Leaflet
   ```

3. **Ejecutar en modo desarrollo:**
   ```bash
   pnpm dev
   ```
   
   La aplicación estará disponible en `http://localhost:3000`, y `pnpm dev` también sirve `/api/fleet`.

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
│   ├── fleet/             # Flota en vivo (compartido por navegador y servidor)
│   │   ├── sim.ts                   # Simulación determinista: estado = f(hora)
│   │   ├── fleetRoutes.ts           # Rutas pre-calculadas (generado)
│   │   └── useLiveFleet.ts          # Hook: consulta /api/fleet y anima
│   ├── data.ts            # Datos estáticos (proyectos, experiencia, etc.)
│   ├── types.ts           # Definiciones TypeScript
│   ├── App.tsx            # Componente principal
│   ├── main.tsx           # Punto de entrada
│   └── index.css          # Estilos globales
├── api/fleet.ts           # Función de Vercel: GET /api/fleet
├── server/                # Cliente GeoLinker, store (Upstash/memoria) y handler
├── scripts/               # build-fleet-routes.ts (OSRM → src/fleet/fleetRoutes.ts)
├── tests/                 # Vitest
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

### 4. 🚚 Flota GPS & Drones (en vivo con CircuitDigest GeoLinker)
- Industrias: Forestal y Minera; 8 unidades entre camiones, escolta y drones
- Monitoreo de combustible, batería, temperatura, humedad y vibración
- **En vivo de verdad**: la posición de cada unidad se calcula a partir de la hora, así que todos los
  visitantes ven la misma flota en el mismo lugar
- **Integración real**: `GET /api/fleet` envía, como máximo una vez cada 11 s, una unidad por turnos a
  `POST https://www.circuitdigest.cloud/api/v1/geolinker`; el panel muestra el código HTTP real de cada envío
- Límites: 1 llamada cada 11 s (GeoLinker pide 10 s) y un tope diario configurable (`GEOLINKER_DAILY_CAP`)
- Los botones "Reabastecer" y "Simular Alerta" solo afectan la vista de quien los usa (30 s)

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
pnpm test            # Tests (Vitest)
pnpm fleet:routes    # Regenera las rutas de la flota con OSRM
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
1. Conecta el repositorio en Vercel: `vercel.json` ya define la instalación con pnpm y la salida en `dist`;
   la función `api/fleet.ts` se despliega sola.
2. En *Settings → Environment Variables* agrega `GEOLINKER_API_KEY`, `UPSTASH_REDIS_REST_URL` y
   `UPSTASH_REDIS_REST_TOKEN` (y opcionalmente `GEOLINKER_DAILY_CAP` y `VITE_GOOGLE_MAPS_API_KEY`).
   Si conectas Upstash desde el Marketplace de Vercel, sus variables `KV_REST_API_URL` /
   `KV_REST_API_TOKEN` también sirven.
3. Crea la base Redis en Upstash en la región más cercana a tus funciones de Vercel.
   **En producción sin Redis los envíos a GeoLinker se pausan** (el panel lo indica), porque un candado en
   memoria no coordina varias instancias y se rompería el límite de GeoLinker.
4. Recomendado: una regla de *rate limit* del Firewall de Vercel para `/api/fleet`, para que un bot no
   consuma los comandos del plan gratuito de Upstash.

> En un hosting solo estático (Netlify, GitHub Pages) el sitio funciona, pero sin `/api/fleet`:
> la flota se anima con el reloj local y el panel muestra "Sin conexión con el servidor".

## 📄 Licencia

Este proyecto es de código abierto y está disponible bajo la Licencia MIT.

## 👤 Contacto

- 📧 **Email:** r.urquieta00@gmail.com
- 📱 **WhatsApp:** +56 9 7974 8655
- 💼 **LinkedIn:** [linkedin.com/in/rodrigo-urquieta-c-11779579](https://www.linkedin.com/in/rodrigo-urquieta-c-11779579)
- 🐙 **GitHub:** [github.com/RodXorDevX](https://github.com/RodXorDevX)

---

Desarrollado con ❤️ y mucha precisión técnica por Rodrigo Urquieta Carvajal
