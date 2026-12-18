from pathlib import Path
import re,sys
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else Path('docs').resolve().as_uri()+'/'
with sync_playwright() as w:
 b=w.chromium.launch(channel='msedge')
 p=b.new_page(reduced_motion='reduce',device_scale_factor=.65)
 p.set_default_timeout(7000)
 errors=[]
 p.on('pageerror',lambda err:errors.append(str(err)))
 def pages(size):
  pdf=p.pdf(format=size)
  return len(re.findall(rb'/Type\s*/Page\b',pdf))
 original=0
 facts=[]
 for n in range(2,10):
  p.goto(base+'index.html?table='+str(n))
  p.click('#start')
  facts.append(p.inner_text('#question'))
  p.click('#reveal')
  p.click('#no')
  p.click('#exit')
  assert p.locator('.preview .pair').count()==1
  original+=pages('Letter')
 assert original==8
 p.get_by_text('Combine misses',exact=False).click()
 p.wait_for_load_state('load')

 assert p.inner_text('#quantity')=='8 cards · 1 sheet'
 assert p.locator('.card span:first-child').all_inner_texts()==facts
 for size in ['Letter','A4']:
  assert pages(size)==1
 for width in [320,390,740,1280]:
  p.set_viewport_size(dict(width=width,height=880))
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if len(sys.argv)==1 and width in [390,1280]:
   p.locator('#example-sheet').screenshot(path='../ops/mix'+str(width)+'.png')
 p.locator('#facts button[aria-pressed=false]').first.click()
 assert pages('Letter')==pages('A4')==2
 p.click('#empty')
 assert p.is_disabled('#mixPrint')
 p.click('#loadMisses')
 p.click('#loadMisses')
 assert p.locator('.card').count()==8
 p.evaluate("localStorage.setItem('foldback-v1.table.2', JSON.stringify({text:'2 × 7 | 999',miss:[0]}))")
 p.click('#empty')
 p.click('#loadMisses')
 assert p.locator('.card').count()==7
 p.goto(base+'multiplication.html#demo')
 p.wait_for_selector('#f26[aria-pressed=true]')
 assert p.locator('.card').count()==8
 p.evaluate("document.querySelectorAll('#facts button[aria-pressed=false]').forEach(b=>b.click())")
 assert pages('A4')==pages('Letter')==8
 for a,answer in p.locator('.card').evaluate_all("cards=>cards.map(c=>[...c.children].map(s=>s.textContent))"):
  x,y=map(int,a.split(' × '))
  assert x*y==int(answer)
 assert not errors,errors
 print('PASS: eight independent one-page print jobs to one mixed sheet, both sizes. 9 and 64 cards, 64 answers, deduplication, bad data and demo verified.')
 b.close()
