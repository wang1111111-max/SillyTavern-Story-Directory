// Read-only parser: no HTML execution, no chat writes.
export function stripThinking(raw) {
  return String(raw ?? '').replace(/<thinking\b[^>]*>[\s\S]*?<\/thinking\s*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
}
function field(raw, tag) {
  return new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}\\s*>`, 'i').exec(raw)?.[1] ?? '';
}
function clean(s) {
  return s.replace(/<[^>]*>/g, '').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim();
}
export function parseMessage(m, id) {
  const raw = String(m?.mes ?? '');
  const text = stripThinking(raw);
  const slate = field(text,'Slate') || text;
  const scene = clean(field(slate,'Scene_NO') || field(slate,'Chapter_NO')).slice(0,32);
  const explicitTitle = clean(field(slate,'Scene_Title') || field(slate,'Chapter_Title')).slice(0,150);
  // Conservative headings: a standalone chapter/scene line near the start, not dialogue.
  const headingText = (field(text,'content') || text).slice(0,2500);
  const heading = headingText.split(/\r?\n/).slice(0,12).map(line => line.trim().replace(/^#{1,6}\s+/, '').replace(/^\*\*(.*?)\*\*$/, '$1')).find(line => line.length <= 150 && /^(?:第[零〇一二三四五六七八九十百千万两\d]+[章节幕回卷](?:[\s：:·—-]|$)|(?:chapter|scene|part)\s+(?:\d+|[ivxlcdm]+)(?:[\s：:·.—-]|$))/i.test(line));
  const title = explicitTitle || heading || '';
  const content = field(text,'content');
  const theater = /<(?:RandomTheater|Theater|SideStory|小剧场)\b/i.test(text) || /<小剧场[\s>]/i.test(text);
  const isScene = !m?.is_user && Boolean(scene || title);
  const preview = clean(content || text.replace(/<(?:Snapshot|Todo|RandomTheater|suggestion|Slate|seeds)\b[^>]*>[\s\S]*?<\/(?:Snapshot|Todo|RandomTheater|suggestion|Slate|seeds)\s*>/gi,'')).slice(0,110);
  const fallback = m?.is_user ? '用户消息' : (m?.is_system ? '系统标记消息' : '角色消息');
  return { id, scene: isScene ? scene : '', title: isScene ? title || `第 ${scene} 幕` : (clean(String(m?.title ?? '')).slice(0,80) || preview.slice(0,30) || fallback), isScene, theater, isUser: Boolean(m?.is_user), isSystem: Boolean(m?.is_system), preview, searchable: clean(content || text).toLowerCase() };
}
export function buildIndex(chat) { return chat.map(parseMessage); }
export function matches(row,q,filter,marks) {
  if (filter==='scenes' && !row.isScene || filter==='theater' && !row.theater || filter==='marks' && !marks.has(row.id)) return false;
  const query=q.trim().toLowerCase();
  if (!query) return true;
  if (/^#\d+$/.test(query)) return row.id===Number(query.slice(1));
  return `${row.scene} ${row.title} ${row.preview}`.toLowerCase().includes(query) || row.searchable.includes(query);
}
