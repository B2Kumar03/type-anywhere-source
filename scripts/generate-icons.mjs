/**
 * Generates PNG extension icons from public/icons/icon.svg
 * Requires: npm install sharp --save-dev
 */
import { readFileSync, mkdirSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const svgPath = join(root, 'public', 'icons', 'icon.svg');
const outDir = join(root, 'public', 'icons');

async function main() {
  let sharp;
  try {
    sharp = (await import('sharp')).default;
  } catch {
    console.warn('sharp not installed — skipping PNG generation. Run: npm install sharp --save-dev');
    process.exit(0);
  }

  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

  const svg = readFileSync(svgPath);
  const sizes = [16, 32, 48, 128];

  for (const size of sizes) {
    const out = join(outDir, `icon${size}.png`);
    await sharp(svg).resize(size, size).png().toFile(out);
    console.log(`Created ${out}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
