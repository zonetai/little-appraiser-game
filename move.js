/* ============================================================
   搬家：網站從 zonetai.github.io/little-appraiser-game 搬到 little-appraiser.zonetai.com。
   每一頁在 <head> 最前面同步載入這支（要在其他程式之前跑）。

   舊網址：停止載入這一頁，把這台裝置的遊戲資料（localStorage 裡 kid-appraiser*、cubesprint* 的 key）
          交給新網址換一個一次性代碼，再轉址到新網址的同一頁。每台裝置只交接一次。
   新網址：網址帶 ?handoff=代碼 時，在其他程式讀取 localStorage 之前取回資料寫進來；
          這台裝置在新網址已經有同一類資料（例如已經登入過）就不覆蓋。
   ============================================================ */
(function(){
  var NEW = 'https://little-appraiser.zonetai.com';
  var OLD_HOST = 'zonetai.github.io', OLD_BASE = '/little-appraiser-game';
  var MOVED = 'kid-appraiser-moved';
  var KEY_OK = /^(kid-appraiser|cubesprint)[\w-]*$/;
  /* 同一組的 key 一起交接：新網址已經有這組任何一個 key 就整組不寫，避免把舊帳號和新進度混在一起 */
  function group(k){ return /^kid-appraiser-kinder/.test(k) ? 'kinder' : /^cubesprint/.test(k) ? 'cube' : 'main'; }
  var ls; try{ ls = window.localStorage; }catch(e){ ls = null; }

  if (location.hostname === OLD_HOST) {
    var path = location.pathname.indexOf(OLD_BASE) === 0 ? location.pathname.slice(OLD_BASE.length) : location.pathname;
    var target = NEW + (path || '/');
    // 錄音室的錄音存在這個網址的瀏覽器資料庫裡，帶不走：不自動轉址，只提示
    if (/kids-record\.html$/.test(path)) {
      document.addEventListener('DOMContentLoaded', function(){
        var b = document.createElement('div');
        b.style.cssText = 'position:sticky;top:0;z-index:99;background:#ffd23f;color:#2f3a40;padding:12px 16px;font:600 15px/1.5 system-ui,sans-serif;text-align:center';
        b.innerHTML = '網站已搬到 <a href="' + target + '">' + NEW.replace('https://', '') + '</a>。這裡錄到一半的錄音只存在這個舊網址，請先按「匯出」存檔，再到新網址繼續錄。';
        document.body.insertBefore(b, document.body.firstChild);
      });
      return;
    }
    try{ window.stop(); }catch(e){}
    document.documentElement.innerHTML = '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>搬家中…</title></head>' +
      '<body style="font:18px/1.6 system-ui,sans-serif;text-align:center;padding:60px 20px;color:#2f3a40">🚚 網站搬家了，正在帶你到新網址…<br><a href="' + target + '">' + NEW.replace('https://', '') + '</a></body>';
    var go = function(code){ location.replace(target + location.search + (code ? (location.search ? '&' : '?') + 'handoff=' + encodeURIComponent(code) : '') + location.hash); };
    var keys = {}, n = 0;
    if (ls && !ls.getItem(MOVED)) {
      for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && k !== MOVED && KEY_OK.test(k)) { keys[k] = ls.getItem(k); n++; } }
    }
    if (!n) { go(null); return; }
    var done = false, timer = setTimeout(function(){ if (!done) { done = true; go(null); } }, 6000);
    fetch(NEW + '/api/rpc/handoff_put', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ keys: keys }) })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ if (done) return; done = true; clearTimeout(timer); if (j && j.code) { try{ ls.setItem(MOVED, '1'); }catch(e){} } go(j && j.code); })
      .catch(function(){ if (done) return; done = true; clearTimeout(timer); go(null); });
    return;
  }

  /* 新網址：取回交接的資料。用同步請求，確保其他程式讀 localStorage 之前就寫好 */
  var m = /[?&]handoff=([^&#]+)/.exec(location.search);
  if (!m) return;
  try{
    var x = new XMLHttpRequest();
    x.open('POST', '/api/rpc/handoff_take', false);
    x.setRequestHeader('content-type', 'application/json');
    x.send(JSON.stringify({ code: decodeURIComponent(m[1]) }));
    var got = x.status === 200 ? (JSON.parse(x.responseText) || {}).keys : null;
    if (got && ls) {
      var have = {};
      for (var j = 0; j < ls.length; j++) { var hk = ls.key(j); if (hk && KEY_OK.test(hk)) have[group(hk)] = true; }
      Object.keys(got).forEach(function(k){ if (KEY_OK.test(k) && !have[group(k)]) { try{ ls.setItem(k, got[k]); }catch(e){} } });
    }
  }catch(e){}
  var clean = location.search.replace(/([?&])handoff=[^&#]*&?/, '$1').replace(/[?&]$/, '');
  try{ history.replaceState(null, '', location.pathname + clean + location.hash); }catch(e){}
})();
