// Netlify build: assemble the site in dist/ with every script served from this site.
import { cpSync, mkdirSync, rmSync, existsSync, readFileSync } from "node:fs";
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
console.log("Built dist/ with self-hosted supabase-js", pkg.version, "and pdf.js");
