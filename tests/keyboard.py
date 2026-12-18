from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import sys
url=sys.argv[1] if len(sys.argv)>1 else Path("docs/index.html").resolve().as_uri()
with sync_playwright() as w:
    browser=w.chromium.launch(channel="msedge")
    for width in [360,1200]:
        p=browser.new_page(viewport=dict(width=width,height=780),device_scale_factor=.55)
        p.goto(url)
        p.fill("#pairs","Paris | France\nVienna | Austria")
        p.click("#start")
        q=p.inner_text("#question")
        p.keyboard.down("Enter")
        p.keyboard.down("Enter")
        p.keyboard.up("Enter")
        assert p.inner_text("#question")==q,"Holding Enter marked a card missed"
        a=p.inner_text("#answer")
        assert a
        if len(sys.argv)==1:
            p.wait_for_timeout(350)
            p.screenshot(path=f"../ops/quiz{width}.png")
        expect(p.locator("#no")).to_have_accessible_description(a)
        expect(p.locator("#yes")).to_have_accessible_description(a)
        p.keyboard.press("ArrowLeft")
        expect(p.locator("#reveal")).to_be_focused()
        expect(p.locator("#reveal")).to_have_accessible_description(p.inner_text("#question"))
        p.keyboard.press("Space")
        p.keyboard.press("ArrowRight")
        expect(p.locator("#summary")).to_be_focused()
        p.click("#retry")
        expect(p.locator("#reveal")).to_have_accessible_description(q)
        p.keyboard.press("Escape")
        expect(p.locator("#summary")).to_be_focused()
        p.close()
    browser.close()
    print("PASS keyboard repeat, accessible card descriptions and results focus")
