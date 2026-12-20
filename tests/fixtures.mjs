/*
 * RedDrop
 * GitHub: https://github.com/ChinshanKeh
 *
 * 槿山客
 */
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const scripts=JSON.parse(fs.readFileSync(0,'utf8'))
assert.equal(scripts.length,6)
const id='a'.repeat(24)
const url='https://www.xiaohongshu.com/explore/'+id
const host='https://sns-video-bd.xhscdn.com/'
const img='https://sns-img-bd.xhscdn.com/'
let output,body,status=200
const env={
  Data:{fromBase64String:s=>({toRawString:()=>Buffer.from(s,'base64').toString()})},
  Script:{complete(){},setShortcutOutput(v){output=v}},
  Request:class{
    async loadString(){this.response={url};return 'window.__INITIAL_STATE__='+JSON.stringify(body)}
    async load(){this.response={statusCode:status,mimeType:'image/jpeg'};return {}}
  },
  WebView:class{async loadURL(){}async evaluateJavaScript(){return url}},
  Timer:{schedule(ms,flag,fn){fn()}},
}
async function run(n,input){
  output=null
  const code=scripts[n].replace('￼',Buffer.from(input).toString('base64'))
  await vm.runInNewContext(code,env)
  return JSON.parse(output)
}
// Video note: original first, highest quality, no menu data.
body={note:{noteDetailMap:{[id]:{note:{type:'video',video:{
  consumer:{originVideoKey:'spectrum/origin'},
  media:{stream:{h264:[{masterUrl:host+'small.mp4',width:720,height:1280},
                       {masterUrl:host+'large.mp4',width:1080,height:1920}]}}}}}}}}
let post=await run(0,'分享 '+url)
assert.equal(post.ok,'是');assert.equal(post.mode,'视频')
assert.equal(post.rows[0].url,host+'spectrum/origin')
let chosen=await run(5,JSON.stringify(post))
assert.deepEqual(chosen,{ok:'是',url:host+'spectrum/origin',name:'RedDrop.mp4'})
// Pure image note: one menu item with dynamic count.
const still=n=>({fileId:'notes/'+n,urlPre:img+n+'!pre'})
body={noteData:{data:{noteId:id,type:'normal',imageList:[still(1),still(2),still(3)]}}}
post=await run(0,url)
assert.equal(post.mode,'图片');assert.equal(post.labels,'静态图片（3张）')
let selected=await run(2,'静态图片（3张）\n'+JSON.stringify(post))
assert.deepEqual(selected,{ok:'是',jobs:'1\n2\n3'})
let picked=await run(3,'2\n'+JSON.stringify(post))
assert.equal(picked.ok,'是');assert.equal(picked.name,'RD002.jpg')
assert.ok(picked.url.startsWith('https://sns-img-'))
// Live note: exact three menu items with dynamic counts.
const live=n=>({...still(n),livePhoto:true,
  stream:{h264:[{masterUrl:host+'live'+n+'.mp4',width:720,height:1280}]}})
body={noteData:{data:{noteId:id,type:'normal',
  imageList:[still(1),live(2),still(3),live(4),still(5)]}}}
post=await run(0,url)
assert.equal(post.labels,
  '静态图片（5张）\n实况素材（2段视频）\n静态图片＋实况素材（5张图片、2段视频）')
selected=await run(2,'静态图片＋实况素材（5张图片、2段视频）\n'+JSON.stringify(post))
assert.equal(selected.jobs,'1\n2\n3\n4\n5\nM2\nM4')
selected=await run(2,'实况素材（2段视频）\n'+JSON.stringify(post))
assert.equal(selected.jobs,'M2\nM4')
picked=await run(3,'M4\n'+JSON.stringify(post))
assert.deepEqual(picked,{ok:'是',url:host+'live4.mp4',name:'RD004.mp4'})
// HEAD rejected by CDN: fall back to first candidate for native download.
status=405
picked=await run(3,'M2\n'+JSON.stringify(post))
assert.equal(picked.ok,'是');assert.equal(picked.url,host+'live2.mp4')
status=200
// Failures return stage and reason instead of throwing.
let failed=await run(1,'没有链接')
assert.equal(failed.ok,'否');assert.equal(failed.stage,'读取笔记')
assert.match(failed.message,/剪贴板/)
failed=await run(2,'不存在的选项\n'+JSON.stringify(post))
assert.equal(failed.ok,'否');assert.equal(failed.stage,'选择保存内容')
failed=await run(5,JSON.stringify({rows:[]}))
assert.equal(failed.ok,'否');assert.equal(failed.stage,'准备视频链接')
console.log('脚本模拟通过：视频、纯图片菜单、实况菜单、链接选择、错误返回')
