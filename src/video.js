/*
 * RedDrop
 * GitHub: https://github.com/ChinshanKeh
 *
 * 槿山客
 */
// Rows arrive ranked best-first from the resolver (original first, then
// resolution, HDR, bitrate). Take the highest quality directly; never
// offer a lower-quality choice and never probe candidates one by one.
function video(input){
  const post=JSON.parse(input)
  const rows=(post&&post.rows||[]).filter(r=>r&&cdn(r.url))
  if(!rows.length)
    return {ok:'否',stage:'准备视频链接',message:'未读取到可下载的视频，请重新分享笔记。'}
  const url=rows[0].url
  const m=url.split(/[?#]/)[0].match(/\.(mp4|mov|m4v)$/i)
  return {ok:'是',url,name:'RedDrop.'+(m?m[1].toLowerCase():'mp4')}
}
