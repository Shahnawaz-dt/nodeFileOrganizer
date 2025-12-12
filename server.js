// server.js
const express = require('express');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;

const app = express();
const PORT = 3000;

// <-- CONFIG: Change this to the folder you want organized -->
const targetFolder = "C:/Users/consi/Videos";
// <-- /CONFIG -->

const categories = {
  Images: [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".heic"],
  Videos: [".mp4", ".mkv", ".avi", ".mov", ".webm"],
  Documents: [".pdf", ".docx", ".doc", ".txt", ".xls", ".xlsx", ".pptx"],
  Archives: [".zip", ".rar", ".7z", ".tar", ".gz"],
  Audio: [".mp3", ".wav", ".m4a", ".flac"],
  Others: []
};

function getCategory(ext) {
  ext = ext.toLowerCase();
  for (const category in categories) {
    if (categories[category].includes(ext)) return category;
  }
  return "Others";
}

async function ensureDir(dirPath) {
  try {
    await fsp.mkdir(dirPath, { recursive: true });
  } catch (err) {
    // ignore if exists, otherwise rethrow
    if (err.code !== 'EEXIST') throw err;
  }
}

async function uniqueDestination(destPath) {
  // If file already exists, append a numeric suffix before extension
  let dir = path.dirname(destPath);
  let base = path.basename(destPath, path.extname(destPath));
  let ext = path.extname(destPath);
  let candidate = destPath;
  let counter = 1;
  while (true) {
    try {
      await fsp.access(candidate, fs.constants.F_OK);
      // exists -> make new candidate
      candidate = path.join(dir, `${base} (${counter})${ext}`);
      counter++;
    } catch (err) {
      // doesn't exist => ok
      return candidate;
    }
  }
}

async function organizeFolder(folder) {
  const results = { moved: 0, skipped: 0, errors: [] };

  let files;
  try {
    files = await fsp.readdir(folder);
  } catch (err) {
    throw new Error(`Failed to read folder "${folder}": ${err.message}`);
  }

  for (const file of files) {
    const sourcePath = path.join(folder, file);

    try {
      const stat = await fsp.lstat(sourcePath);
      if (stat.isDirectory()) {
        // skip directories (you could add recursion if you want)
        results.skipped++;
        continue;
      }

      const ext = path.extname(file).toLowerCase();
      const category = getCategory(ext);
      const destFolder = path.join(folder, category);

      await ensureDir(destFolder);

      let destPath = path.join(destFolder, file);
      destPath = await uniqueDestination(destPath);

      await fsp.rename(sourcePath, destPath);

      console.log(`Moved "${file}" -> "${category}/"`);
      results.moved++;
    } catch (err) {
      console.error(`Error processing "${file}":`, err);
      results.errors.push({ file, message: err.message });
    }
  }

  return results;
}

/* ---------- Express endpoints & UI ---------- */

// Serve a minimal page with a button that calls /organize
app.get('/', (req, res) => {
  res.send(`<!doctype html>
    
<html>
  <head>
    <meta charset="utf-8"/>
    <title>Organizer</title>
    <style>
     
        /* Basic body styling for context */
       



        /* The magic happens here */
        .footer-credit a {
            color: #007bff; /* A nice, modern blue */
            text-decoration: none; /* Removes the default underline */
            font-weight: 600; /* Makes the name slightly bolder */
            transition: color 0.3s ease, text-decoration 0.3s ease; /* Smooth transition for hover effects */
        }

        /* This is the hover effect */
        .footer-credit a:hover {
            color: #0056b3; /* A darker blue on hover */
            text-decoration: underline; /* Adds the underline back when you hover over it */
        }
      body { font-family: Arial, sans-serif; padding: 2rem; background:#f7f9fc; }
      .copywrite
      .card { background: #fff; padding: 1.5rem; border-radius: 8px; box-shadow: 0 6px 18px rgba(0,0,0,0.06); max-width:720px; margin:auto; }
      button { padding: .6rem 1rem; font-size:1rem; border-radius:6px; cursor:pointer; }
      #log { white-space: pre-wrap; background:#111; color:#b9f2b9; padding:1rem; border-radius:6px; height:220px; overflow:auto; margin-top:1rem; font-family:monospace; }
      .muted { color:#666; font-size:.9rem; }
    </style>
    </head>
  
  
  
  
    <body>
    <div class="card">
      <h1>File Organizer</h1>
      <p class="muted">Target folder: <strong>${targetFolder}</strong></p>
      <button id="btn">Organize</button>
      <button id="clear">Clear log</button>
      <div id="log"></div>
         <div class="footer-credit">
        Made by <a href="https://shahnawaz-ayon.github.io/" target="_blank">Shahnawaz Bulbul Ayon</a>
    </div>
    </div>

    <script>
      const btn = document.getElementById('btn');
      const clear = document.getElementById('clear');
      const log = document.getElementById('log');

      function append(text) {
        log.textContent += text + "\\n";
        log.scrollTop = log.scrollHeight;
      }

      btn.addEventListener('click', async () => {
        append('Starting organization...');

        try {
          btn.disabled = true;
          const res = await fetch('/organize');
          const data = await res.json();
          if (res.ok) {
            append('✅ ' + data.message);
            append('Summary: moved=' + data.summary.moved + ', skipped=' + data.summary.skipped + ', errors=' + data.summary.errors.length);
            if (data.summary.errors.length) {
              append('Errors:');
              data.summary.errors.forEach(e => append('- ' + e.file + ': ' + e.message));
            }
          } else {
            append('❌ Error: ' + (data.message || 'Unknown error'));
          }
        } catch (err) {
          append('❌ Fetch failed: ' + err.message);
        } finally {
          btn.disabled = false;
        }
      });

      clear.addEventListener('click', () => { log.textContent = ''; });
    </script>
  </body>
</html>`);
});

// Endpoint to trigger organization
app.get('/organize', async (req, res) => {
  console.log('Organize button clicked! Starting file organization...');

  try {
    const summary = await organizeFolder(targetFolder);
    console.log('Organization complete!', summary);
    res.status(200).json({ ok: true, message: 'Files organized successfully!', summary });
  } catch (error) {
    console.error('Error during organization:', error);
    res.status(500).json({ ok: false, message: 'An error occurred during file organization.', error: error.message });
  }
});

// http://localhost:3000/
app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
