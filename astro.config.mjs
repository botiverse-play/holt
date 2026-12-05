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
      title: 'HOLT',
      description:
        'Open-source TypeScript 2D & 2.5D game and motion-compositing engine for browsers, Bun, and Node.js — with transparent alpha overlays, FFmpeg 60 FPS compositing, sprite baking, and spatial voice.',
      favicon: '/favicon.svg',
      head: [
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        },
        {
          tag: 'link',
          attrs: { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: true },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'stylesheet',
            href: 'https://fonts.googleapis.com/css2?family=Fredoka:wght@600;700&family=JetBrains+Mono:wght@400;600;700&family=Outfit:wght@500;600;700;800;900&family=Rubik+Bubbles&display=swap',
          },
        },
      ],
      components: {
        ThemeProvider: './src/components/ThemeProvider.astro',
        ThemeSelect: './src/components/ThemeSelect.astro',
        SiteTitle: './src/components/SiteTitle.astro',
      },
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/botiverse-play/holt' },
      ],
      customCss: ['./src/styles/starlight.css'],
      sidebar: [
        {
          label: 'Explore',
          items: [
            { label: 'Interactive Playground', link: '/' },
            { label: 'Showcase & Demos', slug: 'stage/examples' },
          ],
        },
        {
          label: '@holtjs/stage',
          items: [
            { label: 'Getting Started', slug: 'stage' },
            { label: '2.5D Survival Worlds', slug: 'stage/survival-sandbox' },
            { label: '2D Game Systems', slug: 'stage/game-primitives' },
            { label: 'Canvas UI & Layout', slug: 'stage/ui-and-surfaces' },
            { label: 'WebGPU, Input & Video', slug: 'stage/webgpu-and-kernel' },
            { label: 'Video Production Workflow', slug: 'stage/video-workflow' },
            { label: 'Architecture', slug: 'stage/architecture' },
            { label: 'Debugging & Snapshots', slug: 'stage/tracing' },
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
