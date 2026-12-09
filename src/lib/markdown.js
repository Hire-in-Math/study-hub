// Tiny, safe markdown renderer (escapes HTML first) for the scratchpad.
const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

function inline(s) {
  return s
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
}

export function renderMarkdown(src = '') {
  const lines = esc(src).split('\n')
  let html = ''
  let list = null
  let inCode = false
  const close = () => {
    if (list) { html += `</${list}>`; list = null }
  }
  for (const line of lines) {
    if (line.startsWith('```')) {
      close()
      html += inCode ? '</code></pre>' : '<pre><code>'
      inCode = !inCode
      continue
    }
    if (inCode) { html += line + '\n'; continue }
    let m
    if ((m = line.match(/^(#{1,3})\s+(.*)/))) { close(); html += `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`; continue }
    if ((m = line.match(/^\s*[-*]\s+\[( |x)\]\s+(.*)/i))) {
      if (list !== 'ul') { close(); html += '<ul style="list-style:none;padding-left:0">'; list = 'ul' }
      html += `<li>${m[1].trim() ? '☑' : '☐'} ${inline(m[2])}</li>`
      continue
    }
    if ((m = line.match(/^\s*[-*]\s+(.*)/))) {
      if (list !== 'ul') { close(); html += '<ul>'; list = 'ul' }
      html += `<li>${inline(m[1])}</li>`
      continue
    }
    if ((m = line.match(/^\s*\d+\.\s+(.*)/))) {
      if (list !== 'ol') { close(); html += '<ol>'; list = 'ol' }
      html += `<li>${inline(m[1])}</li>`
      continue
    }
    close()
    if (/^---+$/.test(line.trim())) html += '<hr/>'
    else if ((m = line.match(/^&gt;\s?(.*)/))) html += `<blockquote>${inline(m[1])}</blockquote>`
    else if (line.trim()) html += `<p>${inline(line)}</p>`
  }
  close()
  if (inCode) html += '</code></pre>'
  return html
}
