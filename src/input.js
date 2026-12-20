/*
 * RedDrop
 * GitHub: https://github.com/ChinshanKeh
 *
 * 槿山客
 */
const encoded=`__INPUT__`.replace(/\s/g,'')
if(!encoded||encoded.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))
  throw Error('RedDrop：输入编码异常，请重新分享。')
const input=Data.fromBase64String(encoded)?.toRawString()
if(typeof input!=='string')throw Error('RedDrop：无法读取输入文字。')
