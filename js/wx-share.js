/* WX JS-SDK share for chain / ec / ec2 static sites - 2026-11-04
 * 三站共用同一份文件；fallback 分享图按当前域名取 /logo.png。
 * 签名端点：本站 /wx-sign（openresty Lua 实现，conf.d/wx_sign.lua + wx_credentials.json；2026-12-22 起替代已下线的 www.bccsw.cn/wp-json/wxshare/v1/sign）。
 * 文案/图片取页面 OG 标签；失败静默降级为微信默认卡片。
 * 仅微信内置浏览器启用；?wxsharedebug=1 强制启用，?wxconfigdebug=1 打开 wx.config 调试弹窗。
 */
(function () {
  'use strict';
  var SIGN = location.origin + '/wx-sign';
  var SDK  = 'https://res.wx.qq.com/open/js/jweixin-1.6.0.js';
  var LOGO = location.origin + '/logo.png';

  var force = /[?&]wxsharedebug=1/.test(location.search);
  var DEBUG = /[?&]wxconfigdebug=1/.test(location.search);
  if (!force && !/MicroMessenger/i.test(navigator.userAgent)) return;

  function og(prop) {
    var m = document.querySelector('meta[property="' + prop + '"]');
    return m ? (m.getAttribute('content') || '').trim() : '';
  }
  function desc() {
    var d = og('og:description');
    if (d) return d;
    var m = document.querySelector('meta[name="description"]');
    return m ? (m.getAttribute('content') || '').trim() : '';
  }
  function absolute(u) {
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    try { return new URL(u, location.origin).href; } catch (e) { return ''; }
  }

  function boot() {
    var link = location.href.split('#')[0];
    var share = {
      title:  og('og:title') || document.title,
      desc:   desc() || document.title,
      link:   link,
      imgUrl: absolute(og('og:image')) || LOGO
    };
    fetch(SIGN + '?url=' + encodeURIComponent(link), { credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (s) {
        if (!s || !s.ok || !window.wx) return;
        window.wx.config({
          debug: DEBUG,
          appId: s.appId,
          timestamp: s.timestamp,
          nonceStr: s.nonceStr,
          signature: s.signature,
          jsApiList: ['updateAppMessageShareData', 'updateTimelineShareData']
        });
        window.wx.ready(function () {
          window.wx.updateAppMessageShareData(share);
          window.wx.updateTimelineShareData({
            title: share.title, link: share.link, imgUrl: share.imgUrl
          });
        });
        window.wx.error(function (res) {
          if (window.console && console.warn) console.warn('[wx-share] wx.error:', res);
        });
      })
      .catch(function () {});
  }

  function withSdk(cb) {
    if (window.wx) return cb();
    var el = document.createElement('script');
    el.src = SDK;
    el.async = true;
    el.onload = cb;
    el.onerror = function () {};
    document.head.appendChild(el);
  }
  function start() { withSdk(boot); }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();
