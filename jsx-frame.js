/* JSX 코드를 격리된 iframe 안에서 그려 주는 미리보기 (사이트·어드민 공용)
   mount(el, code)               : JSX 원본을 그 자리에서 변환해 그림 (어드민 미리보기)
   mount(el, js, { compiled })   : 미리 변환·난독화한 코드를 그대로 그림 (사이트) */
(function () {
  var REACT = 'https://esm.sh/react@18.3.1', DOM = 'https://esm.sh/react-dom@18.3.1';
  var BABEL = 'https://cdn.jsdelivr.net/npm/@babel/standalone@7.26.4/babel.min.js';
  var TW = 'https://cdn.tailwindcss.com';
  var frames = {}, seq = 0;

  /* JSX 원본 → 브라우저에서 바로 실행되는 모듈 코드 */
  function compile(src, B) {
    src = String(src || '');
    if (!/export\s+default/.test(src)) {
      var m = src.match(/(?:function|const|let|var|class)\s+([A-Z][\w$]*)/);
      if (m) src += '\nexport default ' + m[1] + ';';
    }
    var out = B.transform(src, { presets: [['react', { pragma: '__LMR.createElement', pragmaFrag: '__LMR.Fragment' }]], filename: 'a.jsx' }).code;
    out = out.replace(/(from\s*|import\s*\(\s*)(["'])([^"'.\/][^"']*)\2/g, function (a, k, q, p) {
      if (/^(react|react-dom)(\/|$)/.test(p) || /^https?:/.test(p)) return a;
      return k + q + 'https://esm.sh/' + p + (p.indexOf('?') < 0 ? '?' : '&') + 'external=react,react-dom' + q;
    });
    return 'import * as __LMR from "react";\n' + out;
  }

  var RUN = function () {
    var last = -1;
    function post() { var h = Math.ceil(document.documentElement.getBoundingClientRect().height); if (h === last) return; last = h; parent.postMessage({ lmjsx: ID, h: h }, '*'); }
    setInterval(post, 400);
    window.__fail = function (m) {
      var r = document.getElementById('root'); r.innerHTML = '';
      var p = document.createElement('pre'); p.className = 'lm-e'; p.textContent = '화면을 만들지 못했어요\n' + m; r.appendChild(p); last = -1; post();
    };
    try { new ResizeObserver(post).observe(document.documentElement); } catch (e) {}
    addEventListener('load', post);
    try {
      var out;
      if (COMPILED) out = CODE;
      else {
        if (!window.Babel) throw new Error('변환 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요');
        out = COMPILE(CODE, window.Babel);
      }
      var u = URL.createObjectURL(new Blob([out], { type: 'text/javascript' }));
      var s = document.createElement('script'); s.type = 'module';
      s.textContent = 'import * as __R from "react";import * as __RD from "react-dom";import {createElement} from "react";import {createRoot} from "react-dom/client";window.React=Object.assign({},__R.default||{},__R);window.ReactDOM=Object.assign({},__RD.default||{},__RD);["useState","useEffect","useRef","useMemo","useCallback","useReducer","useLayoutEffect","useContext","useId","useTransition","Fragment"].forEach(function(k){if(window.React[k]&&!(k in window))window[k]=window.React[k]});import(' + JSON.stringify(u) + ').then(function(m){var C=m.default;if(typeof C!=="function"&&!(C&&C.$$typeof))throw new Error("export default 로 내보낸 컴포넌트를 찾지 못했어요");createRoot(document.getElementById("root")).render(createElement(C))}).catch(function(e){__fail(String(e&&e.message||e))})';
      document.body.appendChild(s);
    } catch (e) { __fail(String(e && e.message || e)); }
  };

  /* 명령어 미리보기: 화면 바깥 상자의 밝은 배경만 투명하게 (어두운 화면은 그대로) */
  var CLEAR = function () {
    function lum(t) { var n = t.match(/[\d.]+/g); if (!n || n.length < 3) return -1; if (n.length > 3 && +n[3] === 0) return 2; return (0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2]) / 255; }
    function light(cs) {
      var ok = true, any = false;
      var bc = cs.backgroundColor; if (bc && bc !== 'transparent') { var l = lum(bc); if (l < 2) { any = true; if (l < 0.75) ok = false; } }
      var bi = cs.backgroundImage; if (bi && bi !== 'none') { if (!/gradient/.test(bi)) return false; var cols = bi.match(/rgba?\([^)]*\)/g) || []; cols.forEach(function (c) { var l = lum(c); if (l < 2) { any = true; if (l < 0.75) ok = false; } }); }
      return any && ok;
    }
    var done = false;
    function run() {
      if (done) return; var r = document.getElementById('root'); if (!r) return;
      var el = r.firstElementChild; while (el && el.tagName === 'STYLE') el = el.nextElementSibling;
      if (!el) return; var cs = getComputedStyle(el);
      if (light(cs)) { el.style.setProperty('background', 'transparent', 'important'); }
      done = true;
    }
    var t = setInterval(function () { run(); if (done) clearInterval(t); }, 60);
    setTimeout(function () { clearInterval(t); }, 8000);
  };

  function page(code, id, compiled, clear) {
    var map = { imports: { 'react': REACT, 'react/': REACT + '/', 'react-dom': DOM, 'react-dom/': DOM + '/' } };
    var js = JSON.stringify(code).replace(/</g, '\\u003c');
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<script type="importmap">' + JSON.stringify(map) + '<\/script>' +
      '<script src="' + TW + '"><\/script>' + (compiled ? '' : '<script src="' + BABEL + '"><\/script>') +
      '<style>html,body{margin:0;background:transparent}body{font-family:"Noto Sans KR",system-ui,-apple-system,sans-serif;color:#1d2033;-webkit-text-size-adjust:100%}' +
      '.lm-e{margin:0;padding:14px 16px;border-radius:12px;background:#fbe9ec;color:#9D3645;font:600 13px/1.6 ui-monospace,monospace;white-space:pre-wrap;word-break:break-all}</style>' +
      '</head><body><div id="root"></div>' + (clear ? '<script>(' + CLEAR.toString() + ')()<\/script>' : '') + '<script>var ID=' + JSON.stringify(id) + ',COMPILED=' + (compiled ? 'true' : 'false') + ',CODE=' + js + ',COMPILE=' + (compiled ? 'null' : compile.toString()) + ';(' + RUN.toString() + ')()<\/script></body></html>';
  }

  addEventListener('message', function (e) {
    var d = e.data, f = d && d.lmjsx && frames[d.lmjsx];
    if (f && e.source === f.contentWindow && d.h > 0) f.style.height = d.h + 'px';
  });

  window.LMJSX = {
    compile: compile,
    mount: function (el, code, opt) {
      var old = el.querySelector('iframe.lmjsx'); if (old && old.dataset.id) delete frames[old.dataset.id];
      el.innerHTML = '';
      if (!String(code || '').trim()) return null;
      var id = 'j' + (++seq), f = document.createElement('iframe');
      f.className = 'lmjsx'; f.dataset.id = id; f.title = '상태창';
      f.setAttribute('sandbox', 'allow-scripts allow-popups allow-forms');
      f.style.cssText = 'display:block;width:100%;height:160px;border:0;background:transparent';
      frames[id] = f; f.srcdoc = page(code, id, !!(opt && opt.compiled), !!(opt && opt.clearBg)); el.appendChild(f);
      return f;
    }
  };
})();
