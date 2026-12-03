import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'Holt.js',
  description:
    'Zero-dependency, tracing-first JavaScript & TypeScript building blocks for 2D worlds, games, canvas UI, and real-time voice.',
  base: '/holt/',
  cleanUrls: true,
  lastUpdated: false,
  srcExclude: ['**/public/**'],
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/holt/favicon.svg' }],
    ['meta', { name: 'theme-color', content: '#131b23' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:title', content: 'Holt.js — Zero-Dependency 2D Game, Canvas UI & Live Voice Building Blocks' }],
    [
      'meta',
      {
        property: 'og:description',
        content:
          'Modular, tree-shakeable TypeScript libraries (@holtjs/stage2d, @holtjs/live) built for WebGL2/Canvas2D games, deterministic simulation, tracing-first UI, and real-time voice.',
      },
    ],
    ['meta', { property: 'og:url', content: 'https://holt.js.org/' }],
  ],
  themeConfig: {
    logo: '/logo.svg',
    siteTitle: 'Holt.js',
    search: {
      provider: 'local',
    },
    nav: [
      { text: 'Stage2D', link: '/stage2d/', activeMatch: '^/stage2d/' },
      { text: 'Live', link: '/live/', activeMatch: '^/live/' },
      { text: 'Showcase', link: '/stage2d/showcase/index.html', target: '_self' },
      { text: 'AI Agents', link: '/agents/', activeMatch: '^/agents/' },
      {
        text: 'Packages',
        items: [
          { text: '@holtjs/stage2d v0.2.2 (npm)', link: 'https://www.npmjs.com/package/@holtjs/stage2d' },
          { text: '@holtjs/live v0.1.3 (npm)', link: 'https://www.npmjs.com/package/@holtjs/live' },
          { text: 'llms.txt', link: '/llms.txt', target: '_self' },
          { text: 'Stage2D Agent Skill', link: '/stage2d/SKILL.md', target: '_self' },
        ],
      },
    ],
    sidebar: {
      '/stage2d/': [
        {
          text: '@holtjs/stage2d',
          items: [
            { text: 'Getting Started', link: '/stage2d/' },
            { text: '2D Game Primitives', link: '/stage2d/game-primitives' },
            { text: 'Canvas UI & SurfaceTree', link: '/stage2d/ui-and-surfaces' },
            { text: 'Tracing & Observability', link: '/stage2d/tracing' },
            { text: 'Architecture Deep Dive', link: '/stage2d/architecture' },
            { text: 'Interactive Showcase & Examples', link: '/stage2d/examples' },
          ],
        },
        {
          text: 'Live Demos',
          items: [
            { text: '2D Game Engine Lab', link: '/stage2d/showcase/index.html', target: '_self' },
            { text: 'Minimal 2D Game', link: '/stage2d/examples/minimal-game.html', target: '_self' },
            { text: 'Minimal GPU SDF UI', link: '/stage2d/examples/minimal-ui.html', target: '_self' },
          ],
        },
      ],
      '/live/': [
        {
          text: '@holtjs/live',
          items: [
            { text: 'Overview & Subpaths', link: '/live/' },
          ],
        },
      ],
      '/agents/': [
        {
          text: 'AI Agent Integration',
          items: [
            { text: 'Agent Skills & llms.txt', link: '/agents/' },
            { text: 'Raw llms.txt', link: '/llms.txt', target: '_self' },
            { text: 'Raw Stage2D SKILL.md', link: '/stage2d/SKILL.md', target: '_self' },
          ],
        },
      ],
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/botiverse-play/holt' },
    ],
    footer: {
      message: 'Released under the Apache-2.0 License · Built with zero runtime dependencies.',
      copyright: 'Copyright © 2026 Botiverse, Inc. · holt.js.org',
    },
  },
});
