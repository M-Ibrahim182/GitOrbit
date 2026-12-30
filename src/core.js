export function parseRepo(input) {
  const match = input.trim().match(/^(?:https?:\/\/github\.com\/)?([a-z\d-]{1,39})\/([\w.-]{1,100})\/?$/i)
  if (!match) throw Error('Enter owner/repo or a public github.com repository URL.')
  const repo = match[2].replace(/\.git$/i, '')
  if (!repo || /^\.+$/.test(repo)) throw Error('Invalid repository name.')
  return match[1]+'/'+repo
}

export function indexFiles(files) {
  const nodes = new Map()
  function add(path, dir, size=0) {
    const node = {path, name:path.split('/').pop(), dir, size, count:dir?0:1, children:[]}
    nodes.set(path,node)
    return node
  }
  const root=add('',true)
  for(const [path,bytes] of files){
    const size=Number.isFinite(bytes)?bytes:0
    let parent=root, prefix=''
    const parts=path.split('/')
    for(let i=0;i<parts.length;i++){
      prefix+=(i?'/':'')+parts[i]
      parent.size+=size
      parent.count++
      let child=nodes.get(prefix)
      if(!child){
        child=add(prefix,i<parts.length-1,size)
        if(child.dir)child.size=0
        parent.children.push(child)
      }
      parent=child
    }
  }
  return nodes
}

export function imports(text, path, nodes) {
  const found=new Set(), result=[]
  const pattern=/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)['"]([^'"\r\n]+)['"]/g
  for(const [,name] of text.matchAll(pattern)){
    if(found.has(name))continue
    found.add(name)
    let target
    if(name.startsWith('./')||name.startsWith('../')){
      const parts=path.split('/').slice(0,-1)
      let valid=true
      for(const piece of name.split('/')){
        if(piece==='..'){if(!parts.length)valid=false;parts.pop()}
        else if(piece!=='.'&&piece)parts.push(piece)
      }
      const key=parts.join('/')
      if(valid) for(const base of [key,key+'/index']){
        for(const ext of ['','.js','.jsx','.ts','.tsx','.mjs','.cjs','.json']){
          const item=nodes.get(base+ext)
          if(item&&!item.dir){target=item;break}
        }
        if(target)break
      }
    }
    result.push({name,target})
  }
  return result
}

export function format(bytes){
  if(bytes<1024)return bytes+' B'
  const power=Math.min(4,Math.floor(Math.log2(bytes)/10))
  return Number((bytes/1024**power).toFixed(1))+' '+['B','KiB','MiB','GiB','TiB'][power]
}
export const encodePath=path=>path.split('/').map(encodeURIComponent).join('/')
export const bySize=(a,b)=>b.size-a.size||a.name.localeCompare(b.name)

export function matcher(query){
  const filters=[],words=[]
  for(const token of query.toLowerCase().trim().split(/\s+/)){
    if(token.startsWith('ext:')&&token.length>4)filters.push('.'+token.slice(4).replace(/^\./,''))
    else words.push(token)
  }
  const needle=words.join(' ')
  return (path,dir)=>{
    const name=path.toLowerCase()
    return name.includes(needle)&&(!filters.length||(!dir&&filters.some(x=>name.endsWith(x))))
  }
}
