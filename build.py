# RedDrop
# GitHub: https://github.com/ChinshanKeh
#
# 槿山客
from pathlib import Path
import plistlib,uuid
root=Path(__file__).resolve().parent
actions=[]
def uid(key):return str(uuid.uuid5(uuid.NAMESPACE_URL,'RedDrop/'+str(len(actions))+key)).upper()
def var(**v):return dict(WFSerializationType='WFTextTokenAttachment',Value=v)
def token(*parts):
    s='';ranges={}
    for part in parts:
        if isinstance(part,str):s+=part
        else:
            ranges['{%d, 1}'%(len(s.encode('utf-16-le'))//2)]=part['Value']
            s+='￼'
    return dict(WFSerializationType='WFTextTokenString',Value=dict(string=s,attachmentsByRange=ranges))
def add(action,name='Result',**p):
    i=uid(action)
    actions.append(dict(WFWorkflowActionIdentifier=('' if action.startswith('dk.') else 'is.workflow.actions.')+action,WFWorkflowActionParameters=dict(UUID=i,**p)))
    return var(Type='ActionOutput',OutputUUID=i,OutputName=name)
def flow(kind,g,mode,**p):return add(kind,'Menu Result' if kind=='choosefrommenu' else 'If Result',GroupingIdentifier=g,WFControlFlowMode=mode,**p)
def test(v,s=None):
    g=uid('if')
    flow('conditional',g,0,WFInput=dict(Type='Variable',Variable=v),**(dict(WFCondition=100) if s is None else dict(WFCondition=4,WFConditionalActionString=s)))
    return g
def otherwise(g):flow('conditional',g,1)
def end(g):return flow('conditional',g,2)
def menu(items,title):
    g=uid('menu')
    flow('choosefrommenu',g,0,WFMenuItems=items,WFMenuPrompt=title)
    for item in items:
        flow('choosefrommenu',g,1,WFMenuItemTitle=item)
        yield item
    flow('choosefrommenu',g,2)
def js(code,v=None,stage='运行脚本'):
    # A thrown error inside Scriptable surfaces in Shortcuts only as an
    # unknown error, so scripts must never throw: every failure returns
    # {ok:'否',stage,message} and the shortcut shows the concrete reason.
    app='dk.simonbs.Scriptable'
    intent='UnifiedRunScriptIntent'
    d=dict(TeamIdentifier='8NQFWJHC63',BundleIdentifier=app,AppIntentIdentifier=intent,Name='Scriptable')
    head="(async()=>{try{\n"
    tail=("\n}catch(e){Script.setShortcutOutput(JSON.stringify({ok:'否',stage:'"+stage
          +"',message:String(e&&e.message||e)}));Script.complete()}})()")
    if v:
        encoded=add('base64encode','Base64 Encoded',WFInput=v,WFEncodeMode='Encode',WFBase64LineBreakMode='None')
        left,right=(root/'src/input.js').read_text().split('__INPUT__')
        code=token(head+left,encoded,right,code,tail)
    else:
        code=head+code+tail
    return add(app+'.'+intent,source='javaScript',javaScript=code,inputType='none',AppIntentDescriptor=d,ShowWhenRun=False,OpenWhenRun=False)
def get(v,k):return add('getvalueforkey','Dictionary Value',WFInput=v,WFDictionaryKey=k)
def notify(s):add('notification',WFNotificationActionTitle='RedDrop',WFNotificationActionBody=s,WFNotificationActionSound=False)
def txt(*v):return add('gettext','Text',WFTextActionText=token(*v))
def bind(name,value):
    add('setvariable',WFVariableName=name,WFInput=value)
    return var(Type='Variable',VariableName=name)
def alert(message):
    add('alert',WFAlertActionTitle='RedDrop',WFAlertActionMessage=message,WFAlertActionCancelButtonShown=False)
def check(data):
    # Stop with the concrete stage and reason when a script reports failure.
    good=test(txt(get(data,'ok')),'是')
    otherwise(good)
    alert(token(get(data,'stage'),'失败：',get(data,'message')))
    add('exit')
    end(good)
def lines(v):
    return add('text.split','Split Text',text=v,WFTextSeparator='New Lines')
def download(url,name):
    # Native download and save, the chain verified on device in 1.0.1.
    address=add('url','URL',WFURLActionURL=txt(url))
    headers=dict(WFSerializationType='WFDictionaryFieldValue',Value=dict(WFDictionaryFieldValueItems=[dict(WFItemType=0,WFKey=token('Referer'),WFValue=token('https://www.xiaohongshu.com/'))]))
    media=add('downloadurl','Contents of URL',WFURL=token(address),WFHTTPMethod='GET',WFHTTPHeaders=headers,ShowHeaders=True)
    file=add('setitemname','Renamed Item',WFInput=media,WFName=token(name),WFDontIncludeFileExtension=False)
    return add('savetocameraroll','Saved Photo Media',WFInput=file)
resolver=(root/'src/resolver.js').read_text()+'\n'+(root/'src/images.js').read_text()+'\n'+(root/'src/media.js').read_text()
def resolve(v,manual='false'):
    return js(resolver+"\nconst post=await resolve(input,"+manual+")\nScript.setShortcutOutput(JSON.stringify({ok:'是',...post}))\nScript.complete()",txt(' ',v),'读取笔记')
intro=('RedDrop\n\n小红书高清媒体下载工具\n\n'
       '支持高清视频、高清图片及实况动态素材提取，自动识别，一键保存。\n\n'
       '把复杂留给开发者，把简单留给每个人。\n\n'
       '永久免费，始终开源，绝无广告。\n\n'
       '槿山客 · @ChinshanKeh\nhttps://github.com/ChinshanKeh')
add('comment',WFCommentActionText=intro)
share=var(Type='ExtensionInput')
g=test(share)
source=bind('输入内容',txt(share))
otherwise(g)
bind('输入内容',add('getclipboard','Clipboard'))
end(g)
first=resolve(source)
check(first)
h=test(txt(get(first,'mode')),'菜单')
for item in menu(['粘贴并保存','关于 RedDrop'],'RedDrop\n请分享小红书笔记，或复制链接后粘贴'):
    if '粘贴' in item:
        pasted=resolve(add('getclipboard','Clipboard'),'true')
        check(pasted)
        bind('解析结果',txt(pasted))
    else:
        alert(intro)
        add('exit')
otherwise(h)
bind('解析结果',txt(first))
end(h)
result=var(Type='Variable',VariableName='解析结果')
images=test(txt(get(result,'mode')),'图片')
choices=lines(get(result,'labels'))
choice=add('choosefromlist','Selected Item',WFInput=choices,WFChooseFromListActionPrompt='请选择保存内容',WFChooseFromListActionSelectMultiple=False)
selected=js((root/'src/select.js').read_text()+"\nScript.setShortcutOutput(JSON.stringify(select(input)))\nScript.complete()",txt(choice,'\n',result),'选择保存内容')
check(selected)
log=bind('保存记录',txt('记录'))
group=uid('each')
add('repeat.each',GroupingIdentifier=group,WFControlFlowMode=0,WFInput=lines(get(selected,'jobs')))
item=var(Type='Variable',VariableName='Repeat Item')
pickcode=(resolver[resolver.index('function cdn'):resolver.index('function extractInPage')]
          +(root/'src/pick.js').read_text()
          +"\nScript.setShortcutOutput(JSON.stringify(await pick(input)))\nScript.complete()")
picked=js(pickcode,txt(item,'\n',result),'准备下载链接')
good=test(txt(get(picked,'ok')),'是')
download(get(picked,'url'),get(picked,'name'))
bind('保存记录',txt(log,'S'))
otherwise(good)
bind('保存记录',txt(log,'F'))
notify(token(get(picked,'stage'),'失败：',get(picked,'message')))
end(good)
add('repeat.each','Repeat Results',GroupingIdentifier=group,WFControlFlowMode=2)
report=js((root/'src/summary.js').read_text(),log,'汇总结果')
notify(token(report))
add('exit')
end(images)
videocode=(resolver[resolver.index('function cdn'):resolver.index('function extractInPage')]
           +(root/'src/video.js').read_text()
           +"\nScript.setShortcutOutput(JSON.stringify(video(input)))\nScript.complete()")
chosen=js(videocode,result,'准备视频链接')
check(chosen)
saved=download(get(chosen,'url'),get(chosen,'name'))
g=test(saved)
notify('已保存到「照片」')
end(g)
workflow=dict(
    WFWorkflowName='RedDrop',
    WFWorkflowActions=actions,
    WFWorkflowTypes=['ActionExtension'],
    WFWorkflowInputContentItemClasses=['WFStringContentItem','WFURLContentItem'],
    WFWorkflowIcon=dict(WFWorkflowIconStartColor=4282601983,WFWorkflowIconGlyphNumber=59511),
    WFWorkflowMinimumClientVersion=900,
    WFWorkflowMinimumClientVersionString='900',
    WFWorkflowImportQuestions=[dict(
        ActionIndex=0,
        Category='Parameter',
        ParameterKey='WFCommentActionText',
        DefaultValue=intro,
        Text=intro,
    )],
)
(root/'dist').mkdir(exist_ok=True)
(root/'dist/RedDrop-1.2.plist').write_bytes(plistlib.dumps(workflow))
print(len(actions),'actions')
