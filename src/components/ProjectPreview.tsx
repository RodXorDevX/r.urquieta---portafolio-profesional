import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Square, Activity, Cpu, Layers, Settings, Zap, 
  RotateCw, Terminal, Check, Copy, Sliders, Gauge, Radio, Sparkles,
  ShoppingBag, Server, Database, Plus, Trash2, ArrowRight
} from 'lucide-react';

interface ProjectPreviewProps {
  projectId: string;
  previewType?: 'chart' | 'plc' | 'centrifuge' | 'license' | 'multimeter' | 'marketplace';
}

export function ProjectPreview({ projectId, previewType }: ProjectPreviewProps) {
  // Common states
  const [copied, setCopied] = useState(false);

  // 6. Marketplace / Full-Stack States
  const [marketProducts, setMarketProducts] = useState([
    { id: 1, name: 'Sensor O3 MQ131', price: 45000, stock: 12 },
    { id: 2, name: 'ESP32 DevKit V4', price: 12500, stock: 24 },
    { id: 3, name: 'Sonda Temp PT100', price: 29000, stock: 6 },
    { id: 4, name: 'Driver Motor L298N', price: 8500, stock: 18 }
  ]);
  const [marketCart, setMarketCart] = useState<{ id: number; name: string; price: number; qty: number }[]>([]);
  const [apiLogs, setApiLogs] = useState<string[]>([
    'SYSTEM: Inicializando API de E-Commerce en puerto 3000...',
    'SYSTEM: Base de datos Postgres conectada exitosamente.',
    'GET /api/products - 200 OK (Cargados 4 productos en inventario)'
  ]);

  const addApiLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setApiLogs(prev => [`[${timestamp}] ${message}`, ...prev.slice(0, 10)]);
  };

  const handleAddToCart = (product: typeof marketProducts[0]) => {
    if (product.stock <= 0) return;
    
    addApiLog(`POST /api/cart/add - Body: { id: ${product.id} }`);
    
    setMarketProducts(prev => prev.map(p => p.id === product.id ? { ...p, stock: p.stock - 1 } : p));
    setMarketCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        addApiLog(`PUT /api/cart/update - Incrementar cantidad de [${product.name}] a: ${existing.qty + 1}`);
        return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      addApiLog(`POST /api/cart/add - Añadido nuevo producto al carrito: [${product.name}]`);
      return [...prev, { id: product.id, name: product.name, price: product.price, qty: 1 }];
    });
  };

  const handleRemoveFromCart = (itemId: number) => {
    const cartItem = marketCart.find(item => item.id === itemId);
    if (!cartItem) return;

    addApiLog(`DELETE /api/cart/remove/${itemId} - Eliminando del carrito`);
    setMarketProducts(prev => prev.map(p => p.id === itemId ? { ...p, stock: p.stock + cartItem.qty } : p));
    setMarketCart(prev => prev.filter(item => item.id !== itemId));
  };

  const handleCheckout = () => {
    const total = marketCart.reduce((sum, item) => sum + item.price * item.qty, 0);
    addApiLog(`POST /api/checkout - Procesando orden de compra por un total de $${total.toLocaleString()}`);
    setMarketCart([]);
    addApiLog(`SYSTEM: Checkout de orden finalizado. Generada Orden de Trabajo: ORD-${Math.floor(Math.random() * 90000 + 10000)}`);
  };

  // 1. Chart / Telemetry States (iot-monitor)
  const [sensorMa, setSensorMa] = useState<number>(12);
  const [butterworthFilter, setButterworthFilter] = useState<boolean>(true);
  const [chartData, setChartData] = useState<number[]>([]);
  const chartInterval = useRef<number | null>(null);

  // 2. PLC States (ozone-machine)
  const [plcOn, setPlcOn] = useState<boolean>(false);
  const [o3Frequency, setO3Frequency] = useState<number>(45);
  const [oilLevel, setOilLevel] = useState<number>(75);
  const [valveOpen, setValveOpen] = useState<boolean>(false);

  // 3. Centrifuge States (prp-medical)
  const [spinning, setSpinning] = useState<boolean>(false);
  const [rpm, setRpm] = useState<number>(2500);
  const [timeLeft, setTimeLeft] = useState<number>(30); // seconds for demo
  const [cycleCompleted, setCycleCompleted] = useState<boolean>(false);
  const centrifugeTimer = useRef<number | null>(null);

  // 4. License States (ozone-retro)
  const [rentalDays, setRentalDays] = useState<number>(30);
  const [deviceId, setDeviceId] = useState<string>('O3-MED-854X');
  const [payloadResult, setPayloadResult] = useState<string>('');
  const [generating, setGenerating] = useState<boolean>(false);

  // 5. Multimeter / PCB diagnostics (pcb-rev)
  const [selectedTP, setSelectedTP] = useState<string | null>(null);
  const testPoints = {
    'TP1': { name: 'Regulador 5V (LDO)', voltage: '5.01 V', ripple: '12 mV', status: 'Estable' },
    'TP2': { name: 'MCU VCC (ESP32)', voltage: '3.29 V', ripple: '45 mV', status: 'Estable' },
    'TP3': { name: 'Oscilador XTAL', voltage: '1.65 V', ripple: 'N/A', status: '24.00 MHz OK' },
    'TP4': { name: 'Salida Optoacoplador', voltage: '24.02 V', ripple: '120 mV', status: 'Señal Conmutada' },
    'TP5': { name: 'Filtro EMI Entrada', voltage: '220.4 V CA', ripple: '50 Hz', status: 'Línea de Red OK' },
  };

  // Effect for telemetry simulator (chart)
  useEffect(() => {
    if (previewType === 'chart') {
      // Seed initial data
      setChartData(Array.from({ length: 24 }, () => 10 + Math.random() * 4));

      chartInterval.current = window.setInterval(() => {
        setChartData((prev) => {
          const nextData = [...prev.slice(1)];
          // Convert mA to engineering units (e.g. 0-100 Bar / °C)
          // 4mA -> 0%, 20mA -> 100%
          const percent = Math.max(0, (sensorMa - 4) / 16);
          const baseVal = percent * 80;
          
          // Noise factor
          const rawNoise = (Math.random() - 0.5) * (butterworthFilter ? 1.2 : 12.0);
          const finalVal = Math.max(0, Math.min(100, baseVal + rawNoise));
          nextData.push(finalVal);
          return nextData;
        });
      }, 150);
    }
    return () => {
      if (chartInterval.current) clearInterval(chartInterval.current);
    };
  }, [previewType, sensorMa, butterworthFilter]);

  // Effect for centrifuge countdown
  useEffect(() => {
    if (spinning && timeLeft > 0) {
      centrifugeTimer.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setSpinning(false);
            setCycleCompleted(true);
            if (centrifugeTimer.current) clearInterval(centrifugeTimer.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (!spinning && centrifugeTimer.current) {
      clearInterval(centrifugeTimer.current);
    }
    return () => {
      if (centrifugeTimer.current) clearInterval(centrifugeTimer.current);
    };
  }, [spinning, timeLeft]);

  // Generate payload
  const handleGeneratePayload = () => {
    setGenerating(true);
    setTimeout(() => {
      const timestamp = Math.floor(Date.now() / 1000).toString(16).toUpperCase();
      const randomHex = Array.from({ length: 8 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase()).join(' ');
      const daysHex = rentalDays.toString(16).padStart(2, '0').toUpperCase();
      const payload = `0xAA 0x55 [${deviceId}] 0x0F 0x${daysHex} [TS:${timestamp}] ${randomHex} 0xED`;
      setPayloadResult(payload);
      setGenerating(false);
    }, 800);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // RENDER CHART PREVIEW (iot-monitor)
  const renderChartPreview = () => {
    const isCritical = sensorMa > 18.5;
    const engineeringVal = (((sensorMa - 4) / 16) * 100).toFixed(1);

    return (
      <div className="flex flex-col gap-4 bg-slate-950 p-4 rounded-xl border border-slate-900/80">
        <div className="flex justify-between items-center border-b border-slate-900 pb-2">
          <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1.5 uppercase">
            <Radio className="w-3.5 h-3.5 animate-pulse" /> Simulación de ADC e Instrumentación
          </span>
          <span className="text-[9px] font-mono text-slate-500">CANAL: CH_ANALOG_0</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Controls */}
          <div className="md:col-span-5 flex flex-col gap-4 bg-slate-900/40 p-3.5 rounded-lg border border-slate-900/60">
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">Transmisor 4-20mA</span>
                <span className={`${isCritical ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}`}>
                  {sensorMa.toFixed(2)} mA
                </span>
              </div>
              <input 
                type="range"
                min="4.00"
                max="20.00"
                step="0.1"
                value={sensorMa}
                onChange={(e) => setSensorMa(parseFloat(e.target.value))}
                className="w-full accent-emerald-500 h-1 bg-slate-950 rounded-lg"
              />
              <div className="flex justify-between text-[9px] font-mono text-slate-500">
                <span>4mA (Zero)</span>
                <span>12mA (50%)</span>
                <span>20mA (Span)</span>
              </div>
            </div>

            <div className="flex items-center justify-between bg-slate-950/80 p-2.5 rounded-lg border border-slate-900">
              <div className="flex flex-col">
                <span className="text-xs text-slate-300 font-mono">Filtro Butterworth</span>
                <span className="text-[9px] text-slate-500 font-mono">Reduce ruidos industriales</span>
              </div>
              <button
                onClick={() => setButterworthFilter(!butterworthFilter)}
                className={`px-3 py-1 text-[10px] font-mono rounded cursor-pointer transition-colors ${
                  butterworthFilter 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                    : 'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}
              >
                {butterworthFilter ? 'ACTIVADO' : 'DESACTIVADO'}
              </button>
            </div>

            {isCritical && (
              <motion.div 
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="bg-red-950/20 border border-red-900/40 p-2.5 rounded-lg text-center"
              >
                <span className="text-[10px] font-mono text-red-400 font-bold">⚠️ EXCESO DE SPAN - ALERTA INDUSTRIAL ACTIVA</span>
              </motion.div>
            )}
          </div>

          {/* Visual Display */}
          <div className="md:col-span-7 bg-[#02050b] rounded-lg border border-slate-900 p-3 flex flex-col justify-between h-44 relative overflow-hidden">
            <div className="absolute top-2 right-2 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
              <span className="text-[9px] font-mono text-emerald-500">LIVE TELEMETRY</span>
            </div>

            {/* Simulated Plot Screen */}
            <div className="flex-1 flex items-end gap-[2px] h-28 relative">
              {/* Plot Background Lines */}
              <div className="absolute inset-0 flex flex-col justify-between opacity-10">
                <div className="w-full h-[1px] bg-emerald-500"></div>
                <div className="w-full h-[1px] bg-emerald-500"></div>
                <div className="w-full h-[1px] bg-emerald-500"></div>
                <div className="w-full h-[1px] bg-emerald-500"></div>
              </div>

              {chartData.map((val, i) => (
                <div 
                  key={i} 
                  className="flex-1 bg-emerald-500/10 border-t-2 border-emerald-400/80 transition-all duration-75 relative group"
                  style={{ height: `${Math.max(4, val)}%` }}
                >
                  {/* Subtle dot at the top of each bar */}
                  <div className="absolute -top-[3px] left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-300 rounded-full"></div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 border-t border-slate-900/80 pt-2 mt-1">
              <span>Magnitud Física: <strong className="text-white">{engineeringVal}%</strong></span>
              <span>Filtrado: <strong className={butterworthFilter ? 'text-emerald-400' : 'text-amber-400'}>{butterworthFilter ? 'DSP_ON' : 'DSP_BYPASS'}</strong></span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // RENDER PLC PREVIEW (ozone-machine)
  const renderPlcPreview = () => {
    return (
      <div className="flex flex-col gap-4 bg-slate-950 p-4 rounded-xl border border-slate-900/80">
        <div className="flex justify-between items-center border-b border-slate-900 pb-2">
          <span className="text-[10px] font-mono text-orange-400 flex items-center gap-1.5 uppercase">
            <Settings className="w-3.5 h-3.5" /> Simulación de Interfaz HMI & Automatización PLC
          </span>
          <span className="text-[9px] font-mono text-slate-500">PLC: DELTA AS300</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Controller Panel */}
          <div className="md:col-span-5 flex flex-col gap-3 bg-slate-900/40 p-3.5 rounded-lg border border-slate-900/60">
            <button
              onClick={() => {
                setPlcOn(!plcOn);
                if (!plcOn) setValveOpen(true);
                else setValveOpen(false);
              }}
              className={`w-full py-2.5 rounded-lg text-xs font-mono font-bold tracking-wider cursor-pointer border transition-all ${
                plcOn 
                  ? 'bg-red-500/10 text-red-400 border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)]' 
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              }`}
            >
              {plcOn ? '🔴 PARAR SISTEMA DE EMISIÓN (O3)' : '🟢 INICIAR CICLO AUTOMÁTICO'}
            </button>

            <div className="flex flex-col gap-1 mt-1">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">Freq. Generador (Hz)</span>
                <span className="text-white font-bold">{o3Frequency} Hz</span>
              </div>
              <input 
                type="range"
                min="20"
                max="80"
                value={o3Frequency}
                disabled={!plcOn}
                onChange={(e) => setO3Frequency(Number(e.target.value))}
                className="w-full accent-orange-500 h-1 bg-slate-950 rounded-lg disabled:opacity-40"
              />
            </div>

            <div className="flex justify-between items-center bg-slate-950/60 p-2 rounded border border-slate-900">
              <span className="text-xs text-slate-400 font-mono">Solenoide O2</span>
              <button
                disabled={!plcOn}
                onClick={() => setValveOpen(!valveOpen)}
                className={`px-2 py-0.5 text-[9px] font-mono rounded cursor-pointer disabled:opacity-30 ${
                  valveOpen ? 'bg-orange-500/20 text-orange-400' : 'bg-slate-800 text-slate-500'
                }`}
              >
                {valveOpen ? 'ABIERTA (ON)' : 'CERRADA (OFF)'}
              </button>
            </div>
          </div>

          {/* HMI Graphic Screen */}
          <div className="md:col-span-7 bg-[#0b0c10] border-2 border-slate-800 rounded-lg p-3.5 flex flex-col justify-between h-44 font-mono text-[11px] relative">
            <div className="absolute top-2 right-2 text-[9px] text-orange-400 flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${plcOn ? 'bg-orange-400 animate-ping' : 'bg-slate-600'}`}></span>
              HMI ACTIVE
            </div>

            {/* Industrial Schema visualizer */}
            <div className="flex-1 flex justify-around items-center border border-slate-900/80 rounded bg-slate-950/80 p-2 mt-3">
              {/* Chamber O3 */}
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[9px] text-slate-500">CÁMARA REACTORA</span>
                <div className={`w-12 h-16 rounded border flex items-center justify-center relative overflow-hidden ${
                  plcOn ? 'border-purple-500/50 bg-purple-950/10' : 'border-slate-800 bg-slate-950'
                }`}>
                  {plcOn && (
                    <motion.div 
                      animate={{ opacity: [0.1, 0.7, 0.1] }}
                      transition={{ repeat: Infinity, duration: 0.8 }}
                      className="absolute inset-0 bg-purple-500/20 flex items-center justify-center"
                    >
                      <Zap className="w-4 h-4 text-purple-400 animate-bounce" />
                    </motion.div>
                  )}
                  <span className="text-[10px] text-slate-400 z-10">O₃</span>
                </div>
              </div>

              {/* Solenoid pipe connection */}
              <div className="flex flex-col items-center justify-center">
                <div className={`h-[2px] w-12 ${valveOpen ? 'bg-orange-400' : 'bg-slate-800'}`}></div>
                <span className="text-[8px] text-slate-600 mt-1">VÁLVULA</span>
              </div>

              {/* Oil Tank */}
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-[9px] text-slate-500">FLUIDO (ACEITE)</span>
                <div className="w-12 h-16 rounded border border-slate-800 bg-slate-950 relative overflow-hidden flex items-end">
                  <motion.div 
                    className="w-full bg-amber-500/20 border-t border-amber-500"
                    style={{ height: `${oilLevel}%` }}
                    animate={plcOn ? { height: ['75%', '72%', '75%'] } : {}}
                    transition={{ repeat: Infinity, duration: 2 }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] text-slate-400 font-bold">
                    {oilLevel}%
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-500 border-t border-slate-900/80 pt-2">
              <span>Tiempo Proceso: <strong className="text-white">{plcOn ? '00:14:32' : 'STANDBY'}</strong></span>
              <span>Concentración O3: <strong className="text-white">{plcOn ? `${(o3Frequency * 1.5).toFixed(0)} g/h` : '0 g/h'}</strong></span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // RENDER CENTRIFUGE PREVIEW (prp-medical)
  const renderCentrifugePreview = () => {
    return (
      <div className="flex flex-col gap-4 bg-slate-950 p-4 rounded-xl border border-slate-900/80">
        <div className="flex justify-between items-center border-b border-slate-900 pb-2">
          <span className="text-[10px] font-mono text-cyan-400 flex items-center gap-1.5 uppercase">
            <Zap className="w-3.5 h-3.5" /> Simulador de Centrifugación de Plasma PRP (MCU PIC)
          </span>
          <span className="text-[9px] font-mono text-slate-500">FIRMWARE: C18_v3.2</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Controls */}
          <div className="md:col-span-5 flex flex-col gap-3 bg-slate-900/40 p-3.5 rounded-lg border border-slate-900/60 font-mono">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Velocidad Motor</span>
                <span className="text-cyan-400 font-bold">{rpm} RPM</span>
              </div>
              <input 
                type="range"
                min="1000"
                max="4000"
                step="500"
                value={rpm}
                disabled={spinning}
                onChange={(e) => setRpm(Number(e.target.value))}
                className="w-full accent-cyan-500 h-1 bg-slate-950 rounded-lg disabled:opacity-40"
              />
            </div>

            <div className="flex justify-between items-center mt-1">
              <div className="flex flex-col">
                <span className="text-xs text-slate-300">Tiempo de Ciclo</span>
                <span className="text-[9px] text-slate-500">Temporizador exacto</span>
              </div>
              <span className="text-lg text-white font-bold">{timeLeft}s</span>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-2">
              <button
                onClick={() => {
                  if (spinning) {
                    setSpinning(false);
                  } else {
                    setCycleCompleted(false);
                    setTimeLeft(30);
                    setSpinning(true);
                  }
                }}
                className={`py-2 rounded text-xs font-bold cursor-pointer transition-colors ${
                  spinning 
                    ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
                    : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                }`}
              >
                {spinning ? 'DETENER' : 'INICIAR'}
              </button>

              <button
                disabled={spinning}
                onClick={() => {
                  setTimeLeft(30);
                  setCycleCompleted(false);
                }}
                className="py-2 bg-slate-950 text-slate-400 border border-slate-900 rounded text-xs hover:text-white transition-colors cursor-pointer disabled:opacity-30"
              >
                RESETEAR
              </button>
            </div>
          </div>

          {/* Centrifuge Rotor display */}
          <div className="md:col-span-7 bg-[#05070c] border border-slate-900 rounded-lg p-3.5 flex flex-col items-center justify-center h-44 relative overflow-hidden">
            <AnimatePresence>
              {cycleCompleted && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-emerald-950/90 flex flex-col items-center justify-center z-20 text-center p-3 font-mono border border-emerald-500/20 rounded-lg"
                >
                  <Sparkles className="w-6 h-6 text-emerald-400 mb-1 animate-bounce" />
                  <span className="text-xs text-emerald-300 font-bold uppercase">Ciclo Médico Completado</span>
                  <p className="text-[10px] text-slate-300 mt-1 max-w-[200px]">Plaquetas separadas con éxito de manera segura.</p>
                  <button 
                    onClick={() => setCycleCompleted(false)}
                    className="mt-3 px-3 py-1 bg-emerald-500/20 text-emerald-300 rounded text-[10px] border border-emerald-500/30 cursor-pointer"
                  >
                    ACEPTAR
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-6">
              {/* Rotor container */}
              <div className="relative flex items-center justify-center">
                <div className="w-24 h-24 rounded-full border-4 border-slate-800 flex items-center justify-center relative bg-slate-950">
                  {/* Rotating arms */}
                  <motion.div
                    animate={spinning ? { rotate: 360 } : {}}
                    transition={spinning ? { 
                      repeat: Infinity, 
                      duration: 4000 / rpm, // speed inversely proportional to rpm
                      ease: "linear" 
                    } : {}}
                    className="absolute w-20 h-20 flex items-center justify-center"
                  >
                    {/* Centrifuge test tubes */}
                    <div className="absolute top-0 w-3 h-8 rounded-b bg-rose-500/80 border border-rose-400/50 flex flex-col justify-end p-0.5">
                      <div className="h-4 bg-amber-400/60 rounded-b"></div>
                    </div>
                    <div className="absolute bottom-0 w-3 h-8 rounded-t bg-rose-500/80 border border-rose-400/50 flex flex-col justify-start p-0.5">
                      <div className="h-4 bg-amber-400/60 rounded-t"></div>
                    </div>
                    <div className="absolute left-0 w-8 h-3 rounded-r bg-rose-500/80 border border-rose-400/50 flex flex-row justify-end p-0.5">
                      <div className="w-4 bg-amber-400/60 rounded-r"></div>
                    </div>
                    <div className="absolute right-0 w-8 h-3 rounded-l bg-rose-500/80 border border-rose-400/50 flex flex-row justify-start p-0.5">
                      <div className="w-4 bg-amber-400/60 rounded-l"></div>
                    </div>
                  </motion.div>

                  {/* Centering lock pin */}
                  <div className="w-4 h-4 rounded-full bg-slate-900 border-2 border-slate-700 z-10 flex items-center justify-center">
                    <div className="w-1.5 h-1.5 rounded-full bg-cyan-400"></div>
                  </div>
                </div>
              </div>

              {/* Status metrics panel */}
              <div className="font-mono text-[10px] flex flex-col gap-1 text-slate-400 border-l border-slate-900 pl-4 py-2">
                <span>MOTOR: <strong className={spinning ? 'text-cyan-400' : 'text-slate-500'}>{spinning ? 'SPINNING' : 'STOPPED'}</strong></span>
                <span>DESBALE: <strong className="text-emerald-400">0.05 mg (OK)</strong></span>
                <span>TEMPERATURA: <strong className="text-white">24.6 °C</strong></span>
                <span>VIBRACIÓN: <strong className="text-white">{spinning ? 'MIN_TOLERANCE' : 'NONE'}</strong></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // RENDER LICENSE PREVIEW (ozone-retro)
  const renderLicensePreview = () => {
    return (
      <div className="flex flex-col gap-4 bg-slate-950 p-4 rounded-xl border border-slate-900/80">
        <div className="flex justify-between items-center border-b border-slate-900 pb-2">
          <span className="text-[10px] font-mono text-purple-400 flex items-center gap-1.5 uppercase">
            <Terminal className="w-3.5 h-3.5" /> Generador de Firmware & Payload Encriptado
          </span>
          <span className="text-[9px] font-mono text-slate-500">MÉTODO: AES-128 MODBUS</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Form */}
          <div className="md:col-span-5 flex flex-col gap-3.5 bg-slate-900/40 p-3.5 rounded-lg border border-slate-900/60 font-mono">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] text-slate-400 uppercase">ID de Dispositivo Ozonoterapia</label>
              <input
                type="text"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value.toUpperCase())}
                className="bg-slate-950 border border-slate-900 text-white rounded p-1.5 text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Duración de Licencia</span>
                <span className="text-purple-400 font-bold">{rentalDays} días</span>
              </div>
              <input 
                type="range"
                min="5"
                max="365"
                step="5"
                value={rentalDays}
                onChange={(e) => setRentalDays(Number(e.target.value))}
                className="w-full accent-purple-500 h-1 bg-slate-950 rounded-lg"
              />
            </div>

            <button
              onClick={handleGeneratePayload}
              disabled={generating}
              className="w-full py-2 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded text-xs font-bold hover:bg-purple-500/20 transition-all cursor-pointer disabled:opacity-40"
            >
              {generating ? 'ENCRIPTANDO REGISTROS...' : '💾 GENERAR CARGA DE ACTIVACIÓN'}
            </button>
          </div>

          {/* Terminal output */}
          <div className="md:col-span-7 bg-[#03060c] border border-slate-900 rounded-lg p-3 flex flex-col justify-between h-44 font-mono text-[10px] text-slate-400 relative">
            <div className="flex justify-between items-center text-[8px] text-slate-600 uppercase border-b border-slate-900/60 pb-1">
              <span>Modbus-RTU Crypt Payload</span>
              <span>Enc: AES-CBC</span>
            </div>

            <div className="flex-1 flex flex-col justify-center gap-1.5 py-2">
              {payloadResult ? (
                <>
                  <div className="text-[9px] text-purple-400/90 break-all bg-purple-950/10 p-2 border border-purple-900/20 rounded">
                    {payloadResult}
                  </div>
                  <div className="flex justify-between items-center text-[9px] mt-1">
                    <span className="text-emerald-400 flex items-center gap-1">
                      <span className="w-1 h-1 bg-emerald-400 rounded-full animate-ping"></span>
                      Checksum CRC-16 Válido
                    </span>
                    <button
                      onClick={() => copyToClipboard(payloadResult)}
                      className="text-slate-300 hover:text-white flex items-center gap-1 px-1.5 py-0.5 bg-slate-900 rounded border border-slate-800 transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" /> Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copiar Hex
                        </>
                      )}
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center text-slate-600 italic">
                  Complete los parámetros de arriendo a la izquierda y presione "Generar Carga de Activación" para compilar la carga de firmware Modbus.
                </div>
              )}
            </div>

            <div className="text-[8px] text-slate-600 text-right mt-1 border-t border-slate-900/60 pt-1">
              STATUS: PAYLOAD_READY
            </div>
          </div>
        </div>
      </div>
    );
  };

  // RENDER MULTIMETER / PCB DIAGNOSTICS PREVIEW (pcb-rev)
  const renderMultimeterPreview = () => {
    return (
      <div className="flex flex-col gap-4 bg-slate-950 p-4 rounded-xl border border-slate-900/80">
        <div className="flex justify-between items-center border-b border-slate-900 pb-2">
          <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1.5 uppercase">
            <Layers className="w-3.5 h-3.5 animate-pulse" /> Banco de Pruebas Electrónicas e Ingeniería Inversa
          </span>
          <span className="text-[9px] font-mono text-slate-500">DMM: FLUKE 87V VIRTUAL</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* PCB Layout representation */}
          <div className="md:col-span-7 bg-[#0a140f] border border-emerald-900/20 rounded-lg p-3 flex flex-col justify-between h-44 relative overflow-hidden">
            <span className="text-[8px] font-mono text-emerald-500/50 uppercase tracking-wider block">TRAZADO DE PISTAS MULTICAPA (PCB)</span>
            
            {/* Visual circuit grid nodes */}
            <div className="flex-1 relative flex items-center justify-center mt-2 border border-emerald-950/50 rounded bg-slate-950/80 p-2">
              {/* Fake trace line paths */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
                <path d="M 20 20 L 150 20 L 150 80 L 300 80" stroke="#10b981" strokeWidth="2" fill="none" />
                <path d="M 50 120 L 100 120 L 150 50" stroke="#10b981" strokeWidth="1.5" fill="none" />
                <path d="M 250 30 L 250 110 L 20 110" stroke="#10b981" strokeWidth="1" strokeDasharray="3 3" fill="none" />
              </svg>

              <div className="flex flex-wrap gap-3.5 items-center justify-center z-10">
                {Object.keys(testPoints).map((tp) => (
                  <button
                    key={tp}
                    onClick={() => setSelectedTP(tp)}
                    className={`w-10 h-10 rounded-full border-2 font-mono text-[10px] flex flex-col items-center justify-center cursor-pointer transition-all ${
                      selectedTP === tp
                        ? 'bg-emerald-500 border-white text-slate-950 shadow-[0_0_15px_#10b981] scale-110 font-bold'
                        : 'bg-slate-900 border-emerald-500/40 text-emerald-400 hover:bg-slate-850'
                    }`}
                  >
                    <span>{tp}</span>
                    <span className="text-[6px] opacity-70">probe</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[8px] text-emerald-400/60 font-mono mt-1 text-center">
              ▲ Seleccione un Punto de Prueba (TP) de la tarjeta dañada para medir con el multímetro
            </div>
          </div>

          {/* Multimeter LCD Screen */}
          <div className="md:col-span-5 bg-amber-500 border-4 border-slate-700 rounded-lg p-3.5 flex flex-col justify-between h-44 font-mono text-slate-950 shadow-inner">
            <div className="flex justify-between items-center text-[9px] border-b border-slate-950/20 pb-1">
              <span>AUTO RANGE</span>
              <span>DMM-87V</span>
            </div>

            <div className="flex-1 flex flex-col justify-center items-center py-1">
              {selectedTP ? (
                <>
                  <div className="text-3xl font-bold tracking-tight">
                    {testPoints[selectedTP as keyof typeof testPoints].voltage}
                  </div>
                  <div className="text-[10px] mt-1 uppercase font-semibold text-slate-800">
                    {testPoints[selectedTP as keyof typeof testPoints].name}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-2xl font-bold opacity-30">0.00 V</div>
                  <div className="text-[9px] mt-1 uppercase opacity-40 text-center">PROBES DISCONNECTED</div>
                </>
              )}
            </div>

            <div className="text-[9px] border-t border-slate-950/10 pt-1 flex justify-between">
              <span>Ripple: <strong>{selectedTP ? testPoints[selectedTP as keyof typeof testPoints].ripple : '0 mV'}</strong></span>
              <span>St: <strong className="text-slate-900 font-bold">{selectedTP ? testPoints[selectedTP as keyof typeof testPoints].status : 'STANDBY'}</strong></span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // RENDER MARKETPLACE / FULL-STACK SIMULATOR
  const renderMarketplacePreview = () => {
    const totalCartItems = marketCart.reduce((sum, item) => sum + item.qty, 0);
    const totalCartPrice = marketCart.reduce((sum, item) => sum + item.price * item.qty, 0);

    return (
      <div className="flex flex-col gap-4 bg-slate-950 p-4 rounded-xl border border-slate-900/80">
        <div className="flex justify-between items-center border-b border-slate-900 pb-2">
          <span className="text-[10px] font-mono text-indigo-400 flex items-center gap-1.5 uppercase">
            <ShoppingBag className="w-3.5 h-3.5" /> Arquitectura Full-Stack: Cliente SPA & Servidor API REST
          </span>
          <span className="text-[9px] font-mono text-slate-500">HOST: LOCALHOST:3000</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Frontend SPA */}
          <div className="md:col-span-7 flex flex-col justify-between bg-slate-900/30 p-3.5 rounded-lg border border-slate-900/60 min-h-[220px]">
            <div>
              <div className="flex justify-between items-center mb-2.5 border-b border-slate-800/60 pb-1.5">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse"></span>
                  React Frontend (SPA)
                </span>
                <span className="text-[9px] font-mono text-indigo-400 font-bold">VITE DEV_SERVER</span>
              </div>

              {/* Products Catalog */}
              <div className="grid grid-cols-2 gap-2">
                {marketProducts.map((p) => (
                  <div key={p.id} className="bg-slate-950/80 p-2 rounded border border-slate-900 flex flex-col justify-between gap-1 font-mono text-[10px]">
                    <div className="flex justify-between items-start gap-1">
                      <span className="text-white font-bold truncate">{p.name}</span>
                      <span className="text-slate-500 text-[8px]">Stock: {p.stock}</span>
                    </div>
                    <div className="flex justify-between items-center mt-1 pt-1 border-t border-slate-900/40">
                      <span className="text-emerald-400 font-semibold">${p.price.toLocaleString()}</span>
                      <button
                        onClick={() => handleAddToCart(p)}
                        disabled={p.stock <= 0}
                        className={`px-1.5 py-0.5 rounded text-[8px] font-bold cursor-pointer transition-colors ${
                          p.stock > 0
                            ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20'
                            : 'bg-slate-900 text-slate-600 border border-slate-950'
                        }`}
                      >
                        {p.stock > 0 ? '+ COMPRAR' : 'SIN STOCK'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shopping Cart Bar */}
            <div className="mt-3 bg-slate-950/90 p-2 rounded-lg border border-slate-900/80 flex flex-col gap-1.5 font-mono text-[10px]">
              <div className="flex justify-between text-slate-400 border-b border-slate-900 pb-1">
                <span>Carrito ({totalCartItems} items)</span>
                <span>Total: <strong className="text-white">${totalCartPrice.toLocaleString()}</strong></span>
              </div>
              
              {marketCart.length > 0 ? (
                <div className="flex flex-col gap-1 max-h-[60px] overflow-y-auto py-1">
                  {marketCart.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-[9px] text-slate-300">
                      <span>{item.qty}x {item.name}</span>
                      <div className="flex items-center gap-2">
                        <span>${(item.price * item.qty).toLocaleString()}</span>
                        <button
                          onClick={() => handleRemoveFromCart(item.id)}
                          className="text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={handleCheckout}
                    className="mt-1 w-full py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded font-bold transition-all text-[9px] cursor-pointer"
                  >
                    🚀 FINALIZAR ORDEN DE COMPRA (CHECKOUT)
                  </button>
                </div>
              ) : (
                <span className="text-center text-slate-600 italic py-1 text-[9px]">
                  Carrito vacío. Presione "+ COMPRAR" en los productos de arriba.
                </span>
              )}
            </div>
          </div>

          {/* Backend API Server Console */}
          <div className="md:col-span-5 bg-[#03050a] border border-slate-900 rounded-lg p-3 flex flex-col justify-between min-h-[220px] font-mono text-[10px] relative">
            <div>
              <div className="flex justify-between items-center text-[9px] text-slate-500 border-b border-slate-900 pb-1.5 mb-2">
                <span className="flex items-center gap-1.5 text-indigo-400">
                  <Server className="w-3.5 h-3.5 animate-pulse" /> Express.js Server
                </span>
                <span className="text-emerald-400 flex items-center gap-1">
                  <span className="w-1 h-1 bg-emerald-400 rounded-full animate-ping"></span>
                  PORT: 3000
                </span>
              </div>

              {/* Status panels */}
              <div className="grid grid-cols-2 gap-2 mb-2 font-mono text-[8px] text-slate-400">
                <div className="bg-slate-900/60 p-1.5 rounded border border-slate-900 flex items-center justify-between">
                  <span>API REST:</span>
                  <span className="text-emerald-400 font-bold">ONLINE</span>
                </div>
                <div className="bg-slate-900/60 p-1.5 rounded border border-slate-900 flex items-center justify-between">
                  <span>DATABASE:</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-0.5"><Database className="w-2.5 h-2.5" /> POSTGRES</span>
                </div>
              </div>

              {/* Live console logs */}
              <div className="bg-black/90 p-2 rounded border border-slate-900 h-[110px] overflow-y-auto flex flex-col gap-1 text-[8.5px] text-slate-400 scrollbar-thin">
                {apiLogs.map((log, i) => {
                  let colorClass = 'text-slate-400';
                  if (log.includes('SYSTEM:')) colorClass = 'text-cyan-400 font-bold';
                  else if (log.includes('POST')) colorClass = 'text-emerald-400';
                  else if (log.includes('PUT')) colorClass = 'text-amber-400';
                  else if (log.includes('DELETE')) colorClass = 'text-red-400';
                  else if (log.includes('GET')) colorClass = 'text-indigo-400';

                  return (
                    <div key={i} className={`break-words ${colorClass}`}>
                      {log}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="text-[8px] text-slate-600 text-right mt-1.5 border-t border-slate-900/60 pt-1">
              STATUS: API_LOGS_ACTIVE
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mt-4 border-t border-slate-900 pt-4">
      <span className="text-xs font-mono text-slate-400 block mb-3 uppercase tracking-wider">🔬 Vista Previa Interactiva & Simulación:</span>
      
      {previewType === 'chart' && renderChartPreview()}
      {previewType === 'plc' && renderPlcPreview()}
      {previewType === 'centrifuge' && renderCentrifugePreview()}
      {previewType === 'license' && renderLicensePreview()}
      {previewType === 'multimeter' && renderMultimeterPreview()}
      {previewType === 'marketplace' && renderMarketplacePreview()}
    </div>
  );
}
