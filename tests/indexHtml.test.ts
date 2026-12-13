import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const meta = (property: string) => html.match(new RegExp(`<meta (?:property|name)="${property}" content="([^"]+)"`))?.[1];

describe('index.html: vista previa al compartir', () => {
  it('og:url apunta al dominio publicado', () => {
    expect(meta('og:url')).toBe('https://portfoliodevxrurquieta.vercel.app/');
  });

  it('og:image es una URL absoluta a una imagen que existe en public/', () => {
    const image = meta('og:image');
    expect(image).toBe('https://portfoliodevxrurquieta.vercel.app/og-image.png');
    expect(existsSync(new URL('../public/og-image.png', import.meta.url))).toBe(true);
  });

  it('declara tamaño y texto alternativo de la imagen, y tarjeta grande en X/Twitter', () => {
    expect(meta('og:image:width')).toBe('1200');
    expect(meta('og:image:height')).toBe('630');
    expect(meta('og:image:alt')).toBeTruthy();
    expect(meta('twitter:card')).toBe('summary_large_image');
  });
});
