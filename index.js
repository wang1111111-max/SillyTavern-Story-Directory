// Story Directory 1.4.0 — isolated reader controls, native message rendering.
(()=>{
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
// Chapters are message roles, not title tags. System-marked character replies remain readable.
function characterNames(c) {
  const names = new Set(); const add=n=>{if(typeof n==='string'&&n.trim())names.add(n.trim());};
  add(c?.name2); add(c?.characters?.[c?.characterId]?.name);
  for(const m of c?.chat||[]) if(!m?.is_user && (!m?.is_system || m.gen_finished || m.extra?.model)) add(m.name);
  return names;
}
function parseMessage(m, id, names=new Set()) {
  const raw=String(m?.mes??''); const text=stripThinking(raw);
  const isUser=Boolean(m?.is_user), isSystem=Boolean(m?.is_system);
  const systemNotice=/^(system|narrator system|系统|sillytavern)$/i.test(String(m?.name??'').trim()) || ['comment','system','narrator'].includes(m?.extra?.type);
  const isChar=!isUser && (!isSystem ? !systemNotice : Boolean(m?.gen_finished || m?.extra?.model || (!systemNotice && names.has(m?.name?.trim()))));
  const body=field(text,'content') || text.replace(/<(?:Snapshot|Todo|RandomTheater|Theater|suggestion|Slate|seeds|status|summary)\b[^>]*>[\s\S]*?<\/(?:Snapshot|Todo|RandomTheater|Theater|suggestion|Slate|seeds|status|summary)\s*>/gi,'');
  const explicit=clean(field(text,'Scene_Title')||field(text,'Chapter_Title')||field(text,'Title')||field(text,'标题')).slice(0,100);
  const lines=body.slice(0,4000).split(/\r?\n/).map(l=>l.trim()).filter(Boolean).slice(0,12);
  const heading=lines.find(l=>l.length<=100&&(/^(?:#{1,6}\s+|第[零〇一二三四五六七八九十百千万两\d]+[章节幕回卷]|(?:chapter|scene|part|episode)\s+(?:\d+|[ivxlcdm]+)\b|\*\*[^*]+\*\*$)/i.test(l)));
  const title=explicit||clean((heading||'').replace(/^#{1,6}\s+/,'').replace(/^\*\*(.*?)\*\*$/,'$1'))||'';
  const preview=clean(body).slice(0,100);
  const theater=/<(?:RandomTheater|Theater|SideStory)\b|<小剧场[\s>]/i.test(text);
  return {id,title:title||preview.slice(0,36)||(isUser?'用户消息':isChar?'角色回复':'系统消息'),isChar,isUser,isSystem,theater,preview,searchable:clean(text).toLowerCase(),scene:'',chapter:0};
}
function buildIndex(chat) {const names=characterNames({chat});let number=0;return chat.map((m,i)=>{const r=parseMessage(m,i,names);if(r.isChar)r.chapter=++number;return r;});}
function matches(row,q,filter,marks) {
  if (filter==='chars' && !row.isChar || filter==='theater' && !row.theater || filter==='marks' && !marks.has(row.id)) return false;
  const query=q.trim().toLowerCase();
  if (!query) return true;
  if (/^#\d+$/.test(query)) return row.id===Number(query.slice(1));
  return `${row.scene} ${row.title} ${row.preview}`.toLowerCase().includes(query) || row.searchable.includes(query);
}

const VERSION='1.4.0', NS='st-story-dir';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const context=()=>globalThis.SillyTavern?.getContext?.();
const chatKey=c=>JSON.stringify([c?.characterId??null,c?.groupId??null,c?.chatId??null]);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const css=`:host{color-scheme:light dark;--bg:#222630;--fg:#f4f5f7;--line:#5b6372;--muted:#b4bdcc;--accent:#9dc4ff;font:14px/1.5 system-ui,sans-serif;color:var(--fg);direction:ltr;writing-mode:horizontal-tb;text-align:left;letter-spacing:normal}*{box-sizing:border-box} [hidden]{display:none!important} button,input,select,textarea{font:inherit;color:inherit;writing-mode:horizontal-tb;letter-spacing:normal;min-width:0;max-width:100%;margin:0;border:1px solid var(--line);border-radius:8px;background:var(--bg);padding:8px 12px;min-height:44px;touch-action:manipulation}button{cursor:pointer;white-space:normal;overflow-wrap:anywhere}button:disabled{opacity:.45;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.surface{background:var(--bg);color:var(--fg);border:1px solid var(--line);box-shadow:0 6px 28px #0005;border-radius:12px;pointer-events:auto}.launch{position:absolute;right:12px;bottom:calc(86px + env(safe-area-inset-bottom,0px));min-width:110px}.dock{position:absolute;left:50%;transform:translateX(-50%);top:calc(6px + env(safe-area-inset-top,0px));width:min(760px,calc(100% - 12px));padding:9px;display:grid;gap:6px}.row{display:flex;gap:6px;align-items:center;min-width:0}.row>*{min-width:0}.current{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:650}.nav{display:grid;grid-template-columns:1fr minmax(64px,.8fr) 1fr;gap:6px}.nav button{white-space:nowrap;overflow-wrap:normal;padding-inline:4px}.dock{z-index:3}.drawer{z-index:4!important}.dock .row button{flex-shrink:0;white-space:nowrap}.status{font-size:12px;color:var(--muted);overflow-wrap:anywhere;max-height:64px;overflow:auto}.drawer{position:absolute;inset:calc(8px + env(safe-area-inset-top,0px)) max(6px,calc((100% - 700px)/2)) calc(8px + env(safe-area-inset-bottom,0px));padding:12px;display:flex;flex-direction:column;gap:8px;z-index:2;overflow:hidden}.list{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;display:grid;align-content:start;gap:6px}.item{text-align:left;display:grid;gap:3px;width:100%;min-height:64px}.item[aria-current=true]{border-color:var(--accent);background:#35445d}.meta,.preview{color:var(--muted);font-size:12px;overflow-wrap:anywhere}.preview{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.grow{flex:1;min-width:0}.space{justify-content:space-between}.floor{width:88px}.diagnostic{width:100%;min-height:120px;resize:vertical;font-size:12px}.settings{display:grid;gap:8px;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--fg)}.settings button{width:100%}.settings strong{overflow-wrap:anywhere}.menu button{width:100%;text-align:left}@media(prefers-color-scheme:light){:host{--bg:#f9fafc;--fg:#202631;--line:#a8b0bd;--muted:#505b6c;--accent:#2159a6}.item[aria-current=true]{background:#e1ebfc}}@media(max-width:480px){.row{gap:4px}.dock{padding:7px}.dock button{padding:6px 8px}.drawer{padding:8px}.floor{width:72px}input,select{font-size:16px}} .drawer{display:flex;flex-direction:column;gap:8px;min-height:0;max-height:none;overflow:hidden;pointer-events:auto}.drawer>*{flex-shrink:0}.drawer .list{flex:1 1 0;min-height:0;display:flex;flex-direction:column;align-items:stretch;gap:6px;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;padding:2px 1px 6px}.drawer .item{flex:0 0 auto;display:flex;flex-direction:column;align-items:stretch;justify-content:center;gap:4px;height:auto;min-height:60px;max-height:none;line-height:1.35;text-align:left;overflow:hidden;padding:10px 12px;pointer-events:auto;touch-action:pan-y}.item strong,.item .meta{display:block;flex:none;min-width:0;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.item strong{font-size:15px;font-weight:650}.item .meta{font-size:11px}.drawer .head{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:5px}.head strong{font-size:15px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.head button{white-space:nowrap;padding-inline:8px}.drawer .filters{display:grid;grid-template-columns:minmax(0,1fr) minmax(90px,auto);gap:6px}.filters input,.filters select{width:100%;min-width:0}.drawer .jumpbar{display:grid;grid-template-columns:minmax(64px,1fr) auto auto auto;gap:5px}.jumpbar .floor{width:100%}.jumpbar button{white-space:nowrap;padding-inline:9px}.drawer .drawerstatus{font-size:12px;line-height:1.35;overflow-wrap:anywhere;color:var(--muted);max-height:4em;overflow:auto}.drawer .drawerstatus:empty{display:none}.drawer .footer button{white-space:nowrap}.drawer .footer span{flex:1;text-align:center}.drawer button:disabled{opacity:.5}.drawer .count{line-height:1.35;font-size:12px}.drawer .diagnostic{max-height:30%;min-height:60px}.drawer .item:active{border-color:var(--accent)}@media(max-width:360px){.drawer{padding:6px;gap:5px}.drawer button{padding-inline:6px}.head strong{font-size:14px}.drawer .filters{grid-template-columns:minmax(0,1fr) 100px}.drawer .item{min-height:56px;padding:8px}.drawer .jumpbar{gap:3px}}`;
function e(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function btn(text,fn,cls){const b=e('button',cls,text);b.type='button';b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();Promise.resolve().then(fn).catch(fail);});return b;}
function imp(n,p,v){n.style.setProperty(p,v,'important');}
function shadowHost(id,container,floating=false){const h=e('div');h.id=id;imp(h,'all','initial');imp(h,'display','block');imp(h,'box-sizing','border-box');imp(h,'writing-mode','horizontal-tb');imp(h,'direction','ltr');imp(h,'font','14px/1.5 system-ui,sans-serif');imp(h,'width','100%');imp(h,'min-width','0');if(floating){for(const [p,v] of Object.entries({position:'fixed',inset:'0',width:'auto',height:'auto','max-width':'none','max-height':'none',margin:'0',padding:'0','z-index':'2147483647','pointer-events':'none',transform:'none',background:'transparent',border:'0',overflow:'visible',visibility:'visible',opacity:'1','clip-path':'none',filter:'none',isolation:'isolate','min-height':'0','max-inline-size':'none','max-block-size':'none'}))imp(h,p,v);}else{imp(h,'margin','8px 0');imp(h,'pointer-events','auto');}const root=h.attachShadow({mode:'open'});root.append(e('style','',css));container.append(h);return root;}
let root,launch,dock,drawer,current,status,prev,next,search,filter,floor,mark,list,count,pager,diagnostic,settingStatus,settingsRoot,menuRoot,drawerStatus,backPage,forwardPage;
let layerMode='normal';
function layerOn(){
 const h=root.host;
 if(typeof h.showPopover==='function'&&typeof h.hidePopover==='function'){
   try{h.setAttribute('popover','manual');if(!h.matches(':popover-open'))h.showPopover();if(h.matches(':popover-open')){layerMode='top-layer';return;}}catch(err){console.warn('[Story Directory] popover fallback',err);}
 }
 h.removeAttribute('popover');if(h.parentNode!==document.documentElement||h!==document.documentElement.lastElementChild)document.documentElement.append(h);layerMode='fixed-fallback';
}
function layerOff(){const h=root?.host;if(!h)return;try{if(h.hasAttribute('popover')&&h.matches(':popover-open'))h.hidePopover();}catch{}h.removeAttribute('popover');if(h.parentNode!==document.body)document.body.append(h);layerMode='normal';}
function ensureLayer(){if(!reading||!root)return;const h=root.host;if(layerMode==='top-layer'){try{if(h.matches(':popover-open'))return;}catch{}}else if(layerMode==='fixed-fallback'&&h.parentNode===document.documentElement&&h===document.documentElement.lastElementChild)return;layerOn();}

let reading=false,busy=false,session=0,active=-1,rows=[],cached=[],key='',marks=new Set(),page=0,lastStatus='就绪 / Ready',previousScroll=0,bound,watch,chatObserver,observedChat,refreshTimer;
const pageSize=40;
const changed=new Map();
const expands={inset:['top','right','bottom','left'],margin:['margin-top','margin-right','margin-bottom','margin-left'],padding:['padding-top','padding-right','padding-bottom','padding-left'],flex:['flex-grow','flex-shrink','flex-basis']};
function override(n,props){if(!n)return;let old=changed.get(n);if(!old){old=new Map();changed.set(n,old);}for(const [p,v] of Object.entries(props)){for(const prop of expands[p]||[p])if(!old.has(prop))old.set(prop,[n.style.getPropertyValue(prop),n.style.getPropertyPriority(prop)]);if(n.style.getPropertyValue(p)!==v||n.style.getPropertyPriority(p)!=='important')imp(n,p,v);}}
function restore(n){const old=changed.get(n);if(!old)return;for(const [p,[v,priority]] of old){if(v)n.style.setProperty(p,v,priority);else n.style.removeProperty(p);}changed.delete(n);}
function restoreAll(){for(const n of [...changed.keys()])restore(n);document.body.classList.remove('stsd-reading');}
function report(t){lastStatus=t;if(status)status.textContent=t;if(drawerStatus)drawerStatus.textContent=t;if(settingStatus)settingStatus.textContent=t;if(diagnostic&&!diagnostic.hidden)diagnostic.value=diag();}
function diag(){let c;try{c=context();}catch{}return [`Story Directory ${VERSION}`,`context=${!!c}; chat=${Array.isArray(c?.chat)?c.chat.length:'unavailable'}; indexed=${rows.length}`,`nativeChat=${!!$('#chat')}; nativeShell=${!!$('#sheld')}; rendered=${$$('#chat .mes[mesid]').length}`,`generationFlag=${document.body?.getAttribute('data-generating')??'absent'}; slashAPI=${typeof c?.executeSlashCommandsWithOptions}`,`reading=${reading}; busy=${busy}; active=${active}`,`viewport=${innerWidth}x${innerHeight}; navigationLayer=${layerMode}; dock=${dock?.getBoundingClientRect().width||0}x${dock?.getBoundingClientRect().height||0}`,`status=${lastStatus}`].join('\n');}
function fail(err){console.error('[Story Directory]',err);report('操作失败：'+(err?.message||String(err)));try{globalThis.toastr?.error?.(lastStatus,'Story Directory');}catch{}if(dock&&!dock.hidden)update();}
function generating(){return document.body?.getAttribute('data-generating')==='true';}
function load(){try{const d=JSON.parse(localStorage.getItem(NS+':'+key)||'{}');active=Number.isInteger(d.active)?d.active:-1;marks=new Set((Array.isArray(d.marks)?d.marks:[]).filter(Number.isInteger));}catch{active=-1;marks=new Set();}}
function save(){try{localStorage.setItem(NS+':'+key,JSON.stringify({active,marks:[...marks]}));}catch{}}
function sync(){const c=context();if(!Array.isArray(c?.chat))throw Error('尚未读取到聊天，请先打开角色聊天。');const k=chatKey(c);if(k!==key){key=k;cached=[];page=0;load();}const names=characterNames(c), nameSig=JSON.stringify([...names].sort()), nextCache=[];let number=0;rows=c.chat.map((m,i)=>{const sig=[m?.mes,m?.name,m?.is_user,m?.is_system,m?.gen_finished,m?.extra?.model,m?.extra?.type,nameSig];const old=cached[i];const row=old&&sig.every((v,j)=>v===old.sig[j])?old.row:parseMessage(m,i,names);row.chapter=row.isChar?++number:0;nextCache.push({sig,row});return row;});cached=nextCache;if(!rows[active])active=-1;marks=new Set([...marks].filter(i=>rows[i]));return c;}
function native(id){return $(`#chat .mes[mesid="${id}"]`);}
function chapters(){const a=rows.filter(r=>r.isChar);return a.length?a:rows;}
function update(){const r=rows[active];current.textContent=r?`${r.chapter?'第 '+r.chapter+' 章 · ':''}#${r.id} ${r.title}`:'请选择章节';floor.max=String(Math.max(0,rows.length-1));if(root.activeElement!==floor)floor.value=r?String(r.id):'';prev.disabled=busy||!chapters().some(x=>x.id<active);next.disabled=busy||!chapters().some(x=>x.id>active);mark.disabled=busy||!r;mark.textContent=marks.has(active)?'★':'☆';mark.title=marks.has(active)?'取消收藏':'收藏';}
function resultsForDrawer(){const q=search.value;return rows.filter(r=>matches(r,q,/^#\d+$/.test(q.trim())?'all':filter.value,marks));}
function render(){const results=resultsForDrawer();const max=Math.max(0,Math.ceil(results.length/pageSize)-1);page=Math.max(0,Math.min(page,max));list.replaceChildren();for(const r of results.slice(page*pageSize,(page+1)*pageSize)){const b=btn('',()=>jump(r.id),'item');b.disabled=busy;b.setAttribute('aria-current',String(r.id===active));b.append(e('span','meta',`${r.chapter?'第 '+r.chapter+' 章 · ':''}#${r.id}${r.theater?' · 小剧场':''}${marks.has(r.id)?' · ★':''}`),e('strong','',r.title));list.append(b);}if(!results.length)list.append(e('p','','没有匹配的楼层'));count.textContent=`${chapters().length} 章 / ${rows.length} 楼 · ${results.length} 条`;pager.textContent=`${page+1} / ${max+1}`;backPage.disabled=page===0;forwardPage.disabled=page===max;update();}
function openDrawer(){drawer.hidden=false;diagnostic.hidden=true;const idx=resultsForDrawer().findIndex(r=>r.id===active);if(idx>=0)page=Math.floor(idx/pageSize);render();list.scrollTop=0;}
function closeDrawer(){drawer.hidden=true;}
const actions='#chat .mes_buttons,#chat .mes_edit_buttons,#chat .mes_edit,#chat .swipe_left,#chat .swipe_right,#chat .swipeRightBlock,#chat .swipe_left_block,#form_sheld,#send_form';
function layout(){const sh=$('#sheld'),ch=$('#chat');if(!ch)throw Error('未找到酒馆原生 #chat 容器');document.body.classList.add('stsd-reading');ensureLayer();if(sh)override(sh,{position:'fixed',inset:'0',width:'100%','max-width':'none',height:'100dvh','max-height':'none',margin:'0',transform:'none',display:'flex','flex-direction':'column','z-index':'2147482000'});override(ch,{position:sh?'relative':'fixed',inset:sh?'auto':'0',flex:'1 1 auto','min-height':'0',height:sh?'auto':'100dvh','max-height':'none',width:'100%','max-width':'900px',margin:'0 auto',padding:`calc(${Math.max(122,Math.ceil(dock.getBoundingClientRect().height)+20)}px + env(safe-area-inset-top,0px)) 8px calc(16px + env(safe-area-inset-bottom,0px))`,'box-sizing':'border-box','overflow-y':'auto','overscroll-behavior':'contain','z-index':sh?'auto':'2147482000'});for(const n of $$('#top-bar,#form_sheld,#send_form,#extensionsMenu'))override(n,{display:'none'});for(const n of [$('#extensions_settings2'),$('#extensions_settings')]){const panel=n?.closest('.drawer-content');if(panel&&!panel.contains(ch))override(panel,{display:'none'});}}
function focusNative(id){const node=native(id);if(!node)throw Error(`原生楼层 #${id} 未加载`);layout();for(const n of $$('#chat .mes[mesid]')){if(n===node){restore(n);n.classList.add('stsd-selected');if(getComputedStyle(n).display==='none')override(n,{display:'flex'});}else{n.classList.remove('stsd-selected');override(n,{display:'none'});}}for(const n of $$(actions+',#chat #show_more_messages'))override(n,{display:'none'});if(!node.getClientRects().length)throw Error('目标楼层被主题隐藏，请尝试退出后重开或查看诊断');}
function exit(){session++;reading=false;busy=false;restoreAll();$$('#chat .stsd-selected').forEach(n=>n.classList.remove('stsd-selected'));closeDrawer();dock.hidden=true;launch.hidden=false;layerOff();const ch=$('#chat');if(ch)ch.scrollTop=previousScroll;report('已退出阅读模式');}
async function start(){if(reading){openDrawer();return;}if(busy){report('正在打开阅读器');return;}try{sync();if(!rows.length)throw Error('请先打开有消息的聊天');if(generating())throw Error('酒馆当前报告正在生成，请结束后重试');if(!$('#chat'))throw Error('未找到原生聊天容器');previousScroll=$('#chat').scrollTop;reading=true;session++;launch.hidden=true;dock.hidden=false;layerOn();report('正在准备阅读…');filter.value=rows.some(x=>x.isChar)?'chars':'all';search.value='';let target=rows[active]?.isChar?rows[active]:null;if(!target){const a=chapters();target=[...a].reverse().find(r=>native(r.id))||a[a.length-1];}layout();render();await jump(target.id);}catch(err){if(reading)exit();fail(err);}}
async function jump(id){
 if(!reading)return;if(busy){report('正在加载楼层，请稍候，或退出阅读。');return;}
 if(!Number.isInteger(id)||!rows[id]){report('楼层不存在（从 0 开始）');return;}
 if(generating()){exit();fail(Error('生成中，已退出阅读'));return;}
 const token=session,k=key,oldActive=active;const valid=()=>reading&&token===session&&chatKey(context())===k;
 busy=true;report(`正在加载 #${id}…`);update();for(const b of list.querySelectorAll('button'))b.disabled=true;
 try{let node=native(id);
   if(!node){const c=context();if(typeof c?.executeSlashCommandsWithOptions==='function'){
     try{await Promise.race([Promise.resolve(c.executeSlashCommandsWithOptions(`/chat-jump ${id}`)),delay(8000).then(()=>{throw Error('原生跳转超时');})]);}catch(err){console.warn('[Story Directory] native jump:',err);}
   }
   if(!valid())return;
   // Native rendering may complete asynchronously after the slash command returns.
   for(let j=0;j<15&&!native(id)&&valid();j++)await delay(100);
   node=native(id);
   // Fallback: reveal the native load-more control and use its original listener.
   const deadline=Date.now()+25000;
   for(let i=0;i<80&&!node&&valid()&&Date.now()<deadline;i++){
     const more=$('#chat #show_more_messages')||$('#show_more_messages');if(!more)break;
     restore(more);const first=()=>$('#chat .mes[mesid]')?.getAttribute('mesid');const before=first();more.click();
     for(let j=0;j<25&&valid();j++){await delay(100);if(native(id)||first()!==before)break;}
     node=native(id);if(!node&&first()===before)break;
     if(i%4===0)report(`正在加载 #${id}… 已加载至 #${first()??'?'}`);
   }}
   if(!valid())return;if(!node)throw Error(`无法加载 #${id}，请尝试在普通聊天中加载更多楼层。`);
   if(generating()){exit();return;}
   focusNative(id);active=id;save();$('#chat').scrollTop=0;closeDrawer();
   report(`${rows[id].chapter?'第 '+rows[id].chapter+' / '+chapters().length+' 章 · ':''}#${id} · 原生渲染`);
 }catch(err){if(valid()){if(native(oldActive)){try{focusNative(oldActive);}catch{}}openDrawer();fail(err);}}
 finally{if(token===session){busy=false;render();}}
}
function step(dir){const a=chapters();const r=dir<0?[...a].reverse().find(x=>x.id<active):a.find(x=>x.id>active);if(r)return jump(r.id);}
function buildUI(){root=shadowHost('stsd-root',document.body,true);launch=btn('📖 小说阅读',start,'surface launch');dock=e('section','surface dock');dock.hidden=true;current=e('span','current','请选择章节');status=e('div','status',lastStatus);status.setAttribute('aria-live','polite');const top=e('div','row');top.append(current,btn('退出阅读',exit));const nav=e('div','nav');prev=btn('← 上一章',()=>step(-1));next=btn('下一章 →',()=>step(1));nav.append(prev,btn('目录',openDrawer),next);const sub=e('div','jumpbar');floor=e('input','floor');floor.type='number';floor.min='0';floor.inputMode='numeric';floor.setAttribute('aria-label','楼层');floor.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();jump(Number(floor.value));}});mark=btn('☆',()=>{if(active>=0){marks.has(active)?marks.delete(active):marks.add(active);save();update();}});sub.append(floor,btn('跳转',()=>jump(Number(floor.value))),mark,btn('诊断',()=>{openDrawer();diagnostic.hidden=false;diagnostic.value=diag();}));dock.append(top,nav,status);drawer=e('section','surface drawer');drawer.hidden=true;const head=e('div','head');head.append(e('strong','','章节目录'),btn('关闭',closeDrawer),btn('退出',exit));const filters=e('div','filters');search=e('input','grow');search.type='search';search.placeholder='标题 / 正文 / #楼层';filter=e('select');for(const [value,text] of [['chars','角色章节'],['all','全部楼层'],['theater','小剧场'],['marks','收藏']]){const o=e('option','',text);o.value=value;filter.append(o);}search.addEventListener('input',()=>{page=0;render();list.scrollTop=0;});filter.addEventListener('change',()=>{page=0;render();list.scrollTop=0;});filters.append(search,filter);count=e('div','meta count');drawerStatus=e('div','drawerstatus');drawerStatus.setAttribute('aria-live','polite');list=e('div','list');pager=e('span','meta');const footer=e('div','row space footer');backPage=btn('上一页',()=>{page--;render();list.scrollTop=0;});forwardPage=btn('下一页',()=>{page++;render();list.scrollTop=0;});footer.append(backPage,pager,forwardPage);diagnostic=e('textarea','diagnostic');diagnostic.readOnly=true;diagnostic.hidden=true;drawer.append(head,filters,sub,count,drawerStatus,diagnostic,list,footer);root.append(launch,dock,drawer);}
function entrances(){const settings=$('#extensions_settings2')||$('#extensions_settings');if(settings&&!$('#stsd-settings-host')){settingsRoot=shadowHost('stsd-settings-host',settings);const box=e('div','settings');settingStatus=e('span','status',lastStatus);const area=e('textarea','diagnostic');area.readOnly=true;area.hidden=true;box.append(e('strong','',`剧情阅读器 · Story Directory v${VERSION}`),btn('📖 进入小说阅读模式',start),settingStatus,btn('查看诊断信息',()=>{area.hidden=!area.hidden;area.value=diag();}),area);settingsRoot.append(box);}const menu=$('#extensionsMenu');if(menu&&!$('#stsd-menu-host')){menuRoot=shadowHost('stsd-menu-host',menu);const m=e('div','menu');m.append(btn('📖 小说阅读 / Story Directory',start));menuRoot.append(m);}}
function bind(){const c=context();if(!c?.eventSource?.on||bound===c.eventSource)return;bound=c.eventSource;const events=c.eventTypes||c.event_types||{};for(const n of ['CHAT_CHANGED','MESSAGE_DELETED','MESSAGE_EDITED','MESSAGE_SWIPED','MESSAGE_RECEIVED','MESSAGE_SENT','MORE_MESSAGES_LOADED'])if(events[n])bound.on(events[n],()=>{if(n==='CHAT_CHANGED'||n==='MESSAGE_DELETED'){if(reading)exit();cached=[];key='';if(n==='MESSAGE_DELETED'){marks.clear();active=-1;}}else if(reading&&!busy){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>{try{sync();if(native(active)){focusNative(active);render();}}catch(err){exit();fail(err);}},100);}});}
function observe(){const ch=$('#chat');if(ch!==observedChat){chatObserver?.disconnect();observedChat=ch;if(ch){chatObserver=new MutationObserver(()=>{if(reading&&!busy){if(native(active)){try{focusNative(active);}catch(err){exit();fail(err);}}else{exit();report('聊天界面已变化，请重新进入阅读');}}});chatObserver.observe(ch,{childList:true});}}}
function boot(){try{if(!document.body)return;if(!root)buildUI();entrances();bind();observe();if(reading)ensureLayer();if(reading&&generating()){exit();report('检测到酒馆生成，已退出阅读');}}catch(err){fail(err);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
setInterval(boot,1000);
document.addEventListener('keydown',ev=>{if(reading&&ev.key==='Escape'){ev.preventDefault();if(!drawer.hidden)closeDrawer();else exit();}},true);
document.addEventListener('click',ev=>{if(reading&&ev.target instanceof Element&&ev.target.closest(actions)){ev.preventDefault();ev.stopImmediatePropagation();}},true);
})();
