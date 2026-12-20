/*
 * RedDrop
 * GitHub: https://github.com/ChinshanKeh
 *
 * 槿山客
 */
// Keep the source index even when previous images are unavailable.
function gallery(note,picker=false){
  const list=note.imageList||note.image_list
  if(!Array.isArray(list)||!list.length)return null
  const clean=u=>{
    if(typeof u!=='string')return ''
    u=u.trim().replace(/^http:/i,'https:').replace(/^\/\//,'https://')
    return cdn(u)?u:''
  }
  function asset(x){
    if(typeof x==='string')x={url:x}
    x=x||{}
    const info=x.infoList||x.info_list||[]
    const urls=[]
    function add(u,tier,w=0,h=0){
      u=clean(u)
      if(u)urls.push({u,tier,pixels:Number(w||0)*Number(h||0)})
    }
    add(x.urlOriginal||x.url_original||x.originalUrl||x.originUrl,6)
    add(x.urlDefault||x.url_default,3,x.width,x.height)
    add(x.url,3,x.width,x.height)
    add(x.urlPre||x.url_pre,1)
    for(const v of Array.isArray(info)?info:[]){
      const scene=String(v?.imageScene||v?.image_scene||'')
      add(v?.url,/ORIGIN|RAW/i.test(scene)?6:/PRE|PRV|THUMB|SMALL/i.test(scene)?1:/HD|LARGE/i.test(scene)?4:3,v?.width,v?.height)
    }
    let key=String(x.fileId||x.file_id||'').replace(/^\/+/, '')
    if(!/^[\w.-]+(?:\/[\w.-]+)*$/.test(key)||key.split('/').includes('..'))key=''
    const path=u=>u.split(/[?!#]/)[0].split('/').slice(3).join('/')
    if(!key)for(const {u} of urls){
      const m=path(u).match(/^(?:\d{8,}\/[^/]+\/)?((?:notes_pre_post|spectrum|notes|[a-z0-9]+g\w*)[\w./-]*)$/i)
      if(m&&!m[1].includes('..')){key=m[1];break}
    }
    if(key){
      add('https://sns-img-bd.xhscdn.com/'+key,5)
      add('https://sns-img-qc.xhscdn.com/'+key,5)
    }
    urls.sort((a,b)=>b.tier-a.tier||b.pixels-a.pixels)
    const small=new Set(urls.filter(v=>v.tier===1).map(v=>v.u))
    const links=[...new Set(urls.map(v=>v.u).filter(u=>!small.has(u)&&!/(?:thumbnail|thumb[!./_?]|!.*(?:prv|pre|small)|imageView2[^?#]*\/w\/(?:[1-9]\d?|[1-5]\d\d)(?:\/|$))/i.test(u)))]
    const thumb=urls.find(v=>v.tier===1)?.u
    const previews=[thumb,key?'https://ci.xiaohongshu.com/'+key+'?imageView2/2/w/256/format/jpg':''].filter(Boolean)
    return {key,links,previews,paths:urls.filter(v=>v.tier>1).map(v=>path(v.u)).filter(Boolean)}
  }
  const images=[],seen=new Map()
  const live=[],taken=new Set()
  let unresolved=false
  for(const [pos,raw] of list.entries()){
    const a=asset(raw)
    a.source=pos+1
    const marker=raw?.livePhoto??raw?.live_photo??raw?.isLivePhoto??raw?.is_live_photo
    const motion=tracks(raw,true)
    if(marker&&marker!=='false'&&marker!=='0'&&!motion.length)unresolved=true
    if(!a.links.length)unresolved=true
    // A flag alone is not a video. Some posts omit it but expose a stream.
    if(motion.length&&!motion.some(r=>taken.has(r.url))){
      live.push({source:pos+1,marked:!!marker,motion})
      for(const r of motion)taken.add(r.url)
    }
    const keys=[a.key,...a.paths].filter(Boolean)
    const old=keys.map(k=>seen.get(k)).find(Boolean)
    if(old){
      for(const k of keys)seen.set(k,old)
      old.links=[...new Set([...old.links,...a.links])]
      continue
    }
    a.index=images.length+1
    images.push(a)
    for(const k of keys)seen.set(k,a)
  }
  const cover=asset(note.cover||note.coverInfo||note.cover_info)
  const match=[cover.key,...cover.paths].map(k=>seen.get(k)).find(Boolean)
  const dedicated=!match&&cover.links.length?{...cover,index:0,source:0}:null
  const body=[note.desc,note.description,note.content].find(s=>typeof s==='string'&&s.trim())||''
  const count=images.length,m=live.length
  const indexes=images.map(a=>a.index).join('\n')
  const movies=live.map(a=>'M'+a.source).join('\n')
  const options={}
  options['静态图片（'+count+'张）']=indexes
  if(m){
    options['实况素材（'+m+'段视频）']=movies
    options['静态图片＋实况素材（'+count+'张图片、'+m+'段视频）']=indexes+'\n'+movies
  }
  return {mode:'图片',unresolved,session:Date.now().toString(36)+Math.random().toString(36).slice(2),images,count,live,body,indexes,
    options,labels:Object.keys(options).join('\n'),cover:dedicated?0:match?.index||1,dedicated,
    action:m?'实况':'纯图片'}
}
