// Netlify build: assemble the site in dist/ with every script served from this site.
import { cpSync, mkdirSync, rmSync, existsSync, readFileSync, readdirSync } from "node:fs";
const out = "dist";
rmSync(out, { recursive: true, force: true });
mkdirSync(`${out}/vendor`, { recursive: true });
for (const f of ["index.html", "head.js", "app.js"]) cpSync(f, `${out}/${f}`);
cpSync("vendor/pdfjs", `${out}/vendor/pdfjs`, { recursive: true });
const sb = "node_modules/@supabase/supabase-js/dist/umd/supabase.js";
if (!existsSync(sb)) { console.error(`Missing ${sb}. Run npm install first.`); process.exit(1); }
const pkg = JSON.parse(readFileSync("node_modules/@supabase/supabase-js/package.json", "utf8"));
if (pkg.version !== "2.45.4") { console.error(`Expected supabase-js 2.45.4, got ${pkg.version}`); process.exit(1); }
cpSync(sb, `${out}/vendor/supabase.js`);

// Screenshot reader (Tesseract), pinned versions, served from this site
const need = (name, version) => {
  const f = `node_modules/${name}/package.json`;
  if (!existsSync(f)) { console.error(`Missing ${name}. Run npm install first.`); process.exit(1); }
  const v = JSON.parse(readFileSync(f, "utf8")).version;
  if (v !== version) { console.error(`Expected ${name} ${version}, got ${v}`); process.exit(1); }
};
need("tesseract.js", "5.1.1"); need("tesseract.js-core", "5.1.1"); need("@tesseract.js-data/eng", "1.0.0");
const T = `${out}/vendor/tesseract`;
mkdirSync(`${T}/core`, { recursive: true }); mkdirSync(`${T}/lang`, { recursive: true });
cpSync("node_modules/tesseract.js/dist/tesseract.min.js", `${T}/tesseract.min.js`);
cpSync("node_modules/tesseract.js/dist/worker.min.js", `${T}/worker.min.js`);
const cores = readdirSync("node_modules/tesseract.js-core").filter(f => /^tesseract-core.*\.wasm\.js$/.test(f));
if (cores.length < 4) { console.error("tesseract.js-core files missing"); process.exit(1); }
for (const f of cores) cpSync(`node_modules/tesseract.js-core/${f}`, `${T}/core/${f}`);
cpSync("node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", `${T}/lang/eng.traineddata.gz`);
if (existsSync("node_modules/tesseract.js/LICENSE.md")) cpSync("node_modules/tesseract.js/LICENSE.md", `${T}/LICENSE.md`);
console.log(`Built dist/ with self-hosted supabase-js ${pkg.version}, pdf.js, and tesseract.js 5.1.1 (${cores.length} core files)`);
