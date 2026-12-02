/* A股五维评级台 · 口令门禁
 * 静态站读不到微信关注状态，故采用「扫码关注 → 公众号自动回复 → 专属链接/口令解锁」。
 * 两种解锁方式：
 *   1) 公众号自动回复里放带 ?key=<口令> 的专属链接，点进来自动解锁（推荐）
 *   2) 手动输入口令
 * 解锁后用 localStorage 记住 rememberDays 天（按时间戳，可过期）。
 */
(function () {
  'use strict';

  var CFG = window.GATE_CONFIG || {};
  var PASSWORD = CFG.password || 'jljsy2609';
  var DAYS = Number(CFG.rememberDays) || 30;
  var KEY = 'ashare_rating_gate_at';

  function isUnlocked() {
    try {
      var t = Number(localStorage.getItem(KEY));
      if (!t || isNaN(t)) return false;
      if (Date.now() - t > DAYS * 86400000) {
        localStorage.removeItem(KEY);
        return false;
      }
      return true;
    } catch (e) { return false; }
  }

  function urlKey() {
    var q = null;
    try {
      var m = location.search.match(/[?&]key=([^&]+)/);
      if (m) q = decodeURIComponent(m[1]);
      if (!q && location.hash && location.hash.length > 1) q = decodeURIComponent(location.hash.slice(1));
    } catch (e) {}
    return q;
  }

  // 清掉地址里的口令参数，但保留 sharecode 等其他参数，保证链接仍可用
  function clearUrlKey() {
    try {
      var parts = location.search.replace(/^\?/, '').split('&').filter(function (p) {
        return p && p.indexOf('key=') !== 0;
      });
      var clean = location.pathname + (parts.length ? '?' + parts.join('&') : '');
      history.replaceState(null, '', clean);
    } catch (e) {}
  }

  function unlock() {
    try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
    var mask = document.getElementById('unlock-mask');
    if (mask) mask.classList.remove('show');
    // 通知主应用同步解锁状态、重绘表格
    document.dispatchEvent(new CustomEvent('gate:unlocked'));
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 60);
  }

  function openGate() {
    var mask = document.getElementById('unlock-mask');
    if (mask) mask.classList.add('show');
    var inp = document.getElementById('gatePass');
    if (inp) setTimeout(function () { inp.focus(); }, 50);
  }

  function closeGate() {
    var mask = document.getElementById('unlock-mask');
    if (mask) mask.classList.remove('show');
  }

  function showErr(msg) {
    var e = document.getElementById('gateErr');
    if (e) e.textContent = msg || '';
  }

  function submit() {
    var inp = document.getElementById('gatePass');
    var val = (inp && inp.value || '').trim();
    if (!val) { showErr('请输入访问口令'); return; }
    if (val === PASSWORD) {
      showErr('');
      unlock();
    } else {
      showErr('口令不正确。请确认已关注公众号并回复「' + (CFG.keyword || '关键词') + '」获取专属链接。');
      if (inp) inp.select();
    }
  }

  function init() {
    // 填充配置文案
    var acc = document.getElementById('gateAccount');
    if (acc) {
      var name = (CFG.accountName || '').trim();
      if (name) acc.textContent = '「' + name + '」';
      else acc.style.display = 'none';
    }
    var kw = document.getElementById('gateKeyword');
    if (kw) kw.textContent = CFG.keyword || '关键词';
    var days = document.getElementById('gateDays');
    if (days) days.textContent = DAYS;
    var img = document.getElementById('qr-img');
    if (img && CFG.qr) img.src = CFG.qr;

    // 绑定弹窗内交互
    var btn = document.getElementById('gateBtn');
    if (btn) btn.addEventListener('click', submit);
    var inp = document.getElementById('gatePass');
    if (inp) inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.keyCode === 13) { e.preventDefault(); submit(); }
    });
    var cancel = document.getElementById('cancel-unlock');
    if (cancel) cancel.addEventListener('click', closeGate);
    var mask = document.getElementById('unlock-mask');
    if (mask) mask.addEventListener('click', function (e) { if (e.target === this) closeGate(); });

    // 专属链接自动解锁
    var k = urlKey();
    if (k && k === PASSWORD) { clearUrlKey(); unlock(); return; }
    // 已解锁状态由主脚本通过 isUnlocked() 主动读取，无需操作 DOM
  }

  window.Gate = {
    isUnlocked: isUnlocked,
    open: openGate,
    close: closeGate
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
