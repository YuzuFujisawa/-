"""Create isolated UI preview from verified V9.1 HTML, preserving all script payloads."""
from pathlib import Path
import re
from html.parser import HTMLParser
here=Path(__file__).resolve().parent
root=here
src=root/'V9.1-Preview.html'
dst=root/'V9.1-UI-Preview.html'
page=src.read_text()
# Restrict all copy updates to static markup before the app script.
# Fail rather than guessing when the expected source label changes.
labels={
 '<title>蘑菇莎捏脸屋 · KIG Studio 05.4 · 牙排厚度与视窗检查</title>':'<title>蘑菇莎捏脸屋 · V9.1 手机界面预览</title>',
 '<small>V9.1 薄壁试验</small>':'<small>V9.1 UI 试验</small>',
 '生成并质检 STL</button>':'生成并检查 STL</button>',
 '鼻部与脸颊光顺 · 仅用于打印 STL':'鼻部与脸颊光顺（仅 STL）',
 '鼻部内壁补厚 · 仅用于打印 STL':'鼻部内壁补厚（仅 STL）',
 '下巴与口腔台阶补厚 · 仅用于整壳 STL':'下巴与口腔台阶补厚（仅整壳 STL）',
 '下巴内壁最多移动 3.10 mm。张嘴时加宽台阶外圈，保留插入件和配合面。请复核内衬净空，关闭此项可恢复 V9 下巴。':'下巴内壁最多向内移动 3.10 mm；张嘴时加宽安装台阶外圈。牙齿与插入件保持原样。请检查内衬净空。关闭可恢复 V9 下巴。',
 '检测采用实际出件网格。非相邻面筛查排除共享顶点的面，壁厚是抽样而非全局最小值；实体无干涉不代表真实装配公差或佩戴安全。尚未验证切片和实物。':'检测使用实际 STL 网格。壁厚为抽样读数，未测得全局最小壁厚；自交筛查排除共享顶点的面。仍需切片、装配与佩戴实测。',
 '我了解薄壁需复查，仅下载几何试件':'我已了解薄壁警告，仅下载试件',
 '整头预览不能直接打印。':'请通过“打印”生成实际 STL，并阅读质检结果。',
 '恢复视窗</button>':'恢复视窗默认值</button>',
 '保存 ZIP</button>':'下载全部试件 ZIP</button>',
}
script=r'<script\b[^>]*>[\s\S]*?</script>'
original_scripts=re.findall(script,page)
pieces=re.split('('+script+')',page)
for old,new in labels.items():
    count=sum(p.count(old) for p in pieces[::2])
    assert count==1,(old,count)
    pieces[::2]=[p.replace(old,new) for p in pieces[::2]]
page=''.join(pieces)
assert page.count('</style>')>=1
page=page.replace('</style>','</style>\n<style id="studio-ui-v91">'+(here/'V9.1-UI.css').read_text()+'</style>',1)
assert re.findall(script,page)==original_scripts
class Controls(HTMLParser):
    def __init__(self):
        super().__init__()
        self.nodes=[]
    def handle_starttag(self,tag,attrs):
        if ('id','studio-ui-v91') in attrs:return
        if tag in ('input','button','select','textarea','canvas','svg','dialog') or any(k=='id' for k,v in attrs):
            self.nodes.append((tag,attrs))
def controls(html):
    parser=Controls()
    parser.feed(re.sub(script,'',html))
    return parser.nodes
assert controls(src.read_text())==controls(page)
dst.write_text(page)
print('PASS: control IDs, order and attributes unchanged.')
print('PASS: scripts and all embedded model/kernel payloads identical to V9.1.')
print(dst.name,dst.stat().st_size)
