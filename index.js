// Story Directory 1.2.1 — bundled parser, no secondary module request.
// Read-only parser: no HTML execution, no chat writes.
function stripThinking(raw) {
  return String(raw ?? '').replace(/<thinking\b[^>]*>[\s\S]*?<\/thinking\s*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
}
function field(raw, tag) {
  return new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}\\s*>`, 'i').exec(raw)?.[1] ?? '';
}
function clean(s) {
  return s.replace(/<[^>]*>/g, '').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim();
}
function parseMessage(m, id) {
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
function buildIndex(chat) { return chat.map(parseMessage); }
function matches(row,q,filter,marks) {
  if (filter==='scenes' && !row.isScene || filter==='theater' && !row.theater || filter==='marks' && !marks.has(row.id)) return false;
  const query=q.trim().toLowerCase();
  if (!query) return true;
  if (/^#\d+$/.test(query)) return row.id===Number(query.slice(1));
  return `${row.scene} ${row.title} ${row.preview}`.toLowerCase().includes(query) || row.searchable.includes(query);
}

const NS='st-story-dir';
const ctx=()=>{try{return globalThis.SillyTavern?.getContext?.();}catch(e){console.warn('[Story Directory] context unavailable',e);return null;}};
const $=(s,r=document)=>r.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// Read the host state live, not themed geometry or a latched GENERATION_STARTED event.
function isGenerating(){
  const flag=document.body?.getAttribute('data-generating');
  if(flag!==null&&flag!==undefined)return flag==='true';
  // Older builds set this inline themselves (not via theme CSS).
  return $('#mes_stop')?.style.display==='flex';
}
function syncGeneration(){
  if(!dock)return;
  if(isGenerating()&&reading)exitReader();
  if(!dock.hidden)updateDock();
}

let reading=false, session=0, previousScroll=0;
let rows=[], cache=[], active=-1, key='', marks=new Set(), open=false, focus=false, busy=false, pending=false, refreshTimer, searchTimer, page=0, observer, chatRevision=0;
const limit=60;
let panel, dock, list, search, filter, status, floor, focusButton, drawerToggle, prev, next, markButton;
const currentKey=()=>{const c=ctx();let id=c?.chatId??'';try{id=c?.getCurrentChatId?.()??id;}catch{}return JSON.stringify([c?.characterId??null,c?.groupId??null,id]);};
const storageKey=()=>NS+':'+key;
function loadState(){try{const s=JSON.parse(localStorage.getItem(storageKey())||'{}');marks=new Set((s.marks||[]).filter(Number.isInteger));active=Number.isInteger(s.active)?s.active:-1;}catch{marks=new Set();active=-1;}}
function save(){try{localStorage.setItem(storageKey(),JSON.stringify({marks:[...marks],active}));}catch{}}
function el(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x;}
function button(text,handler,cls=''){const b=el('button',cls,text);b.type='button';b.addEventListener('click',handler);return b;}
function setStatus(t){status.textContent=t;}
function nativeNode(id){return $(`#chat .mes[mesid="${id}"]`);}
function applyFocus(){const chat=$('#chat'); if(!chat)return;chat.classList.toggle('stsd-focus',reading&&focus);chat.querySelectorAll('.stsd-selected').forEach(n=>n.classList.remove('stsd-selected'));const node=nativeNode(active);if(reading&&focus&&node)node.classList.add('stsd-selected');document.body.classList.toggle('stsd-reading',reading&&focus&&!!node);}
function setFocus(v){focus=v;applyFocus();focusButton.textContent='退出阅读';focusButton.setAttribute('aria-pressed',String(reading));}
function exitReader(){session++;reading=false;setFocus(false);togglePanel(false);dock.hidden=true;$('#stsd-launch').hidden=false;const chat=$('#chat');if(chat)chat.scrollTop=previousScroll;setStatus('已退出阅读模式');}
function chapterRows(){return rows.some(r=>r.isScene)&&filter.value!=='all'?rows.filter(r=>r.isScene):rows;}
async function startReader(){if(reading||busy)return;if(isGenerating()){globalThis.toastr?.warning?.('请先结束生成');return;}refresh();if(!rows.length){globalThis.toastr?.info?.('请先打开一个有消息的角色聊天。');return;}previousScroll=$('#chat')?.scrollTop||0;reading=true;session++;$('#stsd-launch').hidden=true;dock.hidden=false;filter.value=rows.some(r=>r.isScene)?'scenes':'all';search.value='';const chapters=chapterRows();const target=rows[active]||chapters[0];await jump(target.id);if(reading&&!focus){togglePanel(true);}}
function updateDock(){const r=rows[active]; dock.querySelector('.stsd-current').textContent=r?`${r.isScene&&r.scene?'第 '+r.scene+' 幕 · ':''}#${r.id} ${r.title}`:'选择一幕开始阅读'; const total=rows.length;floor.max=String(Math.max(0,total-1));floor.placeholder=total?`0–${total-1}`:'楼层';if(document.activeElement!==floor)floor.value=r?String(r.id):'';markButton.textContent=marks.has(active)?'★ 已收藏':'☆ 收藏';const nav=chapterRows();prev.disabled=busy||isGenerating()||!nav.some(x=>x.id<active);next.disabled=busy||isGenerating()||!nav.some(x=>x.id>active);const chapters=filter.value!=='all'&&rows.some(x=>x.isScene);prev.textContent=chapters?'← 上一幕':'← 上一层';next.textContent=chapters?'下一幕 →':'下一层 →';markButton.disabled=busy||!r;focusButton.disabled=false;}
function navRows(){const q=search?.value||'';return rows.filter(r=>matches(r,q,/^#\d+$/.test(q.trim())?'all':filter?.value||'scenes',marks));}
function render(){if(!panel)return;const filtered=navRows();const max=Math.max(0,Math.ceil(filtered.length/limit)-1);page=Math.min(page,max);list.replaceChildren();const frag=document.createDocumentFragment();for(const r of filtered.slice(page*limit,(page+1)*limit)){const b=button('',()=>jump(r.id),'stsd-row');b.classList.toggle('stsd-active',r.id===active);b.setAttribute('aria-current',r.id===active?'true':'false');const meta=el('span','stsd-meta',`${r.isScene&&r.scene?'第 '+r.scene+' 幕 · ':''}#${r.id} ${r.isUser?'· 用户':''}${r.theater?' · 小剧场':''}${marks.has(r.id)?' · ★':''}`);b.append(meta,el('strong','',r.title),el('span','stsd-preview',r.preview));frag.append(b);}if(!filtered.length)frag.append(el('p','stsd-empty','没有匹配的楼层。可切换「全部楼层」。'));list.append(frag);panel.querySelector('.stsd-count').textContent=`${rows.length} 楼 · ${rows.filter(r=>r.isScene).length} 幕 · 匹配 ${filtered.length}`;panel.querySelector('.stsd-page').textContent=`${page+1} / ${max+1}`;panel.querySelector('.stsd-back').disabled=page===0;panel.querySelector('.stsd-forward').disabled=page===max;updateDock();}
function refresh(force=false){const c=ctx();if(!c||!Array.isArray(c.chat)){rows=[];cache=[];setStatus('尚未读取到聊天，请打开角色聊天后重试。');return;}const k=currentKey();if(k!==key){if(reading)exitReader();chatRevision++;key=k;cache=[];rows=[];page=0;setFocus(false);loadState();}const chat=c.chat;const newRows=[];const newCache=[];for(let i=0;i<chat.length;i++){const m=chat[i];const old=cache[i];const signature=[m?.mes,m?.title,m?.is_user,m?.is_system];const row=!force&&old&&signature.every((v,j)=>v===old.sig[j])?old.row:parseMessage(m,i);newRows.push(row);newCache.push({sig:signature,row});}rows=newRows;cache=newCache;if(filter.value==='scenes'&&!rows.some(r=>r.isScene)&&rows.length)filter.value='all';marks=new Set([...marks].filter(i=>i>=0&&i<rows.length));if(active>=rows.length)active=-1;render();}
function scheduleRefresh(){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{if(busy||isGenerating()){pending=true;return;}pending=false;refresh();},150);}
function togglePanel(v=!open){open=v;panel.hidden=!v;drawerToggle.setAttribute('aria-expanded',String(v));if(v){refresh();const ix=navRows().findIndex(r=>r.id===active);if(ix>=0){page=Math.floor(ix/limit);render();}requestAnimationFrame(()=>list.querySelector('.stsd-active')?.scrollIntoView({block:'nearest'}));}}
async function jump(id){if(isGenerating()){setStatus('生成中，请结束生成后再跳转。');return;}if(busy||!Number.isInteger(id)||id<0||id>=rows.length){if(!busy)setStatus('请输入有效楼层（从 0 开始）');return;}busy=true;const revision=chatRevision;const k=currentKey();const token=session;updateDock();setStatus(`正在定位 #${id}…`);try{let node=nativeNode(id);if(!node){const run=ctx()?.executeSlashCommandsWithOptions;if(typeof run==='function'){try{const result=await run(`/chat-jump ${id}`);if(result?.isError)console.warn('[Story Directory]',result.errorMessage);}catch(e){console.warn('[Story Directory] Native jump failed',e);}}for(let i=0;i<25&&!nativeNode(id)&&currentKey()===k&&token===session;i++)await sleep(120);node=nativeNode(id);} // fallback for older load-more interface
    for(let i=0;i<200&&!node&&currentKey()===k&&token===session;i++){const more=$('#show_more_messages');if(!more)break;const before=$('#chat .mes')?.getAttribute('mesid');more.click();for(let j=0;j<20;j++){await sleep(80);if(token!==session||nativeNode(id)||$('#chat .mes')?.getAttribute('mesid')!==before)break;}node=nativeNode(id);if(!node&&$('#chat .mes')?.getAttribute('mesid')===before)break;}
    if(revision!==chatRevision||currentKey()!==k||token!==session||!reading)return;if(isGenerating()){exitReader();return;}if(!node)throw new Error('酒馆没有加载目标楼层；请检查版本与 /chat-jump 命令是否可用。');active=id;save();togglePanel(false);setFocus(!isGenerating());node.scrollIntoView({block:'start',behavior:'auto'});node.classList.add('stsd-flash');setTimeout(()=>node.classList.remove('stsd-flash'),1000);setStatus(`已定位 #${id} · 原生渲染`);
  }catch(e){if(currentKey()===k&&token===session){applyFocus();setStatus(e.message||'定位失败');}}finally{busy=false;if(pending){pending=false;refresh();}render();}}
function step(dir){const a=chapterRows();const r=dir<0?[...a].reverse().find(x=>x.id<active):a.find(x=>x.id>active);if(r)jump(r.id);}
function init(){if($('#stsd-dock'))return;const c=ctx();dock=el('section','stsd-dock');dock.id='stsd-dock';dock.setAttribute('aria-label','剧情阅读导航');const top=el('div','stsd-docktop');drawerToggle=button('☰ 目录',()=>togglePanel());drawerToggle.setAttribute('aria-expanded','false');top.append(drawerToggle,el('span','stsd-current','选择一幕开始阅读'),button('退出阅读',exitReader));const controls=el('div','stsd-controls');prev=button('← 上一幕',()=>step(-1));next=button('下一幕 →',()=>step(1));floor=el('input','stsd-floor');floor.type='number';floor.inputMode='numeric';floor.min='0';floor.setAttribute('aria-label','酒馆楼层编号');const go=button('跳转',()=>{if(floor.value.trim())jump(Number(floor.value));});floor.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go.click();}});focusButton=button('退出阅读',exitReader);focusButton.hidden=true;markButton=button('☆ 收藏',()=>{if(active<0)return;marks.has(active)?marks.delete(active):marks.add(active);save();render();});controls.append(prev,next,floor,go,markButton);status=el('div','stsd-status','目录自动读取当前聊天');status.setAttribute('aria-live','polite');dock.append(top,controls,status);panel=el('aside','stsd-panel');panel.id='stsd-panel';panel.hidden=true;panel.setAttribute('aria-label','剧情目录');const head=el('div','stsd-panelhead');head.append(el('strong','','剧情目录'),button('×',()=>togglePanel(false)));search=el('input','stsd-search');search.type='search';search.placeholder='搜索标题、正文或 #楼层';search.setAttribute('aria-label','搜索剧情');search.addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{page=0;render();list.scrollTop=0;},180);});filter=el('select','stsd-filter');for(const [v,t] of [['scenes','剧情幕'],['all','全部楼层'],['theater','有小剧场'],['marks','收藏']]){const opt=el('option','',t);opt.value=v;filter.append(opt);}filter.setAttribute('aria-label','筛选楼层');filter.addEventListener('change',()=>{page=0;render();list.scrollTop=0;});const inputs=el('div','stsd-inputs');inputs.append(search,filter);list=el('div','stsd-list');const pager=el('div','stsd-pager');pager.append(button('上一页',()=>{page--;render();list.scrollTop=0;},'stsd-back'),el('span','stsd-page'),button('下一页',()=>{page++;render();list.scrollTop=0;},'stsd-forward'));panel.append(head,inputs,el('div','stsd-count'),list,pager);const launch=button('📖 小说阅读',startReader,'stsd-launch');launch.id='stsd-launch';dock.hidden=true;document.body.append(launch,dock,panel);mountEntrances();console.info('[Story Directory] v1.2.1 UI mounted');bindEvents();document.addEventListener('click',e=>{if(reading&&e.target instanceof Element&&e.target.closest('#chat .mes_buttons, #chat .mes_edit_buttons, #chat .mes_edit, #chat .swipe_left, #chat .swipe_right, #form_sheld')){e.preventDefault();e.stopImmediatePropagation();}},true);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dock.hidden){if(open)togglePanel(false);else exitReader();}});let observed=$('#chat');if(observed){observer=new MutationObserver(()=>{if(reading&&focus){if(!nativeNode(active)&&!busy)exitReader();else applyFocus();}});observer.observe(observed,{childList:true});}refresh();}
let boundSource;
function bindEvents(){const c=ctx();if(!c?.eventSource?.on||boundSource===c.eventSource)return;boundSource=c.eventSource;const events=c.event_types||c.eventTypes||{};for(const name of ['CHAT_CHANGED','MESSAGE_RECEIVED','MESSAGE_SENT','MESSAGE_EDITED','MESSAGE_DELETED','MESSAGE_SWIPED','CHARACTER_MESSAGE_RENDERED','USER_MESSAGE_RENDERED'])if(events[name])c.eventSource.on(events[name],()=>{if(name==='CHAT_CHANGED'){if(reading||busy)exitReader();chatRevision++;cache=[];active=-1;key='';filter.value='scenes';search.value='';}if(name==='MESSAGE_DELETED'){if(reading||busy)exitReader();active=-1;marks.clear();save();setStatus('楼层编号可能变化，已清空当前收藏。');}scheduleRefresh();});for(const name of ['GENERATION_STARTED','GENERATION_ENDED','GENERATION_STOPPED'])if(events[name])c.eventSource.on(events[name],(type,options,dryRun)=>{
  if(name==='GENERATION_STARTED'&&(dryRun===true||options?.dryRun===true||options?.dry_run===true))return;
  // Events are hints only. The host can emit STARTED before a dry run or before setting its UI state.
  setTimeout(()=>{syncGeneration();if(!isGenerating())scheduleRefresh();},0);
});}
// Three independent entry points, including native extension surfaces.
function openDirectory(){startReader();}
function mountEntrances(){
  const menu=$('#extensionsMenu');
  if(menu&&!$('#stsd-menu-entry')){const item=el('div','list-group-item flex-container flexGap5');item.id='stsd-menu-entry';const b=button('📖 小说阅读 / Story Directory',openDirectory,'extensionsMenuExtensionButton');item.append(b);menu.append(item);}
  const settings=$('#extensions_settings2')||$('#extensions_settings');
  if(settings&&!$('#stsd-settings-entry')){const entry=el('div','stsd-settings-entry');entry.id='stsd-settings-entry';entry.append(el('strong','','剧情目录 · Story Directory v1.2.1'),button('📖 进入小说阅读模式',openDirectory,'stsd-settings-launch'));settings.append(entry);}
}
function boot(){try{if(!document.body)return;init();mountEntrances();bindEvents();watchGeneration();}catch(e){console.error('[Story Directory] initialization error',e);}}
let generationObserver;
function watchGeneration(){
  if(generationObserver||!document.body)return;
  generationObserver=new MutationObserver(records=>{
    if(records.some(r=>r.target===document.body||r.target.id==='mes_stop'))syncGeneration();
  });
  generationObserver.observe(document.body,{subtree:true,attributes:true,attributeFilter:['data-generating','style']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
// Some themes and ST versions mount the native menu after extension initialization.
setInterval(()=>{boot();syncGeneration();if((open||reading)&&!busy&&!isGenerating()&&(currentKey()!==key||ctx()?.chat?.length!==rows.length)){try{refresh();}catch(e){console.warn('[Story Directory] refresh error',e);}}},2000);
