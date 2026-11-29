/* Budget sync: local-first store, merged with a private GitHub repository.
   Every entry carries `up` (last change time). The newer version wins.
   Deletes are kept as markers (del:true) so another device cannot bring them back.
   Stored documents: "m-YYYY-MM" = {tx:{id:entry}}, "settings" = {currency,budgets,up}. */
(function(root){
'use strict';
var CUR=['R','€','$','£'];
function txt(s,n){return String(s==null?'':s).replace(/[<>"]/g,'').slice(0,n)}
function cleanEntry(e){
  if(!e||typeof e!=='object'||!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||!(+e.amount>0)||!isFinite(+e.amount))return null;
  return {type:e.type==='income'?'income':'expense',amount:+e.amount,cat:txt(e.cat,40)||'Other',note:txt(e.note,200),date:e.date,at:+e.at||0,up:+e.up||0,del:e.del===true};
}
function cleanBudgets(b){
  var o={},k;for(k in (b||{}))if(isFinite(+b[k])&&+b[k]>=0)o[txt(k,40)]=+b[k];return o;
}
function hash(s){var h=2166136261,i;for(i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
/* The same old entry copied to two devices gets the same id, so it is not doubled. */
function legacyId(t){return 'L'+t.id+'-'+hash([t.date,t.amount,t.type,t.cat,t.note].join('|'))}
function newId(now){return 't'+now.toString(36)+'-'+Math.random().toString(36).slice(2,8)}
function sameBudgets(a,b){var k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(function(x){return a[x]===b[x]})}
function validMonth(m){return /^\d{4}-\d{2}$/.test(m)}

function load(raw,def){
  var D={v:2,ent:{},currency:def.currency,budgets:cleanBudgets(def.budgets),setUp:0,month:def.month,noSample:false};
  if(!raw||typeof raw!=='object')return D;
  if(CUR.indexOf(raw.currency)>=0)D.currency=raw.currency;
  if(raw.budgets)D.budgets=cleanBudgets(raw.budgets);
  if(validMonth(raw.month))D.month=raw.month;
  if(raw.v===2&&raw.ent){
    Object.keys(raw.ent).forEach(function(id){var e=cleanEntry(raw.ent[id]);if(e)D.ent[id]=e});
    D.setUp=+raw.setUp||0;D.noSample=!!raw.noSample;
  }else if(Array.isArray(raw.tx)){
    raw.tx.forEach(function(t){
      if(!t||t.sample)return;
      var e=cleanEntry(t);if(!e)return;
      e.at=+t.id||0;e.up=0;e.del=false;D.ent[legacyId(t)]=e;
    });
    D.noSample=raw.sample===false;
    if(D.currency!==def.currency||!sameBudgets(D.budgets,cleanBudgets(def.budgets)))D.setUp=1;
  }
  return D;
}
function view(D){
  return Object.keys(D.ent).filter(function(id){return !D.ent[id].del}).map(function(id){
    var e=D.ent[id];return {id:id,type:e.type,amount:e.amount,cat:e.cat,note:e.note,date:e.date,at:e.at};
  });
}
function add(D,x,now){
  var e=cleanEntry({type:x.type,amount:x.amount,cat:x.cat,note:x.note,date:x.date,at:now,up:now});
  if(!e)return null;
  var id=newId(now);D.ent[id]=e;return id;
}
function later(now,old){return Math.max(now,(old||0)+1)}
function remove(D,id,now){var e=D.ent[id];if(e&&!e.del){e.del=true;e.up=later(now,e.up)}}
function clearAll(D,now){Object.keys(D.ent).forEach(function(id){remove(D,id,now)})}
function setSettings(D,currency,budgets,now){
  if(CUR.indexOf(currency)>=0)D.currency=currency;
  D.budgets=cleanBudgets(budgets);D.setUp=later(now,D.setUp);
}
function isBackup(s){return !!s&&typeof s==='object'&&Array.isArray(s.tx)}
function restore(D,s,now){
  var keep={};
  s.tx.forEach(function(t){
    if(!t||t.sample)return;
    var e=cleanEntry(t);if(!e)return;
    var id=typeof t.id==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(t.id)?t.id:legacyId(t);
    e.at=+t.at||+t.id||now;e.del=false;e.up=later(now,D.ent[id]&&D.ent[id].up);
    D.ent[id]=e;keep[id]=1;
  });
  Object.keys(D.ent).forEach(function(id){if(!keep[id])remove(D,id,now)});
  setSettings(D,s.currency||D.currency,s.budgets||D.budgets,now);
  D.noSample=true;
}
function mergeCloud(D,docs){
  var changed=false;
  Object.keys(docs).forEach(function(docId){
    var body=docs[docId]||{};
    if(docId==='settings'){
      if((+body.up||0)>D.setUp){
        if(CUR.indexOf(body.currency)>=0)D.currency=body.currency;
        D.budgets=cleanBudgets(body.budgets);D.setUp=+body.up;changed=true;
      }
    }else if(docId.indexOf('m-')===0&&body.tx){
      Object.keys(body.tx).forEach(function(id){
        var c=cleanEntry(body.tx[id]);if(!c)return;
        var l=D.ent[id];
        if(!l||c.up>l.up){D.ent[id]=c;changed=true}
      });
    }
  });
  return changed;
}
/* What this device has that the cloud lacks, grouped by document. */
function pending(D,docs){
  var out={};
  Object.keys(D.ent).forEach(function(id){
    var e=D.ent[id],docId='m-'+e.date.slice(0,7),c=docs[docId]&&docs[docId].tx&&docs[docId].tx[id];
    if(!c||e.up>(+c.up||0)){
      if(!out[docId])out[docId]={tx:{}};
      out[docId].tx[id]={type:e.type,amount:e.amount,cat:e.cat,note:e.note,date:e.date,at:e.at,up:e.up,del:e.del};
    }
  });
  var s=docs.settings;
  if(D.setUp>0&&(!s||D.setUp>(+s.up||0)))out.settings={currency:D.currency,budgets:cleanBudgets(D.budgets),up:D.setUp};
  return out;
}

/* GitHub sync: one JSON file in a private repository. The file's sha stops devices overwriting each other. */
var FILE='budget.json';
function toB64(s){var b=new TextEncoder().encode(s),o='',i;for(i=0;i<b.length;i+=32768)o+=String.fromCharCode.apply(null,b.subarray(i,i+32768));return btoa(o)}
function fromB64(s){return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),function(c){return c.charCodeAt(0)}))}
function validRepo(r){return /^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(r)}
function fail(kind){var e=new Error(kind);e.kind=kind;return e}
function connect(D,cfg,hooks,fetchFn){
  var f=fetchFn||function(u,o){return fetch(u,o)},base='https://api.github.com/repos/'+cfg.repo;
  var running=false,again=false,stopped=false,checked=false,timer=null;
  async function call(url,opt){
    opt=opt||{};opt.cache='no-store';
    opt.headers={Accept:'application/vnd.github+json',Authorization:'Bearer '+cfg.token};
    var r=await f(url,opt);
    if(r.status===401)throw fail('auth');
    if(r.status===429||(r.status===403&&r.headers.get('x-ratelimit-remaining')==='0'))throw fail('offline');
    return r;
  }
  async function checkRepo(){
    var r=await call(base);
    if(r.status===404||r.status===403)throw fail('access');
    if(!r.ok)throw fail('offline');
    if((await r.json())['private']!==true)throw fail('public');
    checked=true;
  }
  async function read(){
    if(!checked)await checkRepo();
    var r=await call(base+'/contents/'+FILE);
    if(r.status===404){await checkRepo();return {docs:{},sha:null}}
    if(r.status===403)throw fail('denied');
    if(!r.ok)throw fail('offline');
    var j=await r.json(),content=j.content;
    if(!content&&j.size>0){
      var b=await call(base+'/git/blobs/'+j.sha);if(!b.ok)throw fail('offline');
      content=(await b.json()).content;
    }
    var data;try{data=JSON.parse(fromB64(content||''))}catch(e){throw fail('badfile')}
    if(!data||data.app!=='household-budget-3d'||!data.docs)throw fail('badfile');
    return {docs:data.docs,sha:j.sha};
  }
  async function write(docs,sha){
    var body={message:'Budget sync',content:toB64(JSON.stringify({app:'household-budget-3d',docs:docs}))};
    if(sha)body.sha=sha;
    var r=await call(base+'/contents/'+FILE,{method:'PUT',body:JSON.stringify(body)});
    if(r.ok)return true;
    if(r.status===409||r.status===422)return false;
    if(r.status===403||r.status===404)throw fail('denied');
    throw fail('offline');
  }
  async function run(){
    if(stopped)return;
    if(running){again=true;return}
    running=true;
    try{
      do{
        again=false;hooks.status('syncing');
        for(var attempt=0;;attempt++){
          var got=await read();if(stopped)return;
          if(mergeCloud(D,got.docs))hooks.change();
          var p=pending(D,got.docs),ids=Object.keys(p);
          if(!ids.length)break;
          ids.forEach(function(id){
            got.docs[id]=id==='settings'?p[id]:{tx:Object.assign({},got.docs[id]&&got.docs[id].tx,p[id].tx)};
          });
          if(await write(got.docs,got.sha))break;
          if(attempt>=5)throw fail('offline');
          await new Promise(function(ok){setTimeout(ok,400*(attempt+1))});
        }
      }while(again&&!stopped);
      if(!stopped)hooks.status('synced');
    }catch(e){if(!stopped)hooks.status(e.kind||'offline')}
    finally{running=false}
  }
  return {now:run,changed:function(){clearTimeout(timer);timer=setTimeout(run,1200)},stop:function(){stopped=true;clearTimeout(timer)}};
}

var api={validRepo:validRepo,load:load,view:view,add:add,remove:remove,clearAll:clearAll,setSettings:setSettings,isBackup:isBackup,restore:restore,mergeCloud:mergeCloud,pending:pending,connect:connect};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BudgetSync=api;
})(this);
