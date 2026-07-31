import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Cpu, Eye, Code, Database, Sliders, ChevronRight, Binary, Waves, Terminal, Activity, Settings, Zap } from 'lucide-react';

export type FlowType = 'fullstack' | 'firmware_iot' | 'hardware_pcb' | 'automation_plc';

interface DiagramNode {
  id: string;
  title: string;
  category: 'hardware' | 'firmware' | 'backend' | 'frontend' | 'signals';
  icon: any;
  description: string;
  role: string;
  tools: string[];
  codeSnippet: string;
  codeLanguage: string;
}

const FLOWS: { id: FlowType; label: string; description: string; color: string }[] = [
  {
    id: 'fullstack',
    label: 'Full-Stack',
    description: 'Software Web, APIs REST y Bases de Datos',
    color: 'border-indigo-500 text-indigo-400 bg-indigo-500/10'
  },
  {
    id: 'firmware_iot',
    label: 'Firmware & IoT',
    description: 'Sistemas inteligentes, C++ y telemetría',
    color: 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
  },
  {
    id: 'hardware_pcb',
    label: 'Hardware & PCB',
    description: 'Diseño electrónico, esquemas y CAD 3D',
    color: 'border-amber-500 text-amber-400 bg-amber-500/10'
  },
  {
    id: 'automation_plc',
    label: 'Automatización & PLC',
    description: 'Control de procesos y pantallas HMIs',
    color: 'border-rose-500 text-rose-400 bg-rose-500/10'
  }
];

const NODES_BY_FLOW: Record<FlowType, DiagramNode[]> = {
  fullstack: [
    {
      id: 'fs-frontend',
      title: '1. Frontend SPA & UI Interactiva',
      category: 'frontend',
      icon: Code,
      description: 'Creación de Single Page Applications rápidas con React 18+, Vite y Tailwind CSS, implementando dashboards en tiempo real con WebSockets, gráficos dinámicos con Recharts, animaciones fluidas de transición de rutas con motion, y optimización SEO con prerenderizado.',
      role: 'Diseña interfaces fluidas con diseño adaptativo mobile-first, gestiona estados complejos asíncronos mediante hooks personalizados (useMemo, useCallback), minimiza la re-renderización innecesaria y asegura un primer renderizado veloz de cara al usuario.',
      tools: ['React 18+', 'Vite', 'Tailwind CSS', 'motion', 'Recharts', 'TypeScript', 'Responsive Design'],
      codeLanguage: 'typescript',
      codeSnippet: `// Cliente SPA React que consume API de Productos con manejo de estado
import React, { useEffect, useState, useMemo } from 'react';

export function ProductCatalog() {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  
  useEffect(() => {
    fetch('/api/products')
      .then(res => res.json())
      .then(data => setProducts(data))
      .catch(err => console.error("Error API:", err));
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [products, searchTerm]);

  return (
    <div className="space-y-4">
      <input 
        type="text" 
        placeholder="Buscar producto..." 
        className="w-full p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-white"
        onChange={e => setSearchTerm(e.target.value)}
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filteredProducts.map(p => (
          <div key={p.id} className="p-4 bg-slate-900/50 border border-slate-800/80 rounded-xl hover:border-emerald-500/40 transition-colors">
            <h4 className="font-bold text-white text-sm">{p.name}</h4>
            <span className="text-emerald-400 font-mono text-xs font-semibold">\${p.price.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}`
    },
    {
      id: 'fs-api',
      title: '2. Servidor Express.js & Gateways',
      category: 'firmware',
      icon: Terminal,
      description: 'Configuración de gateways de API e intermediarios de rutas HTTP rápidos y seguros en Node.js utilizando Express.js. Implementa middlewares robustos para cabeceras de seguridad, validación estricta de payloads entrantes, control de tasa (rate limiting) y enrutadores modulares por microservicio.',
      role: 'Estructura API limpia con patrones de diseño desacoplados (Controller-Service-Repository), manejo centralizado y jerárquico de excepciones HTTP, y validaciones de tipos estrictas con Zod.',
      tools: ['Node.js', 'Express.js', 'REST API Routing', 'Middleware JWT', 'Zod Validator', 'CORS & Helmet'],
      codeLanguage: 'typescript',
      codeSnippet: `// Router modular y validación de tipos estricta con Zod en Express.js
import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';

const router = Router();
const ProductSchema = z.object({
  name: z.string().min(2),
  price: z.number().positive(),
  sku: z.string().regex(/^[A-Z0-9-]{5,10}$/)
});

router.post('/products', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = ProductSchema.parse(req.body);
    const newProduct = await dbService.createProduct(validatedData);
    res.status(201).json({ success: true, data: newProduct });
  } catch (error) {
    next(error); // Pasa al manejador global de excepciones
  }
});

export default router;`
    },
    {
      id: 'fs-db-orm',
      title: '3. Base de Datos & Drizzle ORM',
      category: 'signals',
      icon: Database,
      description: 'Definición de esquemas de datos relacionales con Drizzle ORM, generación y ejecución automática de migraciones SQL sin tiempos de inactividad, y modelado robusto de llaves foráneas para integridad referencial en PostgreSQL.',
      role: 'Diseña la estructura lógica de los datos de forma declarativa con TypeScript. Optimiza el motor de base de datos estableciendo índices B-Tree específicos en columnas de búsqueda recurrente y previene vulnerabilidades de inyección SQL.',
      tools: ['PostgreSQL', 'Drizzle ORM', 'Esquemas Relacionales', 'Migraciones SQL', 'Índices B-Tree', 'Integridad Referencial'],
      codeLanguage: 'typescript',
      codeSnippet: `// Definición de Esquema de Base de Datos relacional usando Drizzle ORM
import { pgTable, serial, varchar, integer, timestamp } from 'drizzle-orm/pg-core';

export const productsTable = pgTable('products', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  sku: varchar('sku', { length: 100 }).unique().notNull(),
  price: integer('price').notNull().default(0), // Guardado en centavos
  stock: integer('stock').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export const salesTable = pgTable('sales', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').references(() => productsTable.id),
  quantity: integer('quantity').notNull(),
  soldAt: timestamp('sold_at').defaultNow().notNull()
});`
    },
    {
      id: 'fs-backend',
      title: '4. Procesamiento Transaccional & Lógica',
      category: 'backend',
      icon: Sliders,
      description: 'Implementación del backend lógico del sistema: procesamiento transaccional de checkout de alta fiabilidad, lógica de inventario dinámico con concurrencia optimista, y automatización asíncrona de envío de correos clínicos e informes de diagnóstico PDF.',
      role: 'Diseña transacciones ACID atómicas en PostgreSQL para asegurar la consistencia. Previene problemas de concurrencia ("doble compra") y desabastecimiento de stock de productos mediante bloqueos a nivel de fila.',
      tools: ['Transacciones ACID', 'Row Locking (FOR UPDATE)', 'Servicios Desacoplados', 'Node Mailer', 'Generación de Informes'],
      codeLanguage: 'javascript',
      codeSnippet: `// Lógica transaccional redundante para evitar doble compra física de stock
async function processCheckout(userId, cartItems) {
  const client = await dbPool.connect();
  try {
    await client.query('BEGIN'); // Inicio de Transacción ACID
    for (const item of cartItems) {
      // Bloquea temporalmente la fila del item para evitar lecturas sucias simultáneas
      const checkRes = await client.query(
        'SELECT stock FROM inventario WHERE item_id = \$1 FOR UPDATE',
        [item.id]
      );
      if (checkRes.rows[0].stock < item.qty) {
        throw new Error(\`Stock insuficiente para el producto ID: \${item.id}\`);
      }
      // Actualiza restando el stock físico de forma segura
      await client.query(
        'UPDATE inventario SET stock = stock - \$1 WHERE item_id = \$2',
        [item.qty, item.id]
      );
    }
    await client.query('COMMIT'); // Persiste cambios de forma atómica
    return { success: true };
  } catch (err) {
    await client.query('ROLLBACK'); // Revierte cambios ante cualquier falla
    throw err;
  } finally {
    client.release(); // Libera conexión al pool
  }
}`
    },
    {
      id: 'fs-deployment',
      title: '5. Auditoría de API, Docker & Despliegue',
      category: 'frontend',
      icon: Eye,
      description: 'Verificación del rendimiento del API REST con herramientas de simulación de carga, contenedorización del servidor de producción y despliegue automatizado continuo (CI/CD) en la nube mediante Docker, garantizando un entorno aislado y reproducible.',
      role: 'Escribe configuraciones multi-etapa de Docker minimizando el tamaño de imagen para despliegues de baja latencia en entornos cloud como Cloud Run, gestionando de forma segura las llaves de API.',
      tools: ['Docker Multi-stage', 'CI/CD Pipelines', 'Cloud Run / Render', 'Variables de Entorno', 'Pruebas Postman / K6'],
      codeLanguage: 'json',
      codeSnippet: `/* Configuración multi-etapa de empaquetado para despliegues rápidos en la nube */
{
  "docker_build": {
    "stages": [
      {
        "name": "builder",
        "base": "node:20-alpine",
        "actions": ["COPY package.json", "RUN npm ci", "COPY .", "RUN npm run build"]
      },
      {
        "name": "runner",
        "base": "node:20-alpine",
        "actions": ["COPY --from=builder /app/dist ./dist", "ENV NODE_ENV=production", "EXPOSE 3000"]
      }
    ],
    "healthcheck": {
      "test": ["CMD", "curl", "-f", "http://localhost:3000/api/health"],
      "interval_seconds": 30,
      "timeout_seconds": 5
    }
  }
}`
    }
  ],
  firmware_iot: [
    {
      id: 'iot-signals',
      title: '1. Acondicionamiento Analógico & ADC',
      category: 'signals',
      icon: Waves,
      description: 'Captura, filtrado analógico básico y conversión analógica-digital (ADC) de señales en el entorno industrial, tales como sensores biomédicos, bucles de corriente analógicos 4-20mA, termopares PT100 y voltajes de referencia.',
      role: 'Acondiciona voltajes (0-10V) y corrientes (4-20mA). Diseña filtros RC de paso bajo analógicos para atenuar ruidos electromagnéticos de alta frecuencia generados por variadores o motores eléctricos.',
      tools: ['Termopares PT100', 'Bucles 4-20mA', 'Modbus RTU', 'Sensores Biomédicos', 'Aislamiento Galvánico'],
      codeLanguage: 'cpp',
      codeSnippet: `// Acondicionamiento analógico de un sensor industrial en bucle de corriente
float readIndustrialSensor(int pin) {
  int rawValue = analogRead(pin); // Lectura ADC de 12 bits (0 - 4095)
  float voltage = (rawValue * 3.3) / 4095.0; // Conversión a voltaje real
  
  // Mapeo con resistencia de derivación (shunt) de 150 Ohm (corriente = V/R)
  float currentmA = (voltage / 150.0) * 1000.0; // Corriente en miliamperios
  
  // Filtro básico de media móvil de respuesta rápida
  static float filteredValue = 0;
  filteredValue = (filteredValue * 0.95) + (currentmA * 0.05);
  return filteredValue;
}`
    },
    {
      id: 'iot-firmware',
      title: '2. Firmware Embebido & FreeRTOS',
      category: 'firmware',
      icon: Cpu,
      description: 'Programación de microcontroladores modernos en C++. Diseño y priorización de hilos concurrentes concurrentes (Tasks) que se ejecutan de forma asíncrona dentro de un sistema operativo en tiempo real (FreeRTOS).',
      role: 'Escribe algoritmos embebidos eficientes que controlan registros del hardware del microcontrolador directamente, gestionando timers físicos, interrupciones externas (ISR) y perfiles de ahorro de energía.',
      tools: ['ESP32 / STM32', 'FreeRTOS Tasks', 'Planificador de Hilos', 'Interrupciones ISR', 'Timers de Hardware', 'C++ Embebido'],
      codeLanguage: 'cpp',
      codeSnippet: `// Creación de una Tarea Concurrente en FreeRTOS para un muestreo preciso de 20Hz
#include <Arduino.h>

void sensorPollTask(void *pvParameters) {
  TickType_t xLastWakeTime = xTaskGetTickCount();
  const TickType_t xFrequency = pdMS_TO_TICKS(50); // Exactamente cada 50ms (20Hz)
  
  for(;;) {
    float rawData = analogRead(34);
    // Encolar datos para procesamiento asíncrono seguro entre hilos
    xQueueSend(sensorQueue, &rawData, 0);
    vTaskDelayUntil(&xLastWakeTime, xFrequency); // Bloqueo preciso sin sobrecargar CPU
  }
}`
    },
    {
      id: 'iot-drivers',
      title: '3. Controladores I2C / SPI & Calibración',
      category: 'hardware',
      icon: Sliders,
      description: 'Escritura de controladores de bajo nivel para periféricos que utilicen protocolos de comunicación síncronos (I2C, SPI) o interfaces analógicas especiales como los sensores de la familia MQ (por ejemplo, sensor de ozono MQ131).',
      role: 'Desarrolla algoritmos matemáticos complejos para calcular de forma logarítmica la concentración de gases en partes por millón (PPM) o billón (PPB) con compensación térmica ambiental activa.',
      tools: ['Driver MQ131', 'Protocolo I2C / SPI', 'Cálculos de Resistencia Rs/R0', 'Fórmulas Logarítmicas', 'Compensación Térmica'],
      codeLanguage: 'cpp',
      codeSnippet: `// Algoritmo de calibración y driver de bajo nivel para Sensor de Ozono MQ131
float calculateO3Concentration(float rsResistance, float r0, float tempC) {
  float ratio = rsResistance / r0;
  
  // Ecuación de sensibilidad ajustada por curvas de calibración en laboratorio
  // PPM = a * (Rs/R0)^b
  float rawPPM = 0.251 * pow(ratio, -2.14); 
  
  // Factor de corrección térmica para compensar deriva por temperatura
  float tempFactor = 1.0 + (tempC - 20.0) * 0.007; 
  float correctedPPM = rawPPM * tempFactor;
  
  return correctedPPM * 1000.0; // Retorna concentración de O3 en PPB
}`
    },
    {
      id: 'iot-dsp',
      title: '4. Filtros Digitales & Filtro Butterworth',
      category: 'backend',
      icon: Activity,
      description: 'Procesamiento digital de señales (DSP) en tiempo real. Diseño e implementación de filtros digitales de respuesta al impulso infinita (IIR) o finita (FIR) para suprimir ruidos parásitos antes del envío de datos.',
      role: 'Calcula matemáticamente los coeficientes del filtro analógico equivalente de Butterworth y los transpone en una ecuación de diferencias discretas recursiva de alta velocidad optimizada para ejecución en punto flotante.',
      tools: ['Filtros Butterworth IIR', 'DSP de punto flotante', 'Atenuación de Armónicos', 'Ecuación de Diferencias', 'Procesamiento en Tiempo Real'],
      codeLanguage: 'cpp',
      codeSnippet: `// Filtro de Butterworth de Paso Bajo de Segundo Orden (Fc: 5Hz @ Fs: 100Hz)
class ButterworthFilter {
private:
    float v[3];
public:
    ButterworthFilter() {
        v[0] = 0.0; v[1] = 0.0; v[2] = 0.0;
    }
    float filter(float sample) {
        v[0] = v[1]; v[1] = v[2];
        // Coeficientes calculados para eliminar ruido eléctrico de 50/60Hz
        v[2] = (2.0083365e-3 * sample) 
             + (-0.80080265 * v[0]) 
             + (1.77863178 * v[1]);
        return (v[0] + v[2]) + 2.0 * v[1];
    }
};`
    },
    {
      id: 'iot-connectivity',
      title: '5. WebSockets, NTP & Ingesta Remota',
      category: 'backend',
      icon: Database,
      description: 'Transmisión de telemetría a alta velocidad mediante WebSockets o MQTT sobre TCP/IP seguro, implementando empaquetado eficiente en formato JSON e indexación temporal con sincronización horaria mediante servidores NTP.',
      role: 'Configura un cliente WebSocket que gestiona reconexión automática en hilos de baja prioridad, guardando datos localmente en un búfer de respaldo en tarjeta SD ante pérdidas de señal de red.',
      tools: ['WebSockets Client', 'Servidor NTP', 'Reconexión Automática', 'JSON Serialization', 'Búfer local en Tarjeta SD', 'Protocolos Seguros'],
      codeLanguage: 'cpp',
      codeSnippet: `// Envío robusto de datos con control de reconexión y serialización de telemetría
#include <WiFiClientSecure.h>
#include <WebSocketsClient.h>

WebSocketsClient webSocket;

void sendTelemetry(float reading, unsigned long epochTime) {
  if (webSocket.isConnected()) {
    char payload[128];
    // Formatea un JSON liviano con estampa de tiempo sincronizada por NTP
    snprintf(payload, sizeof(payload), 
             "{\\"dev_id\\":\\"ESP32-O3\\",\\"val\\":%.3f,\\"ts\\":%lu}", 
             reading, epochTime);
    webSocket.sendTXT(payload);
  } else {
    // Almacenar en búfer local en la SD si se pierde la conexión
    saveToBackupBuffer(reading, epochTime);
  }
}`
    }
  ],
  hardware_pcb: [
    {
      id: 'pcb-spec',
      title: '1. Requisitos de Alimentación & TVS',
      category: 'signals',
      icon: Waves,
      description: 'Análisis detallado de los presupuestos de consumo eléctrico de cada etapa del sistema, diseño de circuitos reguladores de conmutación de alta eficiencia (Buck/Boost) y selección de protecciones de transitorios de voltaje (TVS) ante picos eléctricos.',
      role: 'Calcula filtros pi de entrada de potencia para minimizar interferencias electromagnéticas conductivas (EMI) y selecciona diodos de protección ESD de alta velocidad en líneas de datos de interfaces externas.',
      tools: ['Fuentes Conmutadas Buck', 'Diodos TVS / ESD', 'Filtros Pi EMI', 'Presupuesto de Potencia', 'Cálculo de Rizado'],
      codeLanguage: 'json',
      codeSnippet: `/* Configuración y límites eléctricos de los rieles de potencia en CAD */
{
  "electrical_specs": {
    "v_in": { "min": 9.0, "max": 18.0, "nominal": 12.0 },
    "rails": [
      { "voltage": 5.0, "max_current": 1.5, "topology": "Buck Regulator (LM2596)" },
      { "voltage": 3.3, "max_current": 0.5, "topology": "LDO de Ultra Bajo Ruido" }
    ],
    "protections": {
      "input_fuse": "Polyfuse Resetible 2A",
      "reverse_polarity": "PMOS Transistor Ideal Diode"
    }
  }
}`
    },
    {
      id: 'pcb-schematic',
      title: '2. Esquemáticos Jerárquicos & BOM',
      category: 'hardware',
      icon: Sliders,
      description: 'Dibujo y estructuración jerárquica del circuito electrónico en sistemas CAD profesionales. Conecta lógica digital, drivers de potencia aislados galvánicamente, acondicionamiento analógico y MCU en módulos limpios.',
      role: 'Asigna footprints precisos basados en estándares IPC, crea símbolos personalizados conformes a normativas internacionales y exporta listas de materiales completas con enlaces directos a distribuidores.',
      tools: ['Altium Designer', 'KiCad', 'Esquemas Jerárquicos', ' Footprints IPC', 'BOM de Componentes', 'Aislamiento Óptico'],
      codeLanguage: 'xml',
      codeSnippet: `<!-- Definición esquemática XML de conexión de driver optoacoplado en KiCad -->
<netlist>
  <net name="MCU_PWM_TRIGGER">
    <node ref="U1" pin="12" name="GPIO_PWM"/>
    <node ref="R5" pin="1" name="R_LIMIT"/>
  </net>
  <net name="OPTO_GATE_DRIVE">
    <node ref="R5" pin="2" name="R_OUT"/>
    <node ref="U2" pin="2" name="OPTO_ANODE"/>
  </net>
</netlist>`
    },
    {
      id: 'pcb-routing',
      title: '3. Ruteo Físico & Planos de Masa',
      category: 'firmware',
      icon: Cpu,
      description: 'Colocación física de componentes SMD y ruteo manual minucioso de pistas de cobre sobre placas de circuito impreso (PCB) de 4 o más capas, priorizando la ruta de retorno de corrientes mediante planos de masa continuos.',
      role: 'Traza manualmente pistas críticas de potencia con el ancho calculado según el estándar IPC-2152 de calentamiento y rutea trazas analógicas sensibles aisladas de las de alta frecuencia.',
      tools: ['KiCad PCB Editor', 'Ruteo de 4 Capas', 'Planos de Cobre GND', 'Ancho de Pista IPC-2152', 'Vías Térmicas Disipadoras'],
      codeLanguage: 'json',
      codeSnippet: `/* Parámetros físicos del Stack-up y reglas de diseño físico de PCB de 4 capas */
{
  "pcb_stackup": {
    "layers": [
      { "num": 1, "type": "Signal / High Speed", "copper_oz": 1.0 },
      { "num": 2, "type": "Solid GND Plane", "copper_oz": 1.0 },
      { "num": 3, "type": "Power Rails / Signal", "copper_oz": 1.0 },
      { "num": 4, "type": "Bottom Signal / Thermal Pad", "copper_oz": 1.5 }
    ],
    "min_drill_mm": 0.3,
    "min_clearance_mil": 6.0
  }
}`
    },
    {
      id: 'pcb-si',
      title: '4. Simulación de Señal & Impedancias',
      category: 'signals',
      icon: Activity,
      description: 'Estudio de integridad de señal (SI) e interferencia electromagnética (EMI) para buses rápidos. Simulación de trazas y cálculo de impedancias controladas para evitar acoplamientos parásitos y reflejos de onda de alta velocidad.',
      role: 'Calcula la geometría exacta de las trazas sobre el dieléctrico FR4 para lograr una impedancia de 50 Ohm de terminación única y 90 Ohm diferencial en puertos USB.',
      tools: ['Impedancia Controlada', 'Pares Diferenciales', 'Coplanar Waveguides', 'Crosstalk Mitigation', 'Cálculos Microstrip'],
      codeLanguage: 'json',
      codeSnippet: `/* Configuración de par diferencial para USB 2.0 de alta velocidad en CAD */
{
  "impedance_profiles": {
    "name": "DIFF_90_OHM_USB",
    "target_impedance": 90.0,
    "tolerance_pct": 5,
    "geometry": {
      "trace_width_mm": 0.22,
      "trace_spacing_mm": 0.18,
      "dielectric_height_mm": 0.36,
      "dielectric_constant_fr4": 4.2
    }
  }
}`
    },
    {
      id: 'pcb-cad',
      title: '5. CAD 3D, Colisiones & Carcasa',
      category: 'frontend',
      icon: Code,
      description: 'Exportación mecánica tridimensional de la placa ensamblada (PCBA) y modelado paramétrico del contenedor físico protector, asegurando un encaje exacto milimétrico sin colisiones físicas.',
      role: 'Modeliza soportes tipo snap-fit, aberturas para conectores externos, cañerías neumáticas integradas para fluidos médicos, y calcula flujos térmicos de disipación de calor.',
      tools: ['SOLIDWORKS 3D', 'Archivos STEP 3D', 'Encajes Snap-Fit', 'Impresión 3D de Prototipos', 'Análisis de Colisiones'],
      codeLanguage: 'json',
      codeSnippet: `/* Parámetros mecánicos de exportación STEP y tolerancias de ensamblado */
{
  "enclosure_mechanicals": {
    "enclosure_type": "Hermético IP54 Clínico",
    "outer_dimensions_mm": { "x": 130.0, "y": 95.0, "z": 45.0 },
    "screw_posts": { "thread_type": "M3", "depth_mm": 6.0, "quantity": 4 },
    "pcb_clearance_mm": {
      "top_components_max_height": 14.0,
      "bottom_components_max_height": 2.5,
      "edge_margin": 1.5
    }
  }
}`
    }
  ],
  automation_plc: [
    {
      id: 'plc-process',
      title: '1. Ingeniería de Procesos (P&ID)',
      category: 'signals',
      icon: Waves,
      description: 'Definición de las etapas lógicas y secuenciales de un proceso físico industrial mediante diagramas de tuberías e instrumentación (P&ID) y matrices lúdicas de enclavamientos mecánicos y eléctricos de seguridad.',
      role: 'Establece de manera formal las condiciones del sistema (enclavamientos) para la apertura de válvulas solenoides neumáticas de ozono y arranque de centrifugadoras clínicas, garantizando seguridad absoluta ante fallas.',
      tools: ['Diagramas P&ID', 'Enclavamientos Eléctricos', 'Filtros Sinterizados', 'Paradas de Emergencia Cat 4'],
      codeLanguage: 'json',
      codeSnippet: `/* Definición formal de la secuencia de seguridad y purga de gases clínicos */
{
  "safety_interlocks": {
    "high_voltage_generator": {
      "enable_conditions": {
        "safety_door_closed": true,
        "pneumatic_pressure_ok": true,
        "airflow_active": true
      },
      "force_shutdown_triggers": ["Ozone_Sensor_Leak_PPM > 0.1", "Stop_Button_Pressed"]
    }
  }
}`
    },
    {
      id: 'plc-ladder',
      title: '2. Lógica Programable Ladder & ST',
      category: 'firmware',
      icon: Cpu,
      description: 'Estructuración del programa de control embebido e industrial que se ejecuta de forma determinista y síncrona dentro del controlador lógico programable (PLC) bajo ciclos fijos de scan de milisegundos.',
      role: 'Desarrolla código industrial reutilizable bajo normativas IEC 61131-3 combinando diagramas de contactos (Ladder) para enclavamientos rápidos y texto estructurado (ST) para cálculos y lazos de control PID.',
      tools: ['Siemens TIA Portal', 'Norma IEC 61131-3', 'Ladder Logic (LD)', 'Texto Estructurado (ST)', 'Ciclo de Scan Determinista'],
      codeLanguage: 'cpp',
      codeSnippet: `// Programa en Texto Estructurado (ST) para control proporcional PID de flujo
PROGRAM FlowControlPID
VAR
  Setpoint_PPM : REAL := 120.0;
  Feedback_PPM : REAL;
  OutputValve_Pct : REAL;
  Error : REAL;
  Integral : REAL := 0.0;
  Kp : REAL := 1.5;
  Ki : REAL := 0.2;
END_VAR

Error := Setpoint_PPM - Feedback_PPM;
Integral := Integral + Error * 0.01; // Ciclo de 10ms
OutputValve_Pct := (Error * Kp) + (Integral * Ki);

// Limitación física de salida de actuador (0 - 100%)
IF OutputValve_Pct > 100.0 THEN OutputValve_Pct := 100.0; END_IF;
IF OutputValve_Pct < 0.0 THEN OutputValve_Pct := 0.0; END_IF;
END_PROGRAM`
    },
    {
      id: 'plc-hmi',
      title: '3. Interfaz Gráfica HMI Tactil',
      category: 'hardware',
      icon: Sliders,
      description: 'Diseño de interfaces táctiles de operación industrial (HMI). Crea pantallas visuales claras con colores de alto contraste pensadas para ambientes industriales severos con control de accesos de operador y visor gráfico de tendencias de sensores en vivo.',
      role: 'Diseña paneles gráficos ergonómicos de uso simple, organizando menús de ajustes técnicos protegidos por contraseñas seguras y alarmas visuales intermitentes de alta visibilidad.',
      tools: ['EasyBuilder Pro', 'Pantallas Weintek', 'Visor de Tendencias', 'Banners de Alarma', 'Registros Numéricos Modbus'],
      codeLanguage: 'javascript',
      codeSnippet: `// Configuración declarativa de la interfaz del HMI Weintek para operador clínico
const HMIPanelLayout = {
  screen_resolution: "800x480",
  screens: [
    {
      "id": "main_monitor",
      "elements": [
        { "type": "trend_graph", "tag": "O3_PPM_Live", "refresh_rate_ms": 100 },
        { "type": "numeric_display", "tag": "Current_Pressure_PSI", "format": "00.0" },
        { "type": "status_lamp", "tag": "Generator_Status", "colors": { "0": "Gray", "1": "Green" } }
      ]
    }
  ]
};`
    },
    {
      id: 'plc-modbus',
      title: '4. Buses Industriales Modbus & RS485',
      category: 'backend',
      icon: Terminal,
      description: 'Integración física y por software de controladores y sensores de campo a través de redes de comunicación industriales blindadas contra ruidos utilizando protocolo Modbus RTU/TCP sobre bus RS485 en topología semidúplex.',
      role: 'Configura la distribución del mapa de registros de memoria del PLC y programa los algoritmos de cálculo de redundancia cíclica CRC16 de las tramas para descartar paquetes corruptos por ruido de motores.',
      tools: ['Modbus RTU / TCP', 'RS485 Half-Duplex', 'Tramas CRC16', 'Líneas Blindadas', 'Multipunto Industrial'],
      codeLanguage: 'cpp',
      codeSnippet: `// Envío manual de trama Modbus RTU con cálculo CRC16 integrado
void sendModbusWriteRegister(uint8_t slaveId, uint16_t regAddress, uint16_t value) {
  uint8_t frame[8];
  frame[0] = slaveId;
  frame[1] = 0x06; // Código de función: Escribir registro único
  frame[2] = (regAddress >> 8) & 0xFF;
  frame[3] = regAddress & 0xFF;
  frame[4] = (value >> 8) & 0xFF;
  frame[5] = value & 0xFF;
  
  uint16_t crc = calculateModbusCRC16(frame, 6);
  frame[6] = crc & 0xFF;        // Byte bajo CRC
  frame[7] = (crc >> 8) & 0xFF; // Byte alto CRC
  
  digitalWrite(RS485_TX_EN, HIGH); // Activa driver transmisor RS485
  Serial2.write(frame, 8);
  Serial2.flush();                 // Espera transmisión física completa
  digitalWrite(RS485_TX_EN, LOW);  // Vuelve a modo receptor silencioso
}`
    },
    {
      id: 'plc-testing',
      title: '5. Comisionamiento & Hardware-in-the-Loop',
      category: 'firmware',
      icon: Settings,
      description: 'Procedimiento sistemático de puesta en marcha (commissioning), incluyendo verificación de canal por canal del correcto cableado físico de entradas y salidas (Loop Checking) y pruebas funcionales de simulación Hardware-in-the-Loop (HIL) antes de la conexión a actuadores reales de potencia.',
      role: 'Simula los sensores físicos mediante generadores de señales controlados por software para estresar y certificar el comportamiento del PLC ante escenarios críticos sin arriesgar componentes de alto coste.',
      tools: ['Hardware-in-the-Loop (HIL)', 'Loop Checking de E/S', 'Generador de Señales', 'Certificación de Seguridad', 'Puesta en Marcha Técnica'],
      codeLanguage: 'cpp',
      codeSnippet: `// Programa ST de emulación de comportamiento físico de sistema para pruebas HIL
PROGRAM SystemHILSimulator
VAR
  HeaterControl_PWM : REAL; // Salida del PLC capturada
  SimulatedTemp_C : REAL := 22.0;
  ThermalLossCoefficient : REAL := 0.05;
  ThermalInertia : REAL := 0.01;
END_VAR

// Emulación física simplificada del calentador del reactor
SimulatedTemp_C := SimulatedTemp_C 
                 + (HeaterControl_PWM * ThermalInertia) 
                 - (SimulatedTemp_C - 22.0) * ThermalLossCoefficient;

// La salida SimulatedTemp_C se inyecta por hardware DAC directo a la entrada analógica del PLC
END_PROGRAM`
    }
  ]
};

export function CyberPhysicalDiagram() {
  const [selectedFlow, setSelectedFlow] = useState<FlowType>('fullstack');
  const [activeNodeId, setActiveNodeId] = useState<string>('fs-frontend');

  const currentNodes = NODES_BY_FLOW[selectedFlow];
  const activeNode = currentNodes.find(n => n.id === activeNodeId) || currentNodes[0];

  const handleFlowChange = (flowId: FlowType) => {
    setSelectedFlow(flowId);
    const firstNodeOfNewFlow = NODES_BY_FLOW[flowId][0].id;
    setActiveNodeId(firstNodeOfNewFlow);
  };

  const getColorTheme = (category: string) => {
    switch(category) {
      case 'signals': return { border: 'border-orange-500/30', text: 'text-orange-400', bg: 'bg-orange-500/10', glow: 'shadow-[0_0_15px_rgba(249,115,22,0.15)]', badge: 'bg-orange-950 text-orange-400 border-orange-800' };
      case 'hardware': return { border: 'border-amber-500/30', text: 'text-amber-400', bg: 'bg-amber-500/10', glow: 'shadow-[0_0_15px_rgba(245,158,11,0.15)]', badge: 'bg-amber-950 text-amber-400 border-amber-800' };
      case 'firmware': return { border: 'border-emerald-500/30', text: 'text-emerald-400', bg: 'bg-emerald-500/10', glow: 'shadow-[0_0_15px_rgba(16,185,129,0.15)]', badge: 'bg-emerald-950 text-emerald-400 border-emerald-800' };
      case 'backend': return { border: 'border-cyan-500/30', text: 'text-cyan-400', bg: 'bg-cyan-500/10', glow: 'shadow-[0_0_15px_rgba(6,182,212,0.15)]', badge: 'bg-cyan-950 text-cyan-400 border-cyan-800' };
      case 'frontend': return { border: 'border-indigo-500/30', text: 'text-indigo-400', bg: 'bg-indigo-500/10', glow: 'shadow-[0_0_15px_rgba(99,102,241,0.15)]', badge: 'bg-indigo-950 text-indigo-400 border-indigo-800' };
      default: return { border: 'border-emerald-500/30', text: 'text-emerald-400', bg: 'bg-emerald-500/10', glow: 'shadow-[0_0_15px_rgba(16,185,129,0.15)]', badge: 'bg-emerald-950 text-emerald-400 border-emerald-800' };
    }
  };

  const theme = getColorTheme(activeNode.category);

  return (
    <div id="cyber-physical-playground" className="bg-[#0b1322] border border-slate-800 rounded-2xl p-6 md:p-8 relative overflow-hidden copper-traces">
      {/* Decorative corner lines */}
      <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-emerald-500/40 rounded-tl-lg"></div>
      <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-emerald-500/40 rounded-tr-lg"></div>
      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-emerald-500/40 rounded-bl-lg"></div>
      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-emerald-500/40 rounded-br-lg"></div>

      {/* Main Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b border-slate-800 gap-4">
        <div>
          <span className="text-xs font-mono text-emerald-400 tracking-widest uppercase flex items-center gap-2">
            <Binary className="w-3.5 h-3.5 animate-pulse" /> Playground Interactivo
          </span>
          <h3 className="text-2xl font-display font-bold text-white mt-1">Esquema Dev: Ciclo de Desarrollo de Proyectos</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-xl">
            Selecciona el tipo de proyecto para auditar en tiempo real cómo Rodrigo estructura y domina cada etapa del flujo de desarrollo.
          </p>
        </div>
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-800 bg-slate-950/60 font-mono text-[11px] text-slate-400">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
          Simulador de Auditoría: Listo
        </div>
      </div>

      {/* FLOW SELECTION BUTTONS */}
      <div className="mb-8 bg-slate-950/40 p-2 rounded-xl border border-slate-900/60 flex flex-col gap-2">
        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest pl-1">Seleccionar Flujo de Desarrollo (Dev Type):</span>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {FLOWS.map((f) => {
            const isSelected = selectedFlow === f.id;
            return (
              <button
                key={f.id}
                onClick={() => handleFlowChange(f.id)}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                  isSelected 
                    ? f.color + ' border-current shadow-sm'
                    : 'border-slate-900 bg-slate-950/20 text-slate-400 hover:border-slate-800 hover:text-white'
                }`}
              >
                <div className="font-semibold text-xs leading-none">{f.label}</div>
                <div className="text-[9px] text-slate-500 truncate mt-1">{f.description}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Interactive Flowchart */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="font-mono text-xs text-slate-500 uppercase tracking-widest pl-1 mb-1">
            Etapas del Tipo de Proyecto
          </div>
          
          <div className="flex flex-col gap-3 relative">
            {/* Draw a subtle vertical connection line between nodes in the layout */}
            <div className="absolute left-[29px] top-6 bottom-6 w-0.5 bg-gradient-to-b from-orange-500/30 via-emerald-500/30 to-indigo-500/30 hidden sm:block"></div>

            {currentNodes.map((node, index) => {
              const NodeIcon = node.icon;
              const isActive = node.id === activeNodeId;
              const nodeTheme = getColorTheme(node.category);
              
              return (
                <div key={node.id} className="relative flex items-center">
                  <button
                    onClick={() => setActiveNodeId(node.id)}
                    className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all duration-300 text-left border cursor-pointer z-10 ${
                      isActive 
                        ? `${nodeTheme.border} ${nodeTheme.bg} bg-slate-950/20 ${nodeTheme.glow}` 
                        : 'border-slate-800 bg-[#070c14]/80 hover:border-slate-700 hover:bg-[#0d1422]/60'
                    }`}
                  >
                    <div className={`p-2.5 rounded-lg border transition-all duration-300 ${
                      isActive ? 'bg-slate-950 border-current ' + nodeTheme.text : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}>
                      <NodeIcon className="w-5 h-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className={`font-display text-sm font-semibold transition-colors ${
                        isActive ? nodeTheme.text : 'text-slate-200'
                      }`}>
                        {node.title}
                      </h4>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {node.tools.slice(0, 3).join(' • ')}
                      </p>
                    </div>

                    <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${
                      isActive ? 'rotate-90 text-emerald-400' : 'group-hover:translate-x-1'
                    }`} />
                  </button>

                  {/* Interconnected dynamic trace graphic representing physical connection */}
                  {isActive && (
                    <motion.div 
                      layoutId="activeTrace"
                      className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 rotate-45 border-t border-r border-inherit bg-slate-950 hidden lg:block"
                      style={{ 
                        borderColor: node.category === 'signals' ? '#f97316' : node.category === 'hardware' ? '#f59e0b' : node.category === 'firmware' ? '#10b981' : node.category === 'backend' ? '#06b6d4' : '#6366f1' 
                      }}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Audit Terminal Console */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeNode.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col h-full"
            >
              <div className={`border rounded-2xl bg-[#050912] overflow-hidden flex flex-col border-slate-800 ${theme.glow}`}>
                {/* Custom Console Header */}
                <div className="bg-slate-950/80 px-4 py-3 flex items-center justify-between border-b border-slate-900">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-red-500/80"></span>
                      <span className="w-3 h-3 rounded-full bg-yellow-500/80"></span>
                      <span className="w-3 h-3 rounded-full bg-green-500/80"></span>
                    </div>
                    <span className="text-xs font-mono text-slate-500 ml-2 flex items-center gap-1">
                      <Terminal className="w-3 h-3" /> terminal_auditoria_{activeNode.id}.sh
                    </span>
                  </div>
                  <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${theme.badge}`}>
                    {activeNode.category}
                  </span>
                </div>

                {/* Content Panel */}
                <div className="p-6 flex flex-col gap-5">
                  <div>
                    <h4 className="text-slate-200 font-display text-lg font-bold flex items-center gap-2">
                      <span className={theme.text}>⚡</span> {activeNode.title}
                    </h4>
                    <p className="text-slate-400 text-sm mt-2 leading-relaxed">
                      {activeNode.description}
                    </p>
                  </div>

                  <div className="bg-slate-950/40 border border-slate-900/60 p-4 rounded-xl">
                    <h5 className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
                      Rol de Rodrigo en esta Capa:
                    </h5>
                    <p className="text-slate-300 text-sm leading-relaxed">
                      {activeNode.role}
                    </p>
                  </div>

                  {/* Skills/Technologies Badges */}
                  <div>
                    <h5 className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
                      Herramientas y Tecnologías Aplicadas:
                    </h5>
                    <div className="flex flex-wrap gap-2">
                      {activeNode.tools.map((t, idx) => (
                        <span 
                          key={idx} 
                          className={`text-xs font-mono px-2.5 py-1 rounded-md border ${theme.badge}`}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Code Editor Preview */}
                  <div className="mt-2 flex flex-col">
                    <div className="bg-[#020408] px-4 py-2 border-t border-l border-r border-slate-900 rounded-t-lg font-mono text-[11px] text-slate-500 flex justify-between items-center">
                      <span>snippet_ejemplo.{activeNode.codeLanguage}</span>
                      <span className="text-[10px] text-emerald-500/70 font-bold uppercase">Lectura Real de Código</span>
                    </div>
                    <div className="bg-[#020408] border border-slate-900 p-4 rounded-b-lg font-mono text-[11px] text-emerald-400/90 overflow-x-auto whitespace-pre leading-5 max-h-[220px] shadow-inner">
                      {activeNode.codeSnippet}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
