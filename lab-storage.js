// 実験ごとに保存先を分ける（本番と同じ kitamiya1.github.io のオリジンに載るため）。
// publish.ps1 が各実験の HTML の <head> 直後へ、window.__LAB_NS を決める行と一緒に差し込む。
// localStorage / sessionStorage のキーと IndexedDB のデータベース名に接頭辞を付け、
// 本番や他の実験の保存とは読み書きが交わらないようにする。ゲーム本体のコードは変えない。
(function () {
  var P = 'lab/' + (window.__LAB_NS || 'default') + ':';
  var S = Storage.prototype;
  var get = S.getItem, set = S.setItem, rem = S.removeItem, key = S.key;
  var len = Object.getOwnPropertyDescriptor(S, 'length').get;
  function own(st) {
    var out = [], n = len.call(st);
    for (var i = 0; i < n; i++) { var k = key.call(st, i); if (k && k.indexOf(P) === 0) out.push(k); }
    return out;
  }
  S.getItem = function (k) { return get.call(this, P + k); };
  S.setItem = function (k, v) { return set.call(this, P + k, v); };
  S.removeItem = function (k) { return rem.call(this, P + k); };
  S.key = function (i) { var k = own(this)[i]; return k == null ? null : k.slice(P.length); };
  S.clear = function () { var a = own(this); for (var i = 0; i < a.length; i++) rem.call(this, a[i]); };
  Object.defineProperty(S, 'length', { configurable: true, get: function () { return own(this).length; } });
  if (window.indexedDB) {
    var F = IDBFactory.prototype, open = F.open, del = F.deleteDatabase, dbs = F.databases;
    F.open = function (n, v) { return v === undefined ? open.call(this, P + n) : open.call(this, P + n, v); };
    F.deleteDatabase = function (n) { return del.call(this, P + n); };
    if (dbs) F.databases = function () {
      return dbs.call(this).then(function (a) {
        return a.filter(function (d) { return d.name.indexOf(P) === 0; })
          .map(function (d) { return { name: d.name.slice(P.length), version: d.version }; });
      });
    };
  }
})();
