import { defineConfig, passthroughImageService } from 'astro/config';
import starlight from '@astrojs/starlight';

const BASE = '/';

export default defineConfig({
  site: 'https://holt.js.org',
  base: BASE,
  image: {
    service: passthroughImageService(),
  },
  integrations: [
    starlight({
      title: 'Holt.js',
      description:
        'Open-source TypeScript packages for 2D & 2.5D web games, procedural sprite baking, and real-time voice.',
      logo: {
        src: './src/assets/logo.svg',
        alt: 'Holt.js',
      },
      favicon: '/favicon.svg',
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/botiverse-play/holt' },
      ],
      customCss: ['./src/styles/starlight.css'],
      sidebar: [
        {
          label: '@holtjs/stage',
          items: [
            { label: 'Getting Started', slug: 'stage' },
            { label: '2.5D Survival Worlds', slug: 'stage/survival-sandbox' },
            { label: '2D Game Systems', slug: 'stage/game-primitives' },
            { label: 'Canvas UI & Layout', slug: 'stage/ui-and-surfaces' },
            { label: 'WebGPU, Input & Video', slug: 'stage/webgpu-and-kernel' },
            { label: 'Architecture', slug: 'stage/architecture' },
            { label: 'Debugging & Snapshots', slug: 'stage/tracing' },
            { label: 'Showcase & Examples', slug: 'stage/examples' },
          ],
        },
        {
          label: '@holtjs/craft',
          items: [
            { label: '3D & Pixel Asset Baker', slug: 'craft' },
          ],
        },
        {
          label: '@holtjs/live',
          items: [
            { label: 'Voice & Dictation SDK', slug: 'live' },
          ],
        },
      ],
    }),
  ],
});
