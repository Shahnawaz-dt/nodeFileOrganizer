// utils/fileUtils.js
const fs = require('fs').promises;
const path = require('path');

async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true }).catch(err => {
    if (err.code !== 'EEXIST') throw err;
  });
}

async function uniqueDestination(destPath) {
  let dir = path.dirname(destPath);
  let base = path.basename(destPath, path.extname(destPath));
  let ext = path.extname(destPath);
  let candidate = destPath;
  let counter = 1;

  while (true) {
    try {
      await fs.access(candidate);
      candidate = path.join(dir, `${base} (${counter})${ext}`);
      counter++;
    } catch {
      return candidate;
    }
  }
}

function getCategory(ext, categories) {
  ext = ext.toLowerCase();
  for (const cat in categories) {
    if (categories[cat].includes(ext)) return cat;
  }
  return "Others";
}

module.exports = { ensureDir, uniqueDestination, getCategory };