from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,re
root=Path(__file__).resolve().parents[1]
base=sys.argv[1] if len(sys.argv)>1 else (root/'docs').as_uri()+'/'
with sync_playwright() as w:
 b=w.chromium.launch(channel='msedge')
 p=b.new_page(viewport=dict(width=1200,height=860))
 p.set_default_timeout(4500)
 p.goto(base+'index.html')
 p.fill('#pairs','original | saved')
 p.click('#tables')
 assert p.locator('link[rel=canonical]').get_attribute('href')=='https://dixit18.github.io/foldback/multiplication.html'
 if '--assets' in sys.argv:
  p.screenshot(path='docs/tables.png',clip=dict(x=0,y=0,width=1200,height=630))
 for width in (320,390,740,741,1280):
  p.set_viewport_size(dict(width=width,height=844))
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  if width==390 and '--assets' in sys.argv:p.screenshot(path='../ops/tables-phone.png')
 for n in range(2,10):
  p.goto(base+'index.html?table='+str(n))
  assert p.evaluate('rows')==[[f'{n} × {j}',str(n*j)] for j in range(2,10)]
 p.click('#start')
 p.click('#reveal')
 p.click('#no')
 p.click('#exit')
 p.reload()
 assert p.locator('.preview .pair').count()==1
 p.goto(base+'index.html')
 assert p.input_value('#pairs')=='original | saved'
 if '--assets' in sys.argv:
  for size in ['A4','Letter']:
   p.set_content("""<title>Foldback multiplication cards 2–9</title><style>@page{size:"""+size+""";margin:13mm}body{margin:0;color:#172036;font:12pt Arial}section{break-after:page}section:last-child{break-after:auto}header,footer{display:flex;justify-content:space-between;align-items:center}header{font-size:19pt;font-weight:bold}p{margin:3mm 0 5mm}div{display:grid;grid-template-columns:1fr 1fr;text-align:center;font:27pt Georgia;border:1px solid #555}div+div{border-top:none}span{line-height:25mm}span+span{border-left:1px dashed #555}footer{margin-top:5mm;font-size:11pt}a{color:#2345cb}</style>"""+''.join(f'<section><header>{n} times table <small>Foldback</small></header><p>Cut along solid lines. Fold on dashes with the answers facing out.</p>'+''.join(f'<div><span>{n} × {j}</span><span>{n*j}</span></div>' for j in range(2,10))+f'<footer><a href="https://dixit18.github.io/foldback/?table={n}">Practice online · dixit18.github.io/foldback/?table={n}</a> {n-1}/8</footer></section>' for n in range(2,10)))
   pdf=p.pdf(prefer_css_page_size=True,path='../ops/Foldback-'+size+'.pdf')
   assert len(re.findall(rb'/Type\s*/Page\b',pdf))==8
   assert b'file:///' not in pdf and b'Dream3D' not in pdf
 print('PASS 64 facts, responsive layout, isolated deck, missed progress')
 b.close()
