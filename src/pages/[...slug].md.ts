import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';

export const getStaticPaths: GetStaticPaths = async () => {
  const docs = await getCollection('docs');
  const paths: Array<{
    params: { slug: string };
    props: { title: string; description?: string; body: string; id: string; filePath?: string };
  }> = [];
  const seen = new Set<string>();

  for (const entry of docs) {
    const cleanId = entry.id.replace(/^\/+|\/+$/g, '');
    if (!cleanId) continue;
    const props = {
      title: entry.data.title,
      description: entry.data.description,
      body: entry.body ?? '',
      id: cleanId,
      filePath: entry.filePath,
    };
    if (!seen.has(cleanId)) {
      seen.add(cleanId);
      paths.push({ params: { slug: cleanId }, props });
    }
    if (entry.filePath?.endsWith('/index.md') || entry.filePath?.endsWith('/index.mdx')) {
      const indexSlug = `${cleanId}/index`;
      if (!seen.has(indexSlug)) {
        seen.add(indexSlug);
        paths.push({ params: { slug: indexSlug }, props });
      }
    }
  }

  return paths;
};

export const GET: APIRoute = ({ props }) => {
  const { title, description, body, id, filePath } = props as {
    title: string;
    description?: string;
    body: string;
    id: string;
    filePath?: string;
  };
  const ghPath = filePath || `src/content/docs/${id}.md`;
  const lines: string[] = [
    `# ${title}`,
    '',
  ];
  if (description) {
    lines.push(`> ${description}`, '');
  }
  lines.push(
    `- Canonical URL: https://holt.js.org/${id}/`,
    `- GitHub Source: https://github.com/botiverse-play/holt/blob/main/${ghPath}`,
    '',
    '---',
    '',
    body.trim(),
    '',
  );

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  });
};
