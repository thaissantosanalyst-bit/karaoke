// scripts/copy-assets.js
//
// Não há assets para "copiar" nesta fase — manifest.json, *.html, *.css,
// icons/ e data/ já vivem na raiz do projeto, exatamente onde manifest.json
// e os arquivos HTML esperam encontrá-los. Este script só faz uma checagem
// de sanidade pós-build, para avisar cedo se algo essencial estiver faltando
// antes de você tentar carregar a extensão no chrome://extensions.

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

const requiredFiles = [
  "manifest.json",
  "popup.html",
  "popup.css",
  "player.html",
  "player.css",
  "data/catalog.json",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png",
  "dist/background.js",
  "dist/popup.js",
  "dist/player.js",
];

let missing = [];
for (const relativePath of requiredFiles) {
  if (!fs.existsSync(path.join(root, relativePath))) {
    missing.push(relativePath);
  }
}

if (missing.length > 0) {
  console.error("❌ Arquivos ausentes para carregar a extensão:");
  for (const file of missing) console.error(`   - ${file}`);
  process.exitCode = 1;
} else {
  console.log("✅ Build completo. Carregue a pasta do projeto em chrome://extensions (Modo desenvolvedor > Carregar sem compactação).");
}
