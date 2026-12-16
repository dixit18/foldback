from pathlib import Path
import sys,json
from playwright.sync_api import sync_playwright
with sync_playwright() as w:
    b=w.chromium.launch(channel="msedge")
    url=sys.argv[1] if len(sys.argv)>1 else Path("docs/index.html").resolve().as_uri()
    p=b.new_page(reduced_motion="reduce")
    p.goto(url)
    p.fill("#pairs","uno|one\ndos|two\ntres|three")
    p.click("#start")
    p.click("#reveal")
    p.click("#no")
    card=p.inner_text("#question")
    p.click("#exit")
    p.click(".transfer summary")
    with p.expect_download() as d:
        p.click("#export")
    path=d.value.path()
    q=b.new_page(viewport={"width":320,"height":720},reduced_motion="reduce")
    q.goto(url)
    q.click(".transfer summary")
    q.once("dialog",lambda dialog:dialog.dismiss())
    q.set_input_files("#file",path)
    q.wait_for_timeout(200)
    assert q.locator(".preview .pair").count()==8
    q.once("dialog",lambda dialog:dialog.accept())
    q.set_input_files("#file",path)
    q.wait_for_selector("#result:not(:empty)")
    assert q.locator(".preview .pair").count()==1
    bad=json.loads(path.read_bytes())
    bad["order"]=[0,0,1]
    q.set_input_files("#file",dict(name="invalid.json",mimeType="application/json",buffer=json.dumps(bad).encode()))
    q.wait_for_function("document.getElementById('result').textContent.includes('unchanged')")
    assert q.evaluate("document.documentElement.scrollWidth<=innerWidth")
    q.reload()
    q.click("#start")
    assert q.inner_text("#question")==card
    print("Transfer, resume, cancellation, invalid backup and mobile width passed")
    b.close()
