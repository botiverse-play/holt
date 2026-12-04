import { defineConfig, passthroughImageService } from 'astro/config';
import starlight from '@astrojs/starlight';

const BASE = '/';
const baseUrl = (p) => `${BASE === '/' ? '' : BASE}/${p.replace(/^\/+/, '')}`;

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
        'Zero-dependency, tracing-native TypeScript engines for 2D worlds, games, GPU SDF canvas UI, and real-time voice.',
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
            { label: 'WebGPU, Kernel & 60fps Video', slug: 'stage/webgpu-and-kernel' },
            { label: '2.5D Survival Sandbox', slug: 'stage/survival-sandbox' },
            { label: '2D Game Primitives', slug: 'stage/game-primitives' },
            { label: 'Canvas UI & SurfaceTree', slug: 'stage/ui-and-surfaces' },
            { label: 'Tracing-Native Observability', slug: 'stage/tracing' },
            { label: 'Architecture Deep Dive', slug: 'stage/architecture' },
            { label: 'Showcase & Examples', slug: 'stage/examples' },
          ],
        },
        {
          label: '@holtjs/craft',
          items: [
            { label: 'HD 3D, Pixel & Autotiles', slug: 'craft' },
          ],
        },
        {
          label: '@holtjs/live',
          items: [
            { label: 'Overview & 25 Subpaths', slug: 'live' },
          ],
        },
        {
          label: 'AI Agent Integration',
          items: [
            { label: 'Agent Skills & llms.txt', slug: 'agents' },
          ],
        },
        {
          label: 'Live WebGL2 Demos',
          items: [
            { label: 'Full 2-Tab Engine Lab ->', link: baseUrl('stage/showcase/index.html') },
            { label: 'Minimal 2D Game ->', link: baseUrl('stage/examples/minimal-game.html') },
            { label: 'Minimal GPU SDF UI ->', link: baseUrl('stage/examples/minimal-ui.html') },
            { label: 'Raw llms.txt ->', link: baseUrl('llms.txt') },
            { label: 'Raw Stage SKILL.md ->', link: baseUrl('stage/SKILL.md') },
          ],
        },
      ],
    }),
  ],
});
