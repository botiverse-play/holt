import { defineConfig, passthroughImageService } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import starlightLlmsTxt from 'starlight-llms-txt';

const BASE = '/';

export default defineConfig({
  site: 'https://holt.js.org',
  base: BASE,
  vite: {
    build: {
      target: 'chrome78',
    },
  },
  image: {
    service: passthroughImageService(),
  },
  integrations: [
    starlight({
      title: 'HOLT',
      description:
        'Open-source TypeScript 2D, 2.5D & 3D game and 60 FPS video engine for browsers (WebGPU, WebGL2, Canvas2D), Bun, and Node.js — unified Entity-Component-Script, PBR & glTF 2.0, Dual-Grid tilemaps, transparent alpha overlays, sprite baking, and spatial voice.',
      favicon: '/favicon.svg',
      editLink: {
        baseUrl: 'https://github.com/botiverse-play/holt/blob/main/',
      },
      lastUpdated: true,
      plugins: [
        starlightLlmsTxt({
          projectName: 'Holt.js (@holtjs/stage, @holtjs/craft, @holtjs/live)',
          description:
            'Open-source TypeScript 2D, 2.5D & 3D WebGPU/WebGL2/Canvas2D game and headless 60 FPS video engine (@holtjs/stage), offline 3D->2D & pixel sprite atlas baker (@holtjs/craft), and real-time browser voice & dictation SDK (@holtjs/live).',
          details: [
            '- Every documentation page is also available as raw zero-HTML Markdown by appending `.md` to its path (e.g. `https://holt.js.org/stage.md`, `https://holt.js.org/stage/3d-and-gltf.md`, `https://holt.js.org/stage/save-and-i18n.md`, `https://holt.js.org/craft.md`).',
            '- Install bundled AI Agent Skills directly with `npx skills add botiverse-play/holt`.',
          ].join('\n'),
          promote: ['stage', 'stage/3d-and-gltf', 'stage/architecture', 'agents'],
          customSelectors: {
            all: ['.holt-doc-meta-bar'],
          },
          customSets: [
            {
              label: '@holtjs/stage — 3D, Core & Architecture',
              description: 'Getting started, 3D PBR/glTF/Entity scene graph, architecture, WebGPU kernel, and tracing.',
              paths: ['stage', 'stage/3d-and-gltf', 'stage/architecture', 'stage/webgpu-and-kernel', 'stage/tracing'],
            },
            {
              label: '@holtjs/stage — 2D/2.5D Worlds, UI, Saves & I18n',
              description: '2D/2.5D rigs, rotatable projection, lighting, chunked tilemaps, inventories, ECS, UI, saves, and localization.',
              paths: [
                'stage/rigs-projection-lighting',
                'stage/tilemaps-and-world',
                'stage/game-primitives',
                'stage/ui-and-surfaces',
                'stage/save-and-i18n',
                'stage/survival-sandbox',
              ],
            },
            {
              label: '@holtjs/craft & @holtjs/live',
              description: 'Offline 3D/pixel sprite atlas baker and real-time spatial voice & dictation SDK.',
              paths: ['craft', 'live'],
            },
          ],
          optionalLinks: [
            {
              label: 'Stage Engine Agent Skill (SKILL.md)',
              url: 'https://holt.js.org/stage/SKILL.md',
              description: 'Actionable recipes and invariants for building 2D, 2.5D & 3D games with @holtjs/stage.',
            },
            {
              label: 'Stage Subpath API Reference (subpaths.md)',
              url: 'https://holt.js.org/stage/subpaths.md',
              description: 'Complete exported symbols across all @holtjs/stage subpaths.',
            },
            {
              label: 'Stage Video Production Agent Skill (stage-video/SKILL.md)',
              url: 'https://holt.js.org/stage-video/SKILL.md',
              description: 'Four-gate programmatic 60 FPS video production SOP.',
            },
          ],
        }),
        starlightLinksValidator({
          errorOnRelativeLinks: false,
          exclude: [
            '/',
            '/showcase/**',
            '/llms.txt',
            '/llms-full.txt',
            '/llms-small.txt',
            '/_llms-txt/**',
            '/**/*.md',
            '/**/*.html',
          ],
        }),
      ],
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
        {
          tag: 'script',
          attrs: {
            src: 'https://rum.botiverse.build/rum.js',
            defer: true,
          },
        },
      ],
      components: {
        Head: './src/components/Head.astro',
        PageTitle: './src/components/PageTitle.astro',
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
            { label: 'Agent Skills & llms.txt', slug: 'agents' },
          ],
        },
        {
          label: '@holtjs/stage',
          items: [
            { label: 'Getting Started', slug: 'stage' },
            { label: '3D PBR, glTF & Entity', slug: 'stage/3d-and-gltf' },
            { label: '2D & 2.5D Rigs & Lighting', slug: 'stage/rigs-projection-lighting' },
            { label: 'Tilemaps & World', slug: 'stage/tilemaps-and-world' },
            { label: 'Game Systems & ECS', slug: 'stage/game-primitives' },
            { label: 'UI, Input & Surfaces', slug: 'stage/ui-and-surfaces' },
            { label: 'Saves, Data & I18n', slug: 'stage/save-and-i18n' },
            { label: 'WebGPU, Input & Video', slug: 'stage/webgpu-and-kernel' },
            { label: 'Architecture', slug: 'stage/architecture' },
            { label: 'Debugging & Snapshots', slug: 'stage/tracing' },
          ],
        },
        {
          label: 'Guides & Best Practices',
          items: [
            { label: 'Building a 2.5D Survival Game', slug: 'stage/survival-sandbox' },
            { label: 'Video Production Workflow', slug: 'stage/video-workflow' },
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
