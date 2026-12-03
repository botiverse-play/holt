import { defineConfig, passthroughImageService } from 'astro/config';
import starlight from '@astrojs/starlight';

const BASE = '/holt';
const baseUrl = (p) => `${BASE === '/' ? '' : BASE}/${p.replace(/^\/+/, '')}`;

export default defineConfig({
  site: 'https://botiverse-play.github.io',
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
          label: '@holtjs/stage2d',
          items: [
            { label: 'Getting Started', slug: 'stage2d' },
            { label: '2D Game Primitives', slug: 'stage2d/game-primitives' },
            { label: 'Canvas UI & SurfaceTree', slug: 'stage2d/ui-and-surfaces' },
            { label: 'Tracing-Native Observability', slug: 'stage2d/tracing' },
            { label: 'Architecture Deep Dive', slug: 'stage2d/architecture' },
            { label: 'Showcase & Examples', slug: 'stage2d/examples' },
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
            { label: 'Full 2-Tab Engine Lab ↗', link: baseUrl('stage2d/showcase/index.html') },
            { label: 'Minimal 2D Game ↗', link: baseUrl('stage2d/examples/minimal-game.html') },
            { label: 'Minimal GPU SDF UI ↗', link: baseUrl('stage2d/examples/minimal-ui.html') },
            { label: 'Raw llms.txt ↗', link: baseUrl('llms.txt') },
            { label: 'Raw Stage2D SKILL.md ↗', link: baseUrl('stage2d/SKILL.md') },
          ],
        },
      ],
    }),
  ],
});
