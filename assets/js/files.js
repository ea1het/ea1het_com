'use strict';

const menu = document.querySelector('.nav-ham');
menu.onclick = () => {
  const open = document.querySelector('.nav-links').classList.toggle('mobile-open');
  menu.setAttribute('aria-expanded', open);
};

const dialog = document.querySelector('dialog');
const preview = document.querySelector('#preview');
const list = document.querySelector('#files');
const message = document.querySelector('#status');
const images = ['png', 'jpg', 'jpeg', 'jfif', 'gif', 'webp', 'avif', 'svg', 'bmp', 'ico', 'apng'];
const markdown = ['md', 'markdown'];
let request;

dialog.onclose = () => {
  request.abort();
  preview.replaceChildren();
};

async function showPreview(name, url, ext) {
  document.querySelector('#filename').textContent = name;
  document.querySelector('#download').href = url;
  request = new AbortController();
  const { signal } = request;
  preview.textContent = 'Loading preview…';
  dialog.showModal();
  preview.scrollTop = 0;

  function failed() {
    if (!signal.aborted) preview.textContent = 'Preview unavailable. Download the file to open it.';
  }

  if (images.includes(ext) || ext === 'pdf') {
    const media = document.createElement(ext === 'pdf' ? 'iframe' : 'img');
    media.title = name;
    media.alt = name;
    media.onerror = failed;
    media.src = url;
    preview.replaceChildren(media);
    return;
  }

  try {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(response.status);
    const text = await response.text();
    if (signal.aborted) return;
    if (markdown.includes(ext)) {
      // Keep raw HTML disabled and retain markdown-it's URL validation.
      preview.innerHTML = window.markdownit({ html: false }).render(text);
    } else {
      const pre = document.createElement('pre');
      pre.textContent = text;
      preview.replaceChildren(pre);
    }
  } catch {
    failed();
  }
}

function fileRow({ name, size }) {
  const url = '/files/' + encodeURIComponent(name);
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  const canPreview = images.includes(ext) || markdown.includes(ext) || ['pdf', 'txt'].includes(ext);
  const row = document.createElement('li');
  const badge = document.createElement('span');
  badge.textContent = ext.length <= 6 && ext ? ext.toUpperCase() : 'FILE';
  const info = document.createElement('div');
  const link = document.createElement('a');
  link.href = url;
  link.textContent = name;
  const details = document.createElement('small');
  const unit = size >= 1048576 ? (size / 1048576).toFixed(1) + ' MB' : Math.ceil(size / 1024) + ' KB';
  details.textContent = unit + (canPreview ? ' · Preview' : ' · Direct download');
  const download = document.createElement('a');
  download.href = url;
  download.download = name;
  download.className = 'btn btn-primary';
  download.textContent = 'Download';
  download.setAttribute('aria-label', 'Download ' + name);
  if (canPreview) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.onclick = event => {
      event.preventDefault();
      showPreview(name, url, ext);
    };
  } else {
    link.download = name;
  }
  info.append(link, details);
  row.append(badge, info, download);
  return row;
}

async function directory() {
  if (['ea1het.com', 'www.ea1het.com'].includes(location.hostname)) {
    try {
      const response = await fetch('https://api.github.com/repos/ea1het/ea1het_com/contents/files?ref=pages',
        { signal: AbortSignal.timeout(4000) });
      if (response.ok) {
        const entries = await response.json();
        return entries.filter(item => item.type === 'file' && item.name !== 'index.html' && !item.name.startsWith('.'));
      }
    } catch {
      // Static deployments also carry a snapshot for API outages and rate limits.
    }
  }
  const response = await fetch('/assets/files.json');
  if (!response.ok) throw new Error(response.status);
  return response.json();
}

directory().then(files => {
  files.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  list.replaceChildren(...files.map(fileRow));
  message.textContent = files.length === 1 ? '1 file' : files.length + ' files';
}).catch(() => {
  message.textContent = 'Unable to load files. Please try again later.';
});
