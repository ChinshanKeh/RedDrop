/*
 * RedDrop
 * GitHub: https://github.com/ChinshanKeh
 *
 * 槿山客
 */
function select(input){
  const cut=input.indexOf('\n')
  const choice=input.slice(0,cut).trim()
  const post=JSON.parse(input.slice(cut+1))
  const jobs=post&&post.options&&post.options[choice]
  if(typeof jobs!=='string'||!jobs)
    return {ok:'否',stage:'选择保存内容',message:'没有识别到所选内容，请重新分享笔记。'}
  return {ok:'是',jobs}
}
