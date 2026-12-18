"""Playwright touch smoke test. Default Chromium, or set BROWSER=webkit."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import shutil
root=Path(__file__).resolve().parent
url=(root/'V9.2-Preview.html').as_uri()
with sync_playwright() as p:
    engine=os.environ.get('BROWSER','chromium')
    if engine=='webkit':
        browser=p.webkit.launch(headless=True)
    elif engine=='chromium':
        executable=os.environ.get('CHROMIUM')
        if not executable and not Path(p.chromium.executable_path).is_file():
            executable=shutil.which('chromium') or shutil.which('google-chrome')
        browser=p.chromium.launch(executable_path=executable,headless=True,
                                  args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    else:
        raise ValueError('BROWSER must be chromium or webkit')
    for width,height in [(320,568),(390,844),(844,390),(667,375)]:
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=True,is_mobile=True)
        errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto(url,wait_until='load')
        page.wait_for_function("window.studioBoot?.ready",timeout=30000)
        assert page.locator('#presets').is_hidden()
        assert page.locator('#portEdit').is_visible()
        page.locator('#eyeModes button').first.tap()
        assert page.locator('#presets button').first.is_visible()
        page.locator('#eyeModes button').nth(2).tap()
        page.locator('#portEdit input').first.wait_for(state='visible')
        print(width,height,'view',page.locator('#viewport').bounding_box(),'panel',page.locator('#panel').bounding_box(),flush=True)
        assert page.locator('#portEdit input').count()==5
        assert page.locator('#portEdit').evaluate('(e)=>e.scrollWidth <= e.clientWidth+1')
        assert page.locator('header').evaluate('(e)=>e.scrollWidth <= e.clientWidth+1')
        assert page.locator('#portEdit .step').first.bounding_box()['height']>=43
        before=page.locator('#portEdit input').first.input_value()
        page.locator('#portEdit .row').first.locator('.step').nth(1).tap()
        assert float(page.locator('#portEdit input').first.input_value())==float(before)+1
        page.locator('#portEdit .row').first.locator('.step').first.tap()
        assert page.locator('#portEdit input').first.input_value()==before
        if page.locator('#previewToggle').is_visible():
            page.locator('#previewToggle').tap()
            assert not page.locator('#portEdit').is_visible()
            page.set_viewport_size({'width':844,'height':390})
            assert page.locator('#portEdit').is_visible()
            page.set_viewport_size({'width':width,'height':height})
            assert not page.locator('#portEdit').is_visible()
            page.locator('#previewToggle').tap()
            assert page.locator('#portEdit').is_visible()
        page.locator('#fullBuild').tap()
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
        page.locator('#exit4').tap()
        assert not page.locator('#whole').is_visible()
        assert not errors, errors
        print('PASS',engine,width,height,flush=True)
        page.close()
    browser.close()
