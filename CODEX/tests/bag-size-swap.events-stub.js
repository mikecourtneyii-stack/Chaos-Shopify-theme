export class CartLinesUpdateEvent extends Event {
  constructor(o){super('cart:lines-update',{bubbles:true}); Object.assign(this,o);}
  static createPromise(){let r,j;const p=new Promise((x,y)=>{r=x;j=y});p.catch(()=>{});return {promise:p,resolve:r,reject:j};}
  static createCartFromAjaxResponse(c){return c;}
}
