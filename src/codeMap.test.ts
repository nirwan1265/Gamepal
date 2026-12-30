// Keeps docs/CODE_MAP.md true: every file it names must exist, and every src folder must be in it.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const map = readFileSync('docs/CODE_MAP.md', 'utf8');
const files = ['app', 'src'].flatMap((root) =>
  (readdirSync(root, { recursive: true }) as string[]).map((f) => `/${root}/${f.replaceAll('\\', '/')}`),
);

it('names only files that exist', () => {
  const named = [...map.matchAll(/`([\w[\]./-]+(?:\.tsx?|\/))`/g)].map((m) => m[1]);
  const linked = [...map.matchAll(/\]\((\w+\.md)/g)].map((m) => `docs/${m[1]}`);
  const missing = [...named, ...linked].filter((f) => !existsSync(f) && !files.some((g) => `${g}/`.endsWith(`/${f.replace(/\/$/, '')}/`)));
  expect(named.length).toBeGreaterThan(100);
  expect(missing).toEqual([]);
});

it('covers every source folder', () => {
  const folders = readdirSync('src', { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `src/${d.name}/`);
  expect(folders.filter((f) => !map.includes(f))).toEqual([]);
});
