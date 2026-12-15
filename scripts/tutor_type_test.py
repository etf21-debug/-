from playwright.sync_api import sync_playwright
CHROME="/workspace/tmpwork/chrome-linux64/chrome"
LIB="/workspace/tmpwork/libs/usr/lib/x86_64-linux-gnu:/workspace/.work/libs/usr/lib/x86_64-linux-gnu"
URL="file:///workspace/tmpwork/wt-tutor/tutor/index.html"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME, env={"LD_LIBRARY_PATH":LIB,"PATH":"/usr/bin:/bin"})
    for opt in range(4):
        ctx=b.new_context(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True, locale="ko-KR")
        pg=ctx.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(450)
        pg.click("[data-tab='diag']"); pg.wait_for_timeout(180)
        for i in range(6):
            pg.click('#quizBox .q[data-q="%d"] .opt[data-o="%d"]'%(i,opt)); pg.wait_for_timeout(35)
        pg.click("#qGo"); pg.wait_for_timeout(380)
        print(opt, "->", pg.inner_text("#diagOut .stamp b").replace("\n"," "), "|", pg.inner_text("#diagOut .res-t .nick").replace("\n"," "), "|errs", errs)
        ctx.close()
    ctx=b.new_context(viewport={"width":390,"height":844}, is_mobile=True)
    pg=ctx.new_page(); pg.goto(URL); pg.wait_for_timeout(400)
    pg.click("[data-tab='diag']"); pg.wait_for_timeout(200)
    pg.fill("#kidName","여수"); pg.fill("#kidBirth","2019-05-05")
    for i in range(6):
        pg.click('#quizBox .q[data-q="%d"] .opt[data-o="2"]'%i)
    pg.click("#qGo"); pg.wait_for_timeout(400)
    print("birth:", pg.inner_text("#diagOut .res-t").replace("\n"," / "))
    b.close()
