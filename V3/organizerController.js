// controllers/organizerController.js
const fs = require('fs').promises;
const path = require('path');
const config = require('../config/config');
const { ensureDir, uniqueDestination, getCategory } = require('../utils/fileUtils');

async function organizeFolder() {
  const results = { moved: 0, skipped: 0, errors: [] };
  const folder = config.targetFolder;

  let files;
  try {
    files = await fs.readdir(folder);
  } catch (err) {
    throw new Error(`Cannot read folder: ${err.message}`);
  }

  for (const file of files) {
    const sourcePath = path.join(folder, file);
    try {
      const stat = await fs.lstat(sourcePath);
      if (stat.isDirectory()) {
        results.skipped++;
        continue;
      }

      const ext = path.extname(file);
      const category = getCategory(ext, config.categories);
      const destFolder = path.join(folder, category);

      await ensureDir(destFolder);
      let destPath = await uniqueDestination(path.join(destFolder, file));

      await fs.rename(sourcePath, destPath);
      console.log(`Moved: ${file} → ${category}/`);
      results.moved++;
    } catch (err) {
      console.error(`Error with ${file}:`, err.message);
      results.errors.push({ file, message: err.message });
    }
  }

  return results;
}

module.exports = { organizeFolder };