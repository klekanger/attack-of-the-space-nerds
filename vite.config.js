/** @type {import('vite').UserConfig} */
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { defineConfig } from 'vitest/config';

// Where `wrangler dev` runs the Worker (worker/index.ts) during development
const WORKER_PORT = 8787;

// The computer's address on the local network. During development the QR code for the phone
// controller needs it, because a phone can not open "localhost" on the computer.
function lanAddress() {
  const addresses = Object.values(networkInterfaces()).flat();
  return addresses.find(
    (address) => address?.family === 'IPv4' && !address.internal
  )?.address;
}

// Starts the Worker together with the dev server, and stops it again
function worker() {
  return {
    name: 'worker',
    apply: 'serve',
    configureServer(server) {
      const wrangler = spawn(
        'wrangler',
        [
          'dev',
          '--port',
          String(WORKER_PORT),
          '--show-interactive-dev-session=false',
        ],
        {
          stdio: ['ignore', 'ignore', 'inherit'],
          env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
        }
      );

      server.httpServer?.once('close', () => wrangler.kill());
      process.once('exit', () => wrangler.kill());
    },
  };
}

export default defineConfig(({ command }) => ({
  plugins: process.env.VITEST ? [] : [worker()],
  define: {
    __LAN_ADDRESS__: JSON.stringify(
      command === 'serve' ? (lanAddress() ?? '') : ''
    ),
  },
  server: {
    // The rooms that connect a phone to the game are in the Worker
    proxy: {
      '/api': { target: `http://127.0.0.1:${WORKER_PORT}`, ws: true },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
  build: {
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    rollupOptions: {
      // The game, and the page that turns a phone into its controller
      input: ['index.html', 'controller.html'],
    },
  },
}));
