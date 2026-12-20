/*
 * RedDrop
 * GitHub: https://github.com/ChinshanKeh
 *
 * 槿山客
 */
// Returns candidates for one asset only. A still image URL is never a video.
function tracks(source,live=false){
  const rows=[],seen=new Set()
  function add(u,original,s={}){
    if(typeof u!=='string'||!u.trim())return
    u=u.trim().replace(/^http:/i,'https:').replace(/^\/\//,'https://')
    if(original&&!/^https?:/i.test(u)&&/^[\w./-]+$/.test(u))u='https://sns-video-bd.xhscdn.com/'+u.replace(/^\//,'')
    if(!cdn(u)||/\.(m3u8|jpg|jpeg|webp|png|avif)([?#]|$)/i.test(u))return
    const previous=rows.find(r=>r.url===u)
    if(previous){if(original)previous.type=0;return}
    const hdr=s.hdrType??s.hdr_type??s.isHdr??s.is_hdr??s.hdr??''
    rows.push({url:u,type:original?0:1,w:+(s.width||s.video_width||s.videoWidth)||0,h:+(s.height||s.video_height||s.videoHeight)||0,
      b:+(s.avgBitrate||s.avg_bitrate||s.bitrate||s.bit_rate||s.bitRate)||0,f:+(s.fps||s.frameRate||s.frame_rate)||0,
      hdr:Number(!/^(|0|false|none|sdr|unknown)$/i.test(String(hdr)))})
  }
  function visit(x,d=0,stream=false){
    if(!x||d>10||seen.size>900)return
    if(typeof x==='string'){
      if(/^[\s]*[\[{]/.test(x)){try{visit(JSON.parse(x),d+1,stream)}catch{}}
      else if(stream)add(x,false)
      return
    }
    if(typeof x!=='object'||seen.has(x))return
    seen.add(x)
    if(Array.isArray(x)){for(const v of x)visit(v,d+1,stream);return}
    const c=x.consumer||{}
    for(const o of [c,x])for(const k of ['originVideoKey','origin_video_key','originVideoUrl','origin_video_url','originalVideoUrl','original_video_url'])add(o[k],true,o)
    if(!live||d>0){
      add(x.masterUrl||x.master_url||x.videoUrl||x.video_url||(stream?x.url:null),false,x)
      for(const key of ['backupUrls','backup_urls','backupUrl','backup_url']){
        const values=x[key]
        if(values)for(const v of [].concat(values))add(v?.url||v,false,x)
      }
    }
    for(const [k,v] of Object.entries(x)){
      if(/^(live_?photo|live_?photo_?video|live_?video|video|media|media_?v2|opaque1|video_?info|video_?data|data|play_?info)$/i.test(k))visit(v,d+1,/^(live_?photo|live_?video|video)$/i.test(k))
      else if(/^(streams?|h26[45]|hevc|av1|h_?26[45]|.*screencast_stream|video_?list)$/i.test(k)||stream&&typeof v==='object'&&!/backup|consumer|image|cover|audio/i.test(k))visit(v,d+1,true)
    }
  }
  visit(source)
  return rank(rows)
}
function rank(rows){
  return rows.sort((a,b)=>a.type-b.type||b.w*b.h-a.w*a.h||b.hdr-a.hdr||b.b-a.b||b.f-a.f)
}
