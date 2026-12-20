/*
 * RedDrop
 * GitHub: https://github.com/ChinshanKeh
 *
 * 槿山客
 */
// Pick one working direct link. Only the link returns to Shortcuts;
// the file itself is downloaded by the native Get Contents of URL action.
function extOf(url,mime,motion){
  const m=String(url).split(/[?#]/)[0].match(/\.(jpe?g|png|gif|webp|heic|heif|avif|mp4|mov|m4v)$/i)
  if(m)return m[1].toLowerCase().replace('jpeg','jpg')
  const t=String(mime||'').toLowerCase()
  if(t.includes('png'))return 'png'
  if(t.includes('gif'))return 'gif'
  if(t.includes('webp'))return 'webp'
  if(t.includes('heic'))return 'heic'
  if(t.includes('avif'))return 'avif'
  if(t.includes('quicktime'))return 'mov'
  if(t.includes('mp4'))return 'mp4'
  return motion?'mp4':'jpg'
}
async function pick(input){
  const cut=input.indexOf('\n')
  const task=input.slice(0,cut).trim()
  const post=JSON.parse(input.slice(cut+1))
  const motion=/^M\d+$/.test(task)
  let source,candidates
  if(motion){
    source=Number(task.slice(1))
    const item=(post.live||[]).find(v=>v.source===source)
    candidates=item?item.motion.map(r=>r.url):[]
  }else{
    const index=Number(task)
    const item=(post.images||[])[index-1]
    if(!item||item.index!==index)
      return {ok:'否',stage:'准备图片链接',message:'图片序号无效，请重新分享笔记。'}
    source=item.source
    candidates=item.links||[]
  }
  candidates=[...new Set(candidates.filter(u=>typeof u==='string'&&cdn(u)))].slice(0,4)
  if(!candidates.length)
    return {ok:'否',stage:motion?'准备实况素材链接':'准备图片链接',
      message:'第 '+source+' 项没有可用的下载链接。'}
  const label='RD'+String(source).padStart(3,'0')
  for(const url of candidates){
    try{
      const r=new Request(url)
      r.method='HEAD'
      r.headers={Referer:'https://www.xiaohongshu.com/'}
      r.onRedirect=q=>cdn(q.url)?q:null
      r.timeoutInterval=5
      await r.load()
      const status=r.response?.statusCode
      if(status===200)
        return {ok:'是',url,name:label+'.'+extOf(url,r.response?.mimeType,motion)}
    }catch{}
  }
  // Some CDN nodes reject HEAD; let the native download make the final call.
  const url=candidates[0]
  return {ok:'是',url,name:label+'.'+extOf(url,'',motion)}
}
