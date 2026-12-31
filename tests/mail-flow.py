"""Run against Alevado's local Firebase emulators with Python Playwright and Chrome.
All Gmail responses are intercepted. No production addresses or credentials are used.
"""
import base64, email, time
from playwright.sync_api import sync_playwright
url='http://127.0.0.1:5052'
def test(b):
 a=b.new_page(viewport={'width':1440,'height':900},reduced_motion="reduce")
 p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion="reduce")
 errors=[]
 for page in [p,a]:
  page.set_default_timeout(8000)
  page.on('pageerror',lambda e:errors.append(str(e)))
 a.on('dialog',lambda d:d.accept())
 def go(n):
  a.locator('.dock [aria-label="'+n+'"]').click()
 def button(s):return a.get_by_role('button',name=s,exact=True).first
 sent=[]
 status=403
 def mock(route):
  raw=route.request.post_data_json['raw']
  msg=email.message_from_bytes(base64.urlsafe_b64decode(raw+'==='))
  sent.append((msg['To'],msg.get_payload(decode=True).decode()))
  assert msg['To']=='qa@example.com' and 'Reference ' in sent[-1][1]
  route.fulfill(status=status,json={'id':'demo-sent'} if status==200 else {'error':{'details':[{'reason':'SERVICE_DISABLED'}]}})
 a.route('**/mock-gmail',mock)
 a.goto(url+'/admin#theme',wait_until='domcontentloaded')
 with a.expect_popup() as popup: button('Continue with Google').click()
 auth=popup.value
 auth.get_by_text('Add new account').first.wait_for()
 if auth.get_by_text('admin@example.com').count():auth.get_by_text('admin@example.com').first.click()
 else:
  auth.get_by_text('Add new account').first.click()
  auth.locator('#email-input').first.fill('admin@example.com')
  auth.get_by_text('Sign in with Google.com').last.click()
 a.locator('.online').wait_for()


 go('Inbox')
 p.goto(url+'/#contact',wait_until='domcontentloaded')
 for i in range(2):
  p.locator('.write-us').click()
  who='Release '+str(int(time.time()))+'-'+str(i)
  for name,val in [('Name',who),('Phone',str(int(time.time()))+str(i)),('Email','qa@example.com'),('Subject','Testing'),('description','Please send an update.')]:
   p.locator('[name="'+name+'"]').fill(val)
  p.locator('[name=consent]').check()
  p.locator('dialog button[type=submit]').click()
  p.locator('output').filter(has_text='Thank you').wait_for()
  p.keyboard.press('Escape')
  lead=a.locator('.lead').filter(has_text=who).first
  for status,expected in ([(403,'Gmail API is disabled'),(200,'Approved and sent')] if i==0 else [(503,'Could not confirm delivery')]):
   lead.click()
   button('Approve and send').click()
   a.get_by_text(expected).wait_for()
   if status==503:assert not button('Open email app').count()
   button('Done').click()
   print('PASS',status,expected)
  lead.click()
  if not i:
   a.get_by_text('Gmail message ID').wait_for()
   a.get_by_text('Duplicate sending').wait_for()
  else:
   button('Open email app').click()
   a.get_by_text('A send may still').wait_for()
  a.keyboard.press('Escape')
 assert len(sent)==3 and not errors,errors
 print('PASS mock retry, message ID, uncertain delivery and duplicate prevention')
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='chrome')
 try:test(browser)
 finally:browser.close()
