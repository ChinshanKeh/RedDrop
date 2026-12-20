# RedDrop
# GitHub: https://github.com/ChinshanKeh
#
# 槿山客
from pathlib import Path
import plistlib,subprocess,json,re,sys
root=Path(__file__).resolve().parents[1]
workflow=plistlib.loads((root/'dist/RedDrop-1.2.plist').read_bytes())
a=workflow['WFWorkflowActions']
assert workflow['WFWorkflowName']=='RedDrop'
ids=set();stack=[];scripts=[]
for action in a:
    p=action['WFWorkflowActionParameters']
    assert all(x in ids for x in re.findall(r"'OutputUUID': '([^']+)'",str(p)))
    assert p['UUID'] not in ids
    ids.add(p['UUID'])
    if 'WFControlFlowMode' in p:
        g=p['GroupingIdentifier']
        if p['WFControlFlowMode']==0:stack.append(g)
        else:
            assert stack and stack[-1]==g
            if p['WFControlFlowMode']==2:stack.pop()
    if 'javaScript' in p:
        assert not p['OpenWhenRun'] and not p['ShowWhenRun']
        code=p['javaScript']
        if isinstance(code,dict):code=code['Value']['string']
        assert "stage:'" in code and "ok:'否'" in code
        scripts.append(code)
assert not stack and len(scripts)==6
names=[x['WFWorkflowActionIdentifier'].split('.')[-1] for x in a]
# Native download chains for images and video; no Base64 file return.
assert names.count('downloadurl')==2 and names.count('savetocameraroll')==2
assert not any(x['WFWorkflowActionParameters'].get('WFEncodeMode')=='Decode' for x in a)
assert names.count('choosefromlist')==1
p=[x['WFWorkflowActionParameters'] for x in a]
assert any(x.get('WFChooseFromListActionPrompt')=='请选择保存内容' for x in p)
assert all(x.get('WFTextSeparator')=='New Lines' for x in p if 'text' in x)
# Import introduction on the first action, shown in the setup page.
intro=workflow['WFWorkflowImportQuestions'][0]
assert intro['ActionIndex']==0 and intro['ParameterKey']=='WFCommentActionText'
for text in ['RedDrop','小红书高清媒体下载工具','把复杂留给开发者，把简单留给每个人。',
             '永久免费，始终开源，绝无广告。','槿山客 · @ChinshanKeh',
             'https://github.com/ChinshanKeh']:
    assert text in intro['Text'] and text in intro['DefaultValue']
assert names[0]=='comment' and p[0]['WFCommentActionText']==intro['Text']
assert 'ChinshenKeh' not in str(workflow)
assert not re.search('[\U0001f300-\U0001faff]',str(a))
print(len(a),'actions OK',flush=True)
subprocess.run(['node',str(root/'tests/fixtures.mjs')],
               input=json.dumps(scripts),text=True,check=True)
print('离线结构与脚本模拟通过（不是 iPhone 真机测试）')
