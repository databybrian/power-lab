// Turns the report text (preview, copy and .md) into blocks, so the PDF uses the same content.
export function reportModel(text) {
  const blocks = [];
  for (const line of text.split('\n')) {
    const last = blocks.at(-1), h = line.match(/^(#{1,3}) (.*)/);
    if (h) blocks.push({ type: 'h' + h[1].length, text: h[2] });
    else if (line.startsWith('- ')) blocks.push({ type: 'li', text: line.slice(2) });
    else if (line.startsWith('|')) {
      if (/^\|[-|]+\|$/.test(line)) continue;
      const row = line.slice(1, -1).split('|').map(c => c.trim());
      if (last?.type === 'table') last.rows.push(row); else blocks.push({ type: 'table', rows: [row] });
    } else if (line.trim()) blocks.push({ type: 'p', text: line });
    else blocks.push({ type: 'gap' });
  }
  return blocks.filter(b => b.type !== 'gap');
}
