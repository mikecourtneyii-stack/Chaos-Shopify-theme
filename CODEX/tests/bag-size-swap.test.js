// Mocked cart tests for the bag size change (issue #7 P1). Run: extract the <script> from snippets/cx-cart-js.liquid to cx.js (root_url -> "/", @shopify/events -> "/events.js"), then node CODEX/tests/bag-size-swap.test.js cx.js
const {chromium}=require('playwright');const fs=require('fs');
const cx=fs.readFileSync(process.argv[2]||'cx.js','utf8'), ev=fs.readFileSync(__dirname+'/bag-size-swap.events-stub.js','utf8');
const page_html=(lines)=>`<!doctype html><body><cart-items-component data-section-id="cart-drawer"><table>${lines.map(l=>`<tr><td><select data-cx-swap data-key="${l.key}" data-variant="${l.variant_id}" data-qty="${l.quantity}"><option value="1">S</option><option value="2">M</option><option value="3">L</option></select></td></tr>`).join('')}</table></cart-items-component><button name="checkout" id="checkout-test">Check out</button><script type="module" src="/cx.js"></script></body>`;
const key=(v,p)=>v+':'+(p&&Object.keys(p).length?JSON.stringify(p).length:'0');
async function scenario(b,name,init,opts,act){
  let cart={items:init.map(i=>({...i,key:key(i.variant_id,i.properties)}))};const log=[];let gen=0;
  const p=await b.newPage();
  await p.route('http://cart.test/**',async r=>{const u=new URL(r.request().url());const path=u.pathname;
    if((path==='/')&&u.searchParams.has('sections')){log.push('GET /?sections');return r.fulfill({json:{'cart-drawer':'<p>fresh</p>'}});}
    if(path==='/'||path==='/index.html')return r.fulfill({contentType:'text/html',body:page_html(cart.items)});
    if(path==='/cx.js')return r.fulfill({contentType:'text/javascript',body:cx});
    if(path==='/events.js')return r.fulfill({contentType:'text/javascript',body:ev});
    if(path==='/cart.js'){ if(opts.refreshFail&&opts._addDone){log.push('GET /cart.js 500');return r.fulfill({status:500,body:'err'});} return r.fulfill({json:cart}); }
    const body=JSON.parse(r.request().postData()||'{}');log.push(path+' '+JSON.stringify(body));
    if(path==='/cart/add.js'){ if(opts.slowAdd) await new Promise(r=>setTimeout(r,500)); if(opts.partialSplit){const it=body.items[0];cart.items.push({variant_id:it.id,quantity:2,properties:it.properties,key:it.id+':splitNew'});return r.fulfill({json:{items:body.items}});}
      if(opts.addFail422Partial){const it=body.items[0];const k=key(it.id,it.properties);const ex=cart.items.find(i=>i.key===k);if(ex)ex.quantity+=1;else cart.items.push({variant_id:it.id,quantity:1,properties:it.properties,key:k});return r.fulfill({status:422,json:{status:422,description:'You can only add 1 of this item to your cart.'}});}
      if(opts.addFailConcurrentSame||opts.addNetErr){const it=body.items[0];const k=key(it.id,it.properties);const ex=cart.items.find(i=>i.key===k);if(ex)ex.quantity+=it.quantity;else cart.items.push({variant_id:it.id,quantity:it.quantity,properties:it.properties,key:k}); if(opts.addNetErr) return r.abort('failed'); return r.fulfill({status:422,json:{status:422,description:'Cart error'}});}
      if(opts.excess){const it=body.items[0];const k=key(it.id,it.properties);cart.items.push({variant_id:it.id,quantity:it.quantity+1,properties:it.properties,key:k});return r.fulfill({json:{items:body.items}});}
      if(opts.origChanged){const o=cart.items.find(i=>i.variant_id===1);o.quantity+=1;}
      if(opts.refreshFail){opts._addDone=true;return r.fulfill({status:422,json:{status:422,description:'Sold out'}});}
      if(opts.addFail)return r.fulfill({status:422,json:{status:422,description:'You can only add 1 of this item to your cart'}});
      if(opts.concurrent){cart.items.push({variant_id:2,quantity:1,properties:{gift:'other'},key:'2:otherTab'});}
      for(const it of body.items){const n=opts.partial?1:it.quantity;const k=key(it.id,it.properties);const ex=cart.items.find(i=>i.key===k);
        if(ex)ex.quantity+=n;else cart.items.push({variant_id:it.id,quantity:n,properties:it.properties,key:k});}
      if(opts.split){const o=cart.items.find(i=>i.variant_id===1&&i.quantity===2); if(o){o.quantity=1;o.key='1:splitA';cart.items.push({variant_id:1,quantity:1,properties:o.properties,key:'1:splitB'});}}
      if(opts.rekey){gen++;cart.items.forEach(i=>i.key=i.variant_id+':g'+gen);}
      return r.fulfill({json:{items:body.items}});}
    if(path==='/cart/update.js'){ if(opts.slowUpdate) await new Promise(r=>setTimeout(r,600)); if(opts.removeFail)return r.fulfill({status:500,json:{status:500,description:'Server error'}});
      for(const [k,q] of Object.entries(body.updates)){const ex=cart.items.find(i=>i.key===k); if(ex) ex.quantity=q;}
      cart.items=cart.items.filter(i=>i.quantity>0); return r.fulfill({json:{...cart,sections:{}}});}
    if(path==='/cart/change.js'){ if(opts.removeFail&&body.quantity===0)return r.fulfill({status:500,json:{status:500,description:'Server error'}});
      const ex=cart.items.find(i=>i.key===body.id); if(!ex)return r.fulfill({status:400,json:{status:400,description:'no line'}});
      ex.quantity=body.quantity; cart.items=cart.items.filter(i=>i.quantity>0); return r.fulfill({json:{...cart,sections:{}}});}
    r.fulfill({status:404,body:''});});
  await p.goto('http://cart.test/');await p.waitForTimeout(300);
  if(opts.stale){cart.items=cart.items.filter(i=>i.variant_id!==1);}
  if(opts.afterLoad){opts.afterLoad(cart);}
  await act(p);await p.waitForTimeout(800);
  const st=await p.evaluate(()=>{window.__x=1;const e=document.getElementById('cx-cart-status');return {msg:e&&!e.hidden?e.textContent:'',role:e?.getAttribute('role'),checkout:document.getElementById('checkout-test').disabled,sel:[...document.querySelectorAll('[data-cx-swap]')].map(s=>s.value+(s.disabled?'(disabled)':''))};});
  console.log(`\n## ${name}\ncart: ${cart.items.map(i=>`v${i.variant_id} x${i.quantity}${i.properties&&Object.keys(i.properties).length?' props='+JSON.stringify(i.properties):''}`).join(', ')}\nmessage: ${st.msg||'(none)'} ${st.msg?'[role='+st.role+']':''}\nselects: ${st.sel.join(', ')} | checkout disabled after: ${st.checkout}\ncalls: ${log.join(' | ')}`);
  await p.close();
}
const pick=(i,v)=>async p=>{await p.selectOption(`[data-cx-swap]>>nth=${i}`,String(v));};
(async()=>{const b=await chromium.launch();
await scenario(b,'1. Happy path: S x2 (with a property) -> M',[{variant_id:1,quantity:2,properties:{gift:'yes'}}],{},pick(0,2));
await scenario(b,'2. Add fails (sold out / 422)',[{variant_id:1,quantity:2}],{addFail:true},pick(0,2));
await scenario(b,'3. Remove fails after add',[{variant_id:1,quantity:1}],{removeFail:true},pick(0,2));
await scenario(b,'4. Low stock: only 1 of 2 added',[{variant_id:1,quantity:2}],{partial:true},pick(0,2));
await scenario(b,'5. New size already in bag (M x1)',[{variant_id:1,quantity:2},{variant_id:2,quantity:1}],{},pick(0,2));
await scenario(b,'6. Two edits at once',[{variant_id:1,quantity:1},{variant_id:3,quantity:1}],{},async p=>{await p.evaluate(()=>{const s=[...document.querySelectorAll('[data-cx-swap]')];s[0].value='2';s[0].dispatchEvent(new Event('change',{bubbles:true}));s[1].value='1';s[1].dispatchEvent(new Event('change',{bubbles:true}));});});
await scenario(b,'7. Line changed in another tab',[{variant_id:1,quantity:1}],{stale:true},pick(0,2));
await scenario(b,'8. Keys change after add (set discount moves)',[{variant_id:1,quantity:1},{variant_id:9,quantity:1}],{rekey:true},pick(0,2));
await scenario(b,'10. Checkout is locked during the swap',[{variant_id:1,quantity:1}],{slowAdd:true},async p=>{await p.selectOption('[data-cx-swap]','2');await p.waitForTimeout(150);console.log('   checkout disabled mid-swap:',await p.$eval('#checkout-test',b=>b.disabled));});
await scenario(b,'11. 422 after adding part (Shopify stock limit)',[{variant_id:1,quantity:2}],{addFail422Partial:true},pick(0,2));
await scenario(b,'12. Discount splits the old line in two after the add',[{variant_id:1,quantity:2}],{split:true},pick(0,2));
await scenario(b,'13. Partial add lands as a separate split line next to an existing M',[{variant_id:1,quantity:3},{variant_id:2,quantity:1}],{partialSplit:true},pick(0,2));
await scenario(b,'9. Low stock, new size already in bag with different properties',[{variant_id:1,quantity:2,properties:{gift:'yes'}},{variant_id:2,quantity:1,properties:{gift:'no'}}],{partial:true},pick(0,2));
await scenario(b,'14. Stale key: line A (S gift=yes) removed in another tab, sibling B (S gift=no) remains; change A to M',[{variant_id:1,quantity:1,properties:{gift:'yes'}},{variant_id:1,quantity:1,properties:{gift:'no'}}],{afterLoad:c=>{c.items=c.items.filter(i=>!(i.properties&&i.properties.gift==='yes'));}},pick(0,2));
await scenario(b,'15. Another tab adds M (gift=other) during a partial add of ours',[{variant_id:1,quantity:2}],{partial:true,concurrent:true},pick(0,2));
await scenario(b,'16. Another tab adds M (gift=other) during a full add of ours',[{variant_id:1,quantity:2}],{concurrent:true},pick(0,2));
await scenario(b,'17. Checkout stays locked through reconciliation (add done, remove still running)',[{variant_id:1,quantity:1}],{slowUpdate:true},async p=>{await p.selectOption('[data-cx-swap]','2');await p.waitForTimeout(300);console.log('   checkout disabled during reconcile:',await p.$eval('#checkout-test',b=>b.disabled));});
// ChatGPT #7 comment 7985029507 guards
await scenario(b,'18. 422 while an identical addition from another tab lands (same delta) - must not delete original',[{variant_id:1,quantity:2}],{addFailConcurrentSame:true},pick(0,2));
await scenario(b,'19. Network error after the add landed (same delta) - must not delete original',[{variant_id:1,quantity:2}],{addNetErr:true},pick(0,2));
await scenario(b,'20. Zero-added 422',[{variant_id:1,quantity:2}],{addFail:true},pick(0,2));
await scenario(b,'21. Excess target delta (another tab added 1 more)',[{variant_id:1,quantity:2}],{excess:true},pick(0,2));
await scenario(b,'22. Original quantity changed during the add',[{variant_id:1,quantity:2}],{origChanged:true},pick(0,2));
await scenario(b,'23. Refresh fails after an error (cart.js 500)',[{variant_id:1,quantity:1}],{refreshFail:true},pick(0,2));
await b.close();})();
