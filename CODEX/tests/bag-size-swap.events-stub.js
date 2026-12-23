export class CartLinesUpdateEvent extends Event {
  constructor(o){super('cart:lines-update',{bubbles:true}); Object.assign(this,o);}
  static createPromise(){let r;const p=new Promise(x=>r=x);return {promise:p,resolve:r};}
  static createCartFromAjaxResponse(c){return c;}
}
