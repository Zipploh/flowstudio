// List the motion graphics templates as JSON: id, category, title, description, duration and,
// for templates that take them, the props (with the demo values as examples).
//   node motion-library/catalog.mjs            -> every template
//   node motion-library/catalog.mjs --props    -> only templates the video editor can fill in
// Templates are only registered here, never built, so no DOM is needed.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const ctx = { console, document: { documentElement: { classList: { contains: () => true } } } };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['js/engine.js', 'graphics/core.js', 'graphics/batch-a.js', 'graphics/batch-b.js', 'graphics/batch-c.js', 'graphics/batch-d.js', 'graphics/batch-e.js']) {
  vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f });
}
const onlyProps = process.argv.includes('--props');
const out = ctx.MG.registry
  .filter(d => !onlyProps || d.props)
  .map(d => ({ id: d.id, cat: d.cat, title: d.title, desc: d.desc || '', dur: d.dur, props: d.props || null }));
process.stdout.write(JSON.stringify(out, null, 2) + '\n');
