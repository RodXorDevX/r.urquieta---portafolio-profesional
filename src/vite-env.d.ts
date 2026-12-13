/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Token de Geolinker o API key de Google Maps (AIza...). Opcional. */
  readonly VITE_GEOLINKER_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
