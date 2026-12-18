import re

LABELS = {'<title>蘑菇莎捏脸屋 · KIG Studio 05.4 · 牙排厚度与视窗检查</title>': '<title>蘑菇莎捏脸屋 · V9.2 口腔试验</title>',
 '<small>V9.1 薄壁试验</small>': '<small>V9.2 试验</small>',
 '生成并质检 STL</button>': '生成并检查 STL</button>',
 '鼻部与脸颊光顺 · 仅用于打印 STL': '鼻部与脸颊光顺（仅 STL）',
 '鼻部内壁补厚 · 仅用于打印 STL': '鼻部内壁补厚（仅 STL）',
 '下巴与口腔台阶补厚 · 仅用于整壳 STL': '下巴与口腔台阶补厚（仅整壳 STL）',
 '下巴内壁最多移动 3.10 mm。张嘴时加宽台阶外圈，保留插入件和配合面。请复核内衬净空，关闭此项可恢复 V9 下巴。': '下巴内壁最多向内移动 3.10 '
                                                                'mm；张嘴时加宽安装台阶外圈。保留牙形和贴合面。请检查内衬净空。关闭可恢复 '
                                                                'V9 下巴。',
 '检测采用实际出件网格。非相邻面筛查排除共享顶点的面，壁厚是抽样而非全局最小值；实体无干涉不代表真实装配公差或佩戴安全。尚未验证切片和实物。': '检测使用实际 STL '
                                                                          '网格。壁厚为抽样读数，未测得全局最小壁厚；自交筛查排除共享顶点的面。仍需切片、装配与佩戴实测。',
 '我了解薄壁需复查，仅下载几何试件': '我已了解薄壁警告，仅下载试件',
 '整头预览不能直接打印。': '请通过“打印”生成实际 STL，并阅读质检结果。',
 '恢复视窗</button>': '恢复视窗默认值</button>',
 '保存 ZIP</button>': '下载全部试件 ZIP</button>',
 '整壳 · STL 打印中心 V9.1': '整壳 · STL 打印中心 V9.2'}

def apply_mobile(page,root):
    blocks=re.split(r'(<script\b[^>]*>[\s\S]*?</script>)',page)
    scripts=blocks[1::2]
    for old,new in LABELS.items():
        assert sum(p.count(old) for p in blocks[::2])==1,old
        blocks[::2]=[p.replace(old,new) for p in blocks[::2]]
    css=(root/'V9.1-UI.css').read_text()
    css=css.replace('#whole #printQA-chin-fit {','#whole #printQA-chin-fit,#whole #printQA-insert-fit {')
    css=css.replace('#whole #printQA-ack {','#whole #printQA-ack,#whole #printQA-insert {')
    css+='\n'+(root/'dj054'/'v92-mobile.css').read_text()
    page=''.join(blocks)
    # Last style wins over the fixed-height rules embedded in the layout.
    i=page.index('</style><body>')
    page=page[:i]+'</style>\n<style id="studio-ui-v92">'+css+page[i:]
    assert re.findall(r'<script\b[^>]*>[\s\S]*?</script>',page)==scripts
    return page
