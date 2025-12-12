const btn = document.getElementById('btn');
const clear = document.getElementById('clear');
const log = document.getElementById('log');
const folderSpan = document.getElementById('folder');

fetch('/config') // Optional: expose config via API if you want dynamic folder name
  .then(r => r.text())
  .then(f => folderSpan.textContent = f)
  .catch(() => folderSpan.textContent = 'Configured Folder');

function append(text) {
  log.textContent += text + '\n';
  log.scrollTop = log.scrollHeight;
}

btn.addEventListener('click', async () => {
  append('Starting organization...');
  btn.disabled = true;

  try {
    const res = await fetch('/organize');
    const data = await res.json();

    if (data.ok) {
      append('Success: ' + data.message);
      append(`Moved: ${data.summary.moved}, Skipped: ${data.summary.skipped}`);
      if (data.summary.errors.length) {
        append('Errors:');
        data.summary.errors.forEach(e => append(`- ${e.file}: ${e.message}`));
      }
    } else {
      append('Error: ' + data.message);
    }
  } catch (err) {
    append('Request failed: ' + err.message);
  } finally {
    btn.disabled = false;
  }
});

clear.addEventListener('click', () => log.textContent = '');