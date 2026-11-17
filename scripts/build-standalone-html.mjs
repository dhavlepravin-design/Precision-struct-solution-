import fs from 'fs';
import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { build } from 'vite';

const rootDir = process.cwd();
const outDir = path.resolve(rootDir, 'dist-standalone');
const targetPublicFile = path.resolve(
  rootDir,
  'public/Precision_Struct_French_Door_Designer.html'
);

async function run() {
  await build({
    root: rootDir,
    mode: 'production',
    publicDir: false,
    logLevel: 'silent',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    build: {
      outDir,
      emptyOutDir: true,
      cssCodeSplit: false,
      assetsInlineLimit: 100_000_000,
      rollupOptions: {
        output: {
          format: 'iife',
          inlineDynamicImports: true,
          entryFileNames: 'bundle.js',
          assetFileNames: 'bundle.[ext]',
        },
      },
    },
  });

  const htmlRaw = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
  const assetsFiles = fs.readdirSync(outDir);
  const jsFile = assetsFiles.find((f) => f.endsWith('.js'));
  const cssFile = assetsFiles.find((f) => f.endsWith('.css'));

  if (!jsFile) {
    throw new Error('Standalone bundle.js not found.');
  }

  let jsContent = fs.readFileSync(path.join(outDir, jsFile), 'utf8');
  const cssContent = cssFile ? fs.readFileSync(path.join(outDir, cssFile), 'utf8') : '';

  // Inline /logo.png as base64 data URL so standalone HTML works 100% offline via file://
  const logoPath = path.resolve(rootDir, 'public/logo.png');
  if (fs.existsSync(logoPath)) {
    const logoBase64 = fs.readFileSync(logoPath).toString('base64');
    const logoDataUrl = `data:image/png;base64,${logoBase64}`;
    jsContent = jsContent.split('"/logo.png"').join(JSON.stringify(logoDataUrl));
    jsContent = jsContent.split("'/logo.png'").join(JSON.stringify(logoDataUrl));
  }

  // Prevent premature </script> termination inside string literals
  const safeJs = jsContent.replace(/<\/script>/gi, '<\\/script>');
  const safeCss = cssContent.replace(/<\/style>/gi, '<\\/style>');

  // Strip external stylesheet & module script tags emitted by Vite and inline clean CSS + IIFE JS
  let standaloneHtml = htmlRaw
    .replace(/<link[^>]+rel="stylesheet"[^>]*>/gi, '')
    .replace(/<script[^>]*type="module"[^>]*src="[^"]*"[^>]*><\/script>/gi, '')
    .replace(/<script[^>]*src="[^"]*"[^>]*><\/script>/gi, '');

  if (safeCss) {
    standaloneHtml = standaloneHtml.replace(
      '</head>',
      `  <style>\n${safeCss}\n  </style>\n</head>`
    );
  }

  standaloneHtml = standaloneHtml.replace(
    '</body>',
    `  <script>\n${safeJs}\n  </script>\n</body>`
  );

  fs.mkdirSync(path.dirname(targetPublicFile), { recursive: true });
  fs.writeFileSync(targetPublicFile, standaloneHtml, 'utf8');

  // Cleanup temp folder
  fs.rmSync(outDir, { recursive: true, force: true });

  const sizeKb = Math.round(fs.statSync(targetPublicFile).size / 1024);
  console.log(`Built standalone HTML: ${targetPublicFile} (${sizeKb} KB)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
