/*
 * RedDrop
 * GitHub: https://github.com/ChinshanKeh
 *
 * 槿山客
 */
function link(text) {
  const m=String(text||'').match(/https?:\/\/(?:(?:[\w-]+\.)*(?:xiaohongshu\.com|rednote\.com|xhslink\.com))\/[A-Za-z0-9_~.%+&=?/#@:-]+/i)
  return m ? m[0].replace(/^http:/i,'https:').replace(/[.]+$/,'') : ''
}
function idOf(url){
  const m=url.split(/[?#]/)[0].match(/\/(?:explore|discovery\/item|note|search_result)\/([a-f\d]{24})(?=[/?#]|$)/i)
  return m && m[1].toLowerCase()
}
function cdn(url){
  return /^https:\/\/(?:[a-z0-9-]+\.)+(?:xhscdn\.com|xiaohongshu\.com|rednote\.com|rednotecdn\.com)\/[^\s\\]+$/i.test(url)
}
function extractInPage(id,window,location){
  const state=window.__INITIAL_STATE__||{}, seen=new Set(), exact=[],unknown=[],albums=[]
  function collect(note,hint){
    if(!note||!(note.video||note.imageList||note.image_list))return
    const key=[note.noteId,note.note_id,note.id,hint].find(x=>/^[a-f0-9]{24}$/i.test(String(x)))
    if(key&&id&&String(key).toLowerCase()!==id.toLowerCase())return
    if(key&&id&&note.type!=='video'&&(note.type==='normal'||(!note.video?.consumer&&!note.video?.media&&!note.video?.mediaV2&&!note.video?.media_v2&&!note.video?.stream))){
      if(note.imageList||note.image_list)albums.push(note)
    }
    if(!note.video)return
    const target=key&&id?exact:unknown
    if(!target.includes(note.video))target.push(note.video)
  }
  const map=state.note?.noteDetailMap||{}
  for(const [k,item] of Object.entries(map))collect(item?.note||item,k)
  const data=state.noteData?.data
  for(const item of Array.isArray(data)?data:[data])collect(item?.note||item?.noteData||item)
  let count=0
  function walk(x,d,hint){
    if(!x||typeof x!=='object'||d>8||seen.has(x)||count++>6000)return
    seen.add(x)
    const next=x.noteId||x.note_id||x.id||hint
    if(x.video||x.imageList||x.image_list)collect(x,next)
    for(const k of Object.keys(x))if(!['video','imageList','image_list','comments','commentList','comment','replies','recommend','recommendList'].includes(k))walk(x[k],d+1,/^[a-f0-9]{24}$/i.test(k)?k:next)
  }
  if(!exact.length&&!albums.length)walk(state,0,'')
  const hits=id?exact:[]
  if(albums.length&&(!hits.length||albums.some(n=>n.type==="normal"))){
    const n=albums.sort((a,b)=>(b.imageList||b.image_list).length-(a.imageList||a.image_list).length)[0]
    const still=x=>{
      if(!x||typeof x!=='object')return x
      const {comments,replies,commentList,...image}=x
      return image
    }
    const list=n.imageList||n.image_list
    if(Array.isArray(list))return JSON.stringify({album:{imageList:list.map(still),cover:still(n.cover||n.coverInfo||n.cover_info),desc:n.desc,description:n.description,content:n.content}})
  }
  return JSON.stringify({videos:hits})
}
// Extract a balanced object as data. Never execute scripts from HTML in Scriptable.
function initial(html){
  const m=/window\.__INITIAL_STATE__\s*=\s*\{/.exec(html)
  if(!m)return null
  let start=m.index+m[0].length-1,depth=0,quote=false
  for(let i=start;i<html.length;i++){
    const c=html[i]
    if(quote){if(c==='\\')i++;else if(c==='"')quote=false;continue}
    if(c==='"'){quote=true;continue}
    if(c==='{')depth++
    if(c==='}'&&--depth===0){
      try{return JSON.parse(html.slice(start,i+1).replace(/"(?:[^"\\]|\\.)*"|\bundefined\b/g,x=>x==='undefined'?'null':x))}
      catch{return null}
    }
  }
  return null
}
function pageURL(u){
  return /^https:\/\/(?:[\w-]+\.)*(?:xiaohongshu\.com|rednote\.com|xhslink\.com)\/[^\s\\]+$/i.test(u)
}
const safari='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const pause=ms=>new Promise(done=>Timer.schedule(ms,false,done))
const usable=r=>cdn(r.url)&&!/[.]m3u8(?:[?#]|$)/i.test(r.url)
const original=a=>a.some(r=>!r.type&&usable(r))
async function resolve(value,manual=false){
  const u=link(value)
  const picker=false
  if(!u||!pageURL(u)){
    if(manual)throw Error('剪贴板没有小红书链接，请复制小红书笔记后重试。')
    return {mode:'菜单'}
  }
  let id=idOf(u),target=u,rows=[]
  const req=new Request(u)
  req.timeoutInterval=8
  req.onRedirect=q=>pageURL(q.url)?q:null
  req.headers={'User-Agent':safari}
  let html=''
  try{html=await req.loadString()}catch{}
  const final=req.response?.url
  if(final&&pageURL(final)&&idOf(final)){
    if(id&&id!==idOf(final))throw Error('跳转到不同笔记，已停止。')
    id=idOf(final);target=final
  }
  if(id&&html&&(!final||pageURL(final))){
    const state=initial(html)
    if(state){
      const found=JSON.parse(extractInPage(id,{__INITIAL_STATE__:state},{pathname:target}))
      if(found.album){
        const post=gallery(found.album,picker)
        if(post)return post
      }else rows=found.videos.flatMap(x=>tracks(x))
    }
  }
  const deadline=Date.now()+9000
  for(let round=0;round<1&&!rows.length&&Date.now()<deadline;round++){
    try{
      const w=new WebView()
      w.shouldAllowRequest=q=>/^https?:\/\//.test(q.url)
      await w.loadURL(target)
      for(let i=0;i<6&&Date.now()<deadline;i++){
        const page=await w.evaluateJavaScript('location.href')
        const here=idOf(page)
        if(pageURL(page)&&here&&(!id||here===id)){
          id=here
          const raw=await w.evaluateJavaScript('('+extractInPage.toString()+')('+JSON.stringify(id)+',window,location)')
          const list=JSON.parse(raw)
          if(list.album){
            const post=gallery(list.album,picker)
            if(post)return post
            await pause(700)
            continue
          }
          for(const r of list.videos.flatMap(x=>tracks(x)))if(!rows.some(x=>x.url===r.url&&x.type===r.type))rows.push(r)
          if(rows.length)break
        }
        await pause(700)
      }
    }catch{}
  }
  const allowed=rows.filter(usable)
  if(!allowed.length)throw Error('未读取到图片或视频，请确认笔记公开可访问后重新分享。')
  return {mode:'视频',rows:rank([...new Map(rank(allowed).reverse().map(x=>[x.url,x])).values()])}
}
