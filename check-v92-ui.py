"""Local Chromium smoke test. Requires Python playwright and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parent
url=(root/'V9.2-Preview.html').as_uri()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    for width,height in [(320,568),(390,844),(844,390)]:
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=True)
        page.on('pageerror',lambda err:print('PAGE ERROR',err))
        page.goto(url,wait_until='load')
        page.locator('#presets button').first.wait_for(state='visible',timeout=25000)
        page.locator('#eyeModes button').nth(2).click()
        page.locator('#portEdit input').first.wait_for(state='visible')
        print(width,height,'view',page.locator('#viewport').bounding_box(),'panel',page.locator('#panel').bounding_box(),flush=True)
        assert page.locator('#portEdit input').count()==5
        assert page.locator('#portEdit').evaluate('(e)=>e.scrollWidth <= e.clientWidth+1')
        assert page.locator('header').evaluate('(e)=>e.scrollWidth <= e.clientWidth+1')
        assert page.locator('#portEdit .step').first.bounding_box()['height']>=43
        before=page.locator('#portEdit input').first.input_value()
        page.locator('#portEdit .row').first.locator('.step').nth(1).click()
        assert float(page.locator('#portEdit input').first.input_value())==float(before)+1
        page.locator('#portEdit .row').first.locator('.step').first.click()
        assert page.locator('#portEdit input').first.input_value()==before
        if page.locator('#previewToggle').is_visible():
            page.locator('#previewToggle').click()
            assert not page.locator('#portEdit').is_visible()
            page.locator('#previewToggle').click()
            assert page.locator('#portEdit').is_visible()
        page.locator('#fullBuild').click()
        assert page.locator('#whole').is_visible()
        assert page.locator('#whole').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
        page.locator('#printQA-chin').scroll_into_view_if_needed()
        assert page.locator('#printQA-chin').bounding_box()['width']>=21
        assert page.locator('#printQA-chin').is_checked()
        page.locator('#printQA-chin').uncheck()
        assert not page.locator('#printQA-chin').is_checked()
        page.locator('#printQA-chin').check()
        opt=page.locator('#printQA-insert')
        assert not opt.is_checked()
        opt.check()
        assert opt.is_checked()
        opt.uncheck()
        assert page.locator('#run4').is_enabled()
        # Do not run geometry generation in this UI-only test.
        page.locator('#exit4').click()
        assert not page.locator('#whole').is_visible()
        print('PASS',width,height,flush=True)
        page.close()
    browser.close()
