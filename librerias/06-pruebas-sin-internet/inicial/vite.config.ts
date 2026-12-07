// Vite arma la app (npm run dev y npm run build), y Vitest corre las pruebas con la misma configuración.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Rutas relativas: así la app funciona en cualquier carpeta del servidor, no solo en la raíz
  base: './',
  test: {
    include: ['src/**/*.test.ts'],
    // Antes de cada archivo de pruebas: MSW en Node (src/mocks/servidor.ts)
    setupFiles: ['src/mocks/servidor.ts'],
  },
});
