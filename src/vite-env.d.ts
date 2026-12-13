/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API key de Google Maps (AIza...) para la vista satelital. Opcional: sin ella se usa Leaflet. */
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
