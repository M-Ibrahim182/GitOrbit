import {matcher,parseRepo,indexFiles,format,encodePath,imports,bySize} from './core.js'
import sample from './sample.json'
import {createMap,palette} from './map.js'

const $=id=>document.getElementById(id)
function add(parent,tag,text,cls=''){
  const el=document.createElement(tag)
  el.textContent=text;el.className=cls;parent.append(el);return el
}
let messageTimer
function notify(text,persist=false){
  clearTimeout(messageTimer)
  $('status').textContent=text
  $('status').hidden=!text
  if(!persist)messageTimer=setTimeout(()=>$('status').hidden=true,5500)
}
let sampleMode, map, data, nodes, folder, file, limit, activeRequest, previewRequest, colors
const example=()=>show(sample,true)
const cache=new Map()
async function request(url,signal){
  const r=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if(r.status===403||r.status===429)throw Error('GitHub limited this request. Try the example or retry later.')
  if(r.status===404)throw Error('Not found. Check that the repository or file is public.')
  if(r.status===409)throw Error('This repository is empty.')
  if(!r.ok)throw Error('GitHub returned '+r.status+'. Please try again.')
  return r
}
async function load(input,path=''){
  let repo
  try{repo=parseRepo(input)}catch(err){notify(err.message);return}
  activeRequest?.abort()
  if(cache.has(repo)){show(cache.get(repo),false,path);return}
  const ctl=activeRequest=new AbortController()
  const timeout=setTimeout(()=>ctl.abort('timeout'),25000)
  notify('Reading '+repo+'…',true)
  try{
    const url='https://api.github.com/repos/'+repo
    const meta=await (await request(url+'/commits/HEAD',ctl.signal)).json()
    const tree=await (await request(url+'/git/trees/'+meta.sha+'?recursive=1',ctl.signal)).json()
    if(ctl.signal.aborted)return
    if(tree.truncated)throw Error('GitHub truncated this tree. Try a smaller repository for accurate totals.')
    const files=tree.tree.filter(e=>e.type==='blob').map(e=>[e.path,e.size])
    if(!files.length)throw Error('No regular files found.')
    const snapshot={repo,files,ref:meta.sha}
    if(cache.size>=3)cache.delete(cache.keys().next().value)
    cache.set(repo,snapshot);show(snapshot,false,path)
  }catch(error){
    if(ctl.signal.aborted){if(ctl.signal.reason==='timeout')notify('Request timed out. Try again.')}
    else notify(error instanceof TypeError?'Could not reach GitHub. Check your connection or try the example.':error.message)
  }finally{clearTimeout(timeout)}
}
function show(snapshot,isSample=false,path=''){
  sampleMode=isSample
  notify('');data=snapshot;nodes=indexFiles(data.files)
  $('tag').textContent=(sampleMode?'EXAMPLE':'PUBLIC')+' · '+data.ref.slice(0,7)
  const [user,repo]=data.repo.split('/')
  $('repo').replaceChildren()
  add($('repo'),'span',user+' / ');$('repo').append(repo)
  $('repo').href='https://github.com/'+data.repo
  $('url').value=sampleMode?'':data.repo
  const target=nodes.get(path)
  enter(target?.dir?target:nodes.get(path.split('/').slice(0,-1).join('/'))||nodes.get(''))
  if(target&&!target.dir)inspect(target)
  if(path&&!target)notify('The shared path is missing from this branch.')
}
function enter(node){
  closeDetail();folder=node;limit=80
  $('find').value=''
  const crumbs=$('crumbs');crumbs.replaceChildren()
  add(crumbs,'button','Root').onclick=()=>enter(nodes.get(''))
  let prefix=''
  for(const part of node.path.split('/').filter(Boolean)){
    prefix+=(prefix?'/':'')+part
    const dir=nodes.get(prefix)
    crumbs.append(' / ');add(crumbs,'button',part).onclick=()=>enter(dir)
  }
  $('up').hidden=!node.path
  $('up').textContent='↑  /'+node.path
  $('up').onclick=()=>enter(nodes.get(node.path.split('/').slice(0,-1).join('/')))
  crumbs.scrollLeft=crumbs.scrollWidth
  const ranked=node.children.slice().sort(bySize)
  const planets=ranked.slice(0,12)
  colors=new Map(planets.map((item,i)=>[item,palette[i]]))
  $('stats').textContent=node.count.toLocaleString()+' files  ·  '+format(node.size)+'  ·  '+node.children.filter(n=>n.dir).length+' folders'
  $('foot').textContent=map?'Showing '+planets.length+' of '+ranked.length+' entries in orbit. Larger planets represent more bytes.':'List mode · WebGL 2 is unavailable.'
  map?.set(planets)
  renderList()
}
function openItem(node){
  if(embedded){
    const url=new URL(location.pathname,location.origin)
    url.searchParams.set('path',node.path)
    window.open(url.href,'_blank','noopener')
    return
  }
  if(node.dir)enter(node)
  else inspect(node)
}
function renderList(keep=false){
  const query=$('find').value.trim().toLowerCase()
  const prefix=folder.path?folder.path+'/':''
  const matches=matcher(query)
  const items=query?[...nodes.values()].filter(n=>n.path!==folder.path&&n.path.startsWith(prefix)&&matches(n.path.slice(prefix.length),n.dir)):folder.children.slice()
  const sort=$('sort').value
  items.sort(sort==='size'?bySize:sort==='name'?(a,b)=>a.name.localeCompare(b.name):(a,b)=>b.count-a.count||bySize(a,b))
  $('count').textContent=items.length+' '+(query?'matches':'entries')
  const list=$('list'),old=list.scrollTop;list.replaceChildren()
  for(const n of items.slice(0,limit)){
    const btn=add(list,'button','','entry')
    btn.title=n.path;btn.onclick=()=>openItem(n)
    const color=colors.get(n)||'#8996af'
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg')
    icon.setAttribute('viewBox','0 0 20 20')
    icon.innerHTML=n.dir?'<path d="M1 4Q1 2 3 2H8L11 5H17Q19 5 19 7V16Q19 18 17 18H3Q1 18 1 16Z"/>':'<path d="M4 1H12L17 6V19H4Z M11 2V7H16 M7 11H14 M7 14H13" fill="none" stroke="currentColor" stroke-width="1.5"/>'
    icon.style.fill=icon.style.color=color;btn.append(icon)
    const label=add(btn,'div',n.name)
    if(query||n.dir)add(label,'small',query?n.path:n.count+' files')
    add(btn,'b',format(n.size))
    btn.onmouseenter=()=>map?.highlight(n)
    btn.onmouseleave=()=>map?.highlight(null)
  }
  if(!items.length)add(list,'p','No files match this search.')
  if(items.length>limit)add(list,'button','Show more','primary').onclick=()=>{limit+=80;renderList(true)}

  list.scrollTop=keep?old:0
}

function closeDetail(){
  previewRequest?.abort();file=null;$('detail').hidden=true;map?.highlight(null)
}
function inspect(n,previous=[]){
  closeDetail();file=n;map?.highlight(n)
  const detail=$('detail')
  detail.hidden=false;detail.replaceChildren();detail.scrollTop=0
  const back=add(detail,'button','← Back to files')
  if(previous.length)back.textContent='← '+previous.at(-1).name
  back.onclick=()=>previous.length?inspect(previous.at(-1),previous.slice(0,-1)):closeDetail();back.focus({preventScroll:true})
  if(innerWidth<=800)detail.scrollIntoView({block:'nearest'})
  add(detail,'h3',n.path)
  add(detail,'p',format(n.size)+' · '+(100*n.size/Math.max(1,folder.size)).toFixed(1)+'% of this folder')
  const link=add(detail,'a','Open on GitHub ↗','primary')
  link.href='https://github.com/'+data.repo+'/blob/'+data.ref+'/'+encodePath(n.path);link.target='_blank';link.rel='noopener'
  if(n.size>256*1024||/\.(png|jpe?g|gif|webp|pdf|zip|mp4|wasm|woff2?|ico)$/i.test(n.name)){
    add(detail,'p','Preview is available for text files up to 256 KiB.');return
  }
  const action=add(detail,'button',/\.[cm]?[jt]sx?$/i.test(n.name)?'Preview file and scan imports':'Preview file','dep')
  action.onclick=async()=>{
    const ctl=previewRequest=new AbortController()
    action.disabled=true;action.textContent='Loading…'
    try{
      const url='https://raw.githubusercontent.com/'+data.repo+'/'+data.ref+'/'+encodePath(n.path)
      const text=await (await request(url,ctl.signal)).text()
      if(ctl.signal.aborted)return
      action.remove()
      if(text.includes('\0')){add(detail,'p','Binary file.');return}
      if(/\.[cm]?[jt]sx?$/i.test(n.name)){
        const deps=imports(text,n.path,nodes)
        add(detail,'h3','Import hints · '+deps.length)
        add(detail,'p','Select a local path to follow it. Plain text marks external or unresolved imports.')
        for(const {name,target} of deps){
          if(target)add(detail,'button',target.path+' →','dep').onclick=()=>inspect(target,[...previous,n].slice(-40))
          else add(detail,'span',name,'dep')
        }
      }
      add(detail,'pre',text.slice(0,10000)+(text.length>10000?'\n… Preview limited to 10,000 characters.':''))
    }catch(e){if(!ctl.signal.aborted){action.disabled=false;action.textContent='Retry preview';notify(e.message)}}
  }
}
$('find').oninput=$('sort').onchange=()=>{limit=80;renderList()}
$('load').onsubmit=e=>{e.preventDefault();load($('url').value)}
$('sample').onclick=()=>{activeRequest?.abort();example()}
$('share').onclick=async()=>{
  const url=new URL(location.pathname,location.origin)
  if(!sampleMode)url.searchParams.set('repo',data.repo)
  const path=file?.path||folder.path
  if(path)url.searchParams.set('path',path)
  try{await navigator.clipboard.writeText(url.href);notify('Link copied')}
  catch{prompt('Copy this link',url.href)}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDetail()})
const params=new URLSearchParams(location.search)
const embedded=params.has('embed')&&window.self!==window.top
if(embedded){
  document.body.classList.add('embedded')
  $('help').textContent='Select a planet to explore ↗'
}
try{map=createMap(openItem)}catch(e){
  $('sky').replaceChildren();$('dock').hidden=true
  add($('space'),'p','3D needs WebGL 2. Explore all files in the list.','fallback')
}
show(sample,true,params.has('repo')?'':params.get('path')||'')
if(!embedded&&params.has('repo'))load(params.get('repo'),params.get('path')||'')
