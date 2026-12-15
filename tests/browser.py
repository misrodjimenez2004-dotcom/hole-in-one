"""Run from repository root with Playwright and Chromium installed."""
import json, subprocess, tempfile, threading, shutil
from functools import partial
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as temp, sync_playwright() as w:
    root = Path(temp)
    shutil.copytree('public', root, dirs_exist_ok=True)
    shutil.copytree('public', root/'hole-in-one')
    backup = root/'backup.json'
    backup.write_bytes(subprocess.check_output(['node','tests/dev.mjs']))
    server = ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=temp))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=w.chromium.launch(executable_path=shutil.which('chromium'))
    errors=[]
    for path in ['/','/hole-in-one/']:
        p=browser.new_page(viewport={'width':844,'height':390},has_touch=True)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        p.set_default_timeout(12000)
        p.goto(f'http://127.0.0.1:{server.server_port}'+path)
        p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
        p.context.set_offline(True)
        p.reload()
        def tap(x):p.locator('[data-act="'+x+'"]').tap()
        def read(i):return json.loads(p.evaluate(f'localStorage["hole-v1-{i}"]'))
        tap('slots');tap('slot1')
        for _ in range(6):tap('next')
        tap('swing')
        p.wait_for_selector('.feedback')
        assert read(1)['cash']==read(1)['best']==1
        tap('reset');tap('next')
        p.reload();tap('slots');tap('slot1')
        assert read(1)['scene']==8
        tap('settings')
        p.on('dialog',lambda dialog:dialog.accept())
        p.locator('#file').set_input_files(backup)
        p.wait_for_selector('[data-act=slots]')
        tap('slots');tap('slot2');tap('shop');tap('buy0')
        assert read(2)['cash']==99999995 and read(1)['cash']==0
        tap('tree');assert p.locator('.node').count()==35
        tap('close');tap('settings');tap('menu');tap('slots');tap('slot3')
        tap('minus');assert read(3)['trim']==107
        tap('plus')
        p.evaluate("""()=>new Promise(resolve=>{
        function hit(){
          if(Math.abs(parseFloat(document.querySelector('.meter b').style.left)-50)<8){
            window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));resolve()
          }else requestAnimationFrame(hit)
        }hit()})""")
        tap('home');tap('stats')
        assert read(3)['done'] and read(3)['yards']==650
        tap('credits');tap('menu');p.reload()
        assert read(3)['counts']==[0,0,1] and read(2)['levels'][0]==1
        assert not errors, errors
        print('PASS',path,flush=True)
        p.close()
    server.shutdown()
