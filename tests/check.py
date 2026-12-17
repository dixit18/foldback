import re,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(channel='msedge')
 p=b.new_page(viewport={'width':1280,'height':850},device_scale_factor=.65)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(sys.argv[1] if len(sys.argv)>1 else Path('docs/index.html').resolve().as_uri())
 p.set_default_timeout(15000)
 if len(sys.argv)>2:p.screenshot(path=sys.argv[2],full_page=True)
 assert p.locator('.preview .pair').count()==8
 p.click('#tryFold')
 p.click('#advance')
 p.wait_for_timeout(950)
 if len(sys.argv)>2:p.screenshot(path='../ops/folded.png')
 p.click('#advance')
 p.wait_for_timeout(950)
 if len(sys.argv)>2:p.screenshot(path='../ops/flipped.png')
 assert p.inner_text('#back')=='rain'
 p.click('#next')
 assert p.inner_text('#back')=='sun'
 p.emulate_media(reduced_motion='reduce')
 assert p.eval_on_selector('#back','el=>getComputedStyle(el).transitionDuration')=='0s'
 p.click('#dismiss')
 p.fill('#pairs','one\ttwo\nthree | four')
 p.click('#start')
 p.keyboard.press('Space')
 p.keyboard.press('ArrowLeft')
 p.click('#reveal')
 p.click('#yes')
 assert p.locator('.preview .pair').count()==1
 p.reload()
 assert p.locator('#which').input_value()=='miss'
 p.evaluate('prepare()')
 assert p.locator('#paper .pair').count()==1
 p.click('#retry')
 p.click('#reveal')
 p.click('#yes')
 assert p.is_disabled('#print') and p.locator('#retry').count()==0
 p.fill('#pairs','a|A\nb|B\nc|C')
 p.click('#start')
 first=p.inner_text('#question')
 for i in range(2):
  p.click('#reveal')
  p.click('#no')
 third=p.inner_text('#question')
 p.click('#exit')
 for width in [390,1280]:
  p.set_viewport_size(dict(width=width,height=850))
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if len(sys.argv)>2:p.locator('#panel').screenshot(path=f'../ops/missed{width}.png')
 p.click('#retry')
 assert p.inner_text('#question')==first
 p.click('#reveal')
 p.click('#yes')
 p.keyboard.press('Escape')
 p.reload()
 assert p.locator('.preview .pair').count()==1
 p.click('#start')
 assert p.inner_text('#question')==third
 p.click('#reveal')
 p.click('#yes')
 assert '2 / 3' in p.inner_text('#summary')
 p.fill('#pairs','invalid')
 assert p.is_disabled('#print')
 p.fill('#pairs','\n'.join(['W'*80+' | back']*17))
 p.emulate_media(media='print')
 for size in ['Letter','A4']:
  p.evaluate("s=>{paper=s;prepare()}",size)
  pdf=p.pdf(prefer_css_page_size=True)
  assert len(re.findall(rb'/Type\s*/Page\b',pdf))==3
  assert p.evaluate("Array.from(document.querySelectorAll('#paper span')).every(x=>x.scrollHeight<=x.clientHeight+1)")
 p.emulate_media(media='screen')
 for width in [320,390,768,1024]:
  p.set_viewport_size({'width':width,'height':790})
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
 assert not errors,errors
 print("Practice, persistence, missed-only filtering, 3-page PDFs, mobile passed")
