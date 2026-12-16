"""Interrupted practice must preserve the next prompt and missed cards."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser = w.chromium.launch(channel="msedge")
    page = browser.new_page(reduced_motion='reduce',viewport={"width": 320, "height": 680})
    page.goto(sys.argv[1] if len(sys.argv)>1 else Path("docs/index.html").resolve().as_uri())
    page.fill("#pairs", "one|1\ntwo|2\nthree|3")
    page.click("#start")
    first = page.inner_text("#question")
    page.click("#reveal")
    page.click("#no")
    second = page.inner_text("#question")
    page.reload()
    assert "Resume" in page.inner_text("#start"), "Progress lost on reload"
    assert page.inner_text(".preview .pair span:first-child") == first
    page.click("#start")
    assert page.inner_text("#question") == second
    page.click("#reveal")
    page.click("#yes")
    third = page.inner_text("#question")
    page.keyboard.press("Escape")
    page.reload()
    page.click("#start")
    assert page.inner_text("#question") == third
    page.click("#reveal")
    page.click("#no")
    assert page.locator(".preview .pair").count() == 2
    assert "Resume" not in page.inner_text("#start")
    page.click("#start")
    page.click("#exit")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.on("dialog",lambda dialog:dialog.accept())
    page.click("#restart")
    page.reload()
    assert "Resume" not in page.inner_text("#start")
    print("Reload, pause, missed cards, reset, and mobile layout passed")
    browser.close()
