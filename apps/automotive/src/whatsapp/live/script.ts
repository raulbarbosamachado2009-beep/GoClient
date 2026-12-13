/**
 * Ponte com o WhatsApp Web de verdade (janela escondida). O GoClient mostra o próprio desenho
 * do WhatsApp (o mesmo do simulado) e este script, posto dentro do WhatsApp Web:
 *
 * - LÊ a página: o QR code (antes do vínculo), a lista de conversas e as mensagens da conversa
 *   aberta, e manda ao app só quando algo muda (`wa-qr`, `wa-list`, `wa-chat`);
 * - FAZ o que a pessoa tocou no app (`window.__gcCmd`): abrir conversa, enviar, responder,
 *   reagir, encaminhar, editar, apagar, gravar áudio, tocar áudio e o menu da conversa.
 *   Tudo começa num toque da pessoa no app: nada é enviado sozinho (risco de banimento).
 *
 * O WhatsApp Web muda de vez em quando; por isso a leitura usa marcas estáveis da página
 * (`#pane-side`, `#main`, `data-id`, `data-pre-plain-text`, `data-icon`, rótulos em pt-BR e
 * em inglês) e cada comando tenta mais de um caminho. Se algo não for encontrado, o comando
 * responde `ok: false` e o app oferece abrir o WhatsApp Web original.
 *
 * Escrito em JavaScript antigo (roda como está na WebView) e como String.raw: sem crases nem
 * cifrão-chave aqui dentro.
 */
export const WHATSAPP_LIVE_SCRIPT = String.raw`
(function () {
  if (window.__gcLive) return;
  window.__gcLive = true;
  var post = function (m) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify(m)); } catch (e) {}
  };
  var $ = function (s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } };
  var $$ = function (s, r) {
    try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; }
  };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var waitFor = function (fn, ms) {
    var end = Date.now() + (ms || 2500);
    return new Promise(function (done) {
      (function tick() {
        var v = null;
        try { v = fn(); } catch (e) {}
        if (v) return done(v);
        if (Date.now() > end) return done(null);
        setTimeout(tick, 80);
      })();
    });
  };
  var fire = function (el) {
    if (!el) return false;
    var o = { bubbles: true, cancelable: true, view: window };
    ['pointerover', 'mouseover', 'pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(function (t) {
      try {
        el.dispatchEvent(t.indexOf('pointer') === 0 && window.PointerEvent ? new PointerEvent(t, o) : new MouseEvent(t, o));
      } catch (e) {}
    });
    return true;
  };
  var hover = function (el) {
    if (!el) return;
    var o = { bubbles: true, cancelable: true, view: window };
    ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove'].forEach(function (t) {
      try { el.dispatchEvent(new MouseEvent(t, o)); } catch (e) {}
    });
  };
  var press = function (el, key) {
    if (!el) return;
    var code = key === 'Enter' ? 13 : key === 'Escape' ? 27 : 0;
    ['keydown', 'keypress', 'keyup'].forEach(function (t) {
      try {
        el.dispatchEvent(new KeyboardEvent(t, { key: key, code: key, keyCode: code, which: code, bubbles: true, cancelable: true }));
      } catch (e) {}
    });
  };
  var up = function (el) {
    return el ? (el.closest('button,[role="button"],li,[role="menuitem"],[role="option"],[role="gridcell"]') || el) : null;
  };
  var txt = function (el) { return el ? ((el.innerText || el.textContent || '') + '').trim() : ''; };
  // Texto com os emojis (o WhatsApp Web desenha emoji como imagem com alt).
  var textOf = function (el) {
    if (!el) return '';
    var out = '';
    (function walk(n) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) out += c.nodeValue;
        else if (c.nodeType === 1) {
          if (c.tagName === 'IMG') out += c.getAttribute('alt') || '';
          else if (c.tagName === 'BR') out += '\n';
          else walk(c);
        }
      }
    })(el);
    return out.trim();
  };
  var icon = function (names, root) {
    for (var i = 0; i < names.length; i++) {
      var e = $('[data-icon="' + names[i] + '"]', root);
      if (e) return up(e);
    }
    return null;
  };
  var label = function (re, root) {
    var els = $$('[aria-label]', root);
    for (var i = 0; i < els.length; i++) if (re.test(els[i].getAttribute('aria-label') || '')) return up(els[i]);
    return null;
  };
  // Item de menu/diálogo pelo texto (pt-BR e inglês).
  var item = function (re, root) {
    var els = $$('li, [role="menuitem"], [role="option"], [role="button"], button', root);
    for (var i = 0; i < els.length; i++) {
      var t = txt(els[i]);
      if (t && t.length < 60 && re.test(t)) return els[i];
    }
    return null;
  };
  var insert = function (box, text, replace) {
    if (!box) return false;
    box.focus();
    if (replace) {
      try { document.execCommand('selectAll', false, null); } catch (e) {}
      try { document.execCommand('delete', false, null); } catch (e) {}
    }
    try { return document.execCommand('insertText', false, text); } catch (e) { return false; }
  };

  /* ------------ Leitura ------------ */
  var TIME = /^(\d{1,2}:\d{2}|ontem|yesterday|hoje|today|segunda|ter[cç]a|quarta|quinta|sexta|s[aá]bado|domingo|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{1,2}\/\d{1,2}\/\d{2,4})(-feira)?$/i;
  var CLOCK = /^\d{1,2}:\d{2}$/;
  var leafMatch = function (root, re, last) {
    var els = $$('span, div', root), hit = '';
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.children.length) continue;
      var t = txt(e);
      if (re.test(t)) { hit = t; if (!last) break; }
    }
    return hit;
  };
  var rows = function () {
    var side = $('#pane-side');
    if (!side) return [];
    var r = $$('[role="listitem"]', side);
    if (!r.length) r = $$('[role="row"]', side);
    return r
      .map(function (e) { return { e: e, y: e.getBoundingClientRect().top }; })
      .sort(function (a, b) { return a.y - b.y; })
      .map(function (x) { return x.e; });
  };
  var nameOf = function (row) {
    var t = $('span[title]', row);
    return t ? t.getAttribute('title') : '';
  };
  var readList = function () {
    var out = [];
    rows().forEach(function (row) {
      var titles = $$('span[title]', row);
      if (!titles.length) return;
      var name = titles[0].getAttribute('title');
      var preview = titles.length > 1 ? titles[titles.length - 1].getAttribute('title') : '';
      var unread = 0;
      var u = $('[aria-label*="não lida"], [aria-label*="nao lida"], [aria-label*="unread"]', row);
      if (u) { var n = parseInt(txt(u), 10); unread = isNaN(n) ? 1 : n; }
      var img = $('img', row);
      var kind = $('[data-icon*="ptt"], [data-icon*="audio"], [data-icon*="mic"]', row) ? 'audio'
        : $('[data-icon*="image"], [data-icon*="camera"], [data-icon*="photo"]', row) ? 'photo'
        : $('[data-icon*="document"]', row) ? 'doc' : '';
      out.push({
        name: name,
        preview: preview,
        time: leafMatch(row, TIME),
        unread: unread,
        photo: img && /^https?:/.test(img.src) ? img.src : '',
        out: !!$('[data-icon*="check"]', row),
        group: !!$('[data-icon*="group"]', row),
        kind: kind,
      });
    });
    return out;
  };
  var thumbs = {};
  var thumb = function (id, img) {
    if (thumbs[id]) return thumbs[id];
    try {
      if (!img.complete || !img.naturalWidth) return '';
      var k = Math.min(1, 240 / Math.max(img.naturalWidth, img.naturalHeight));
      var c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      thumbs[id] = c.toDataURL('image/jpeg', 0.6);
      return thumbs[id];
    } catch (e) { return ''; }
  };
  var dayOf = function (date) {
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec((date || '').trim());
    if (!m) return date || '';
    var d = new Date(+(m[3].length === 2 ? '20' + m[3] : m[3]), +m[2] - 1, +m[1]);
    var t = new Date(); t.setHours(0, 0, 0, 0);
    var diff = Math.round((t - d) / 86400000);
    return diff === 0 ? 'Hoje' : diff === 1 ? 'Ontem' : date;
  };
  var quoteOf = function (node) {
    var q = $('.quoted-mention', node);
    if (!q) return null;
    var box = q.closest('[role="button"]') || q.parentElement;
    var from = '';
    var names = $$('span[dir="auto"]', box);
    for (var i = 0; i < names.length; i++) if (!names[i].contains(q) && !q.contains(names[i]) && txt(names[i])) { from = txt(names[i]); break; }
    return { box: box, from: from || '', text: textOf(q) };
  };
  var msgNodes = function (main) {
    var all = $$('[data-id]', main).filter(function (e) {
      return e.classList.contains('message-in') || e.classList.contains('message-out') || $('.message-in, .message-out', e);
    });
    return all.filter(function (e) {
      for (var p = e.parentElement; p && p !== main; p = p.parentElement) if (p.hasAttribute('data-id') && all.indexOf(p) >= 0) return false;
      return true;
    });
  };
  var readChat = function () {
    var main = $('#main');
    if (!main) return null;
    var head = $('header', main);
    var title = '';
    var sub = '';
    if (head) {
      var spans = $$('span[dir="auto"], span[title]', head).filter(function (s) { return txt(s); });
      title = spans.length ? txt(spans[0]) : '';
      var t2 = $$('span[title]', head).filter(function (s) { return s.getAttribute('title') !== title; });
      sub = t2.length ? t2[0].getAttribute('title') : '';
    }
    var lastDay = 'Hoje';
    var msgs = msgNodes(main).map(function (e) {
      var id = e.getAttribute('data-id');
      var out = /^true_/.test(id) || !!$('.message-out', e) || e.classList.contains('message-out');
      var pre = $('[data-pre-plain-text]', e);
      var meta = pre ? pre.getAttribute('data-pre-plain-text') : '';
      var m = /^\[(\d{1,2}:\d{2})(?::\d{2})?,\s*([^\]]+)\]\s*([\s\S]*?):\s*$/.exec(meta || '');
      var q = quoteOf(e);
      var texts = $$('span.selectable-text', e).filter(function (s) { return !q || !q.box.contains(s); });
      var text = texts.length ? textOf(texts[texts.length - 1]) : '';
      var day = m ? dayOf(m[2]) : lastDay;
      lastDay = day;
      var kind = '';
      var extra = '';
      if ($('[data-icon*="audio-play"], [data-icon*="ptt"], [data-icon*="audio-pause"]', e) || label(/mensagem de voz|voice message|reproduzir|play audio/i, e)) {
        kind = 'audio';
        text = leafMatch(e, /^\d{1,2}:\d{2}$/) || '0:00';
      } else if ($('[data-icon*="recalled"]', e)) {
        text = out ? 'Você apagou esta mensagem' : 'Esta mensagem foi apagada';
      } else {
        var imgs = $$('img', e).filter(function (i) { return (!q || !q.box.contains(i)) && /^blob:|^data:/.test(i.src) && i.naturalWidth > 60; });
        if (imgs.length) { kind = 'photo'; extra = thumb(id, imgs[0]); }
        else if ($('[data-icon*="document"], [data-icon*="doc-"]', e)) {
          kind = 'doc';
          text = text || leafMatch(e, /\.[a-z0-9]{2,4}$/i) || 'Documento';
        }
      }
      var reactions = [];
      var rb = label(/rea[cç][aã]o|reaction/i, e);
      if (rb && (!q || !q.box.contains(rb))) $$('img[alt]', rb).forEach(function (i) { reactions.push(i.getAttribute('alt')); });
      var st = '';
      if (out) {
        var s = $('[data-icon*="check"], [data-icon*="msg-time"], [data-icon*="status-time"]', e);
        var al = s ? ((s.getAttribute('aria-label') || '') + ' ' + (s.getAttribute('data-icon') || '')) : '';
        st = /lida|read/i.test(al) ? 'read' : /entregue|delivered|dblcheck/i.test(al) ? 'delivered' : /time|pendente|pending/i.test(al) ? 'sending' : 'sent';
      }
      return {
        id: id,
        out: out,
        text: text,
        time: m ? m[1] : leafMatch(e, CLOCK, true),
        day: day,
        from: !out && m ? m[3] : '',
        kind: kind,
        image: extra,
        quote: q ? { from: q.from, text: q.text } : null,
        reactions: reactions,
        edited: !!leafMatch(e, /^(editada|edited)$/i),
        status: st,
      };
    });
    return { title: title, sub: sub, messages: msgs };
  };
  var qr = function () {
    var c = $('canvas[aria-label]') || $('[data-ref] canvas') || $('canvas');
    if (!c) return '';
    try { return c.toDataURL('image/png'); } catch (e) { return ''; }
  };

  var last = { logged: null, qr: '', list: '', chat: '' };
  var active = true;
  var tick = 0;
  window.__gcLiveActive = function (on) { active = !!on; if (on) { last.chat = ''; } };
  var scan = function () {
    var logged = !!$('#pane-side');
    if (logged !== last.logged) { last.logged = logged; post({ type: 'wa-state', logged: logged }); }
    if (!logged) {
      var code = qr();
      if (code !== last.qr) { last.qr = code; post({ type: 'wa-qr', data: code }); }
      return;
    }
    // Fora da aba WhatsApp: só a lista, a cada ~2 s (para o aviso de mensagem nova no alto
    // da tela); as mensagens da conversa aberta não são lidas.
    tick += 1;
    if (!active && tick % 3) return;
    var list = readList();
    var l = JSON.stringify(list);
    if (l !== last.list) { last.list = l; post({ type: 'wa-list', chats: list }); }
    if (!active) return;
    var chat = readChat();
    var c = JSON.stringify(chat);
    if (c !== last.chat) { last.chat = c; post({ type: 'wa-chat', chat: chat }); }
  };
  setInterval(scan, 700);
  setTimeout(scan, 200);

  /* ------------ Comandos ------------ */
  var main = function () { return $('#main'); };
  var composer = function () {
    var f = $('#main footer');
    return f ? ($('[contenteditable="true"][role="textbox"]', f) || $('[contenteditable="true"]', f)) : null;
  };
  var sendButton = function (root) {
    return icon(['send', 'wds-ic-send-filled'], root) || label(/^(enviar|send)$/i, root);
  };
  var currentTitle = function () { var c = readChat(); return c ? c.title : ''; };
  var openChat = async function (name) {
    if (currentTitle() === name) return true;
    var row = rows().filter(function (r) { return nameOf(r) === name; })[0];
    if (!row) {
      var box = $('#side [contenteditable="true"]') || $('#side input');
      if (!box) return false;
      if (box.tagName === 'INPUT') { box.focus(); box.value = name; box.dispatchEvent(new Event('input', { bubbles: true })); }
      else insert(box, name, true);
      row = await waitFor(function () { return rows().filter(function (r) { return nameOf(r) === name; })[0]; }, 3000);
    }
    if (!row) return false;
    fire($('[role="gridcell"]', row) || row);
    var ok = await waitFor(function () { return currentTitle() === name; }, 4000);
    var search = $('#side [contenteditable="true"]');
    if (search && txt(search)) insert(search, '', true);
    scan();
    return !!ok;
  };
  var bubble = function (id) {
    var e = $('[data-id="' + id.replace(/"/g, '') + '"]', main());
    return e;
  };
  var messageMenu = async function (id) {
    var e = bubble(id);
    if (!e) return null;
    try { e.scrollIntoView({ block: 'center' }); } catch (x) {}
    var b = $('.message-in, .message-out', e) || e;
    hover(b);
    hover($('[data-pre-plain-text]', e) || b);
    var opener = await waitFor(function () {
      return icon(['down-context', 'ic-chevron-down-menu', 'chevron-down'], e) || label(/menu de contexto|context menu|mais op[cç][oõ]es|more options/i, e);
    }, 1500);
    if (!opener) return null;
    fire(opener);
    return await waitFor(function () { return $('[role="application"] ul') || $('[role="menu"]') || $('ul[role="list"]'); }, 1500);
  };
  var menuPick = async function (id, re) {
    var menu = await messageMenu(id);
    if (!menu) return false;
    var it = item(re, menu.closest('[role="application"]') || document);
    if (!it) { press(document.activeElement || document.body, 'Escape'); return false; }
    fire(it);
    return true;
  };
  var REPLY = /^(responder|reply)$/i;
  var dialog = function () { return $('[role="dialog"]') || $('[data-animate-modal-popup="true"]'); };
  var cmds = {
    open: function (c) { return openChat(c.name); },
    send: async function (c) {
      if (c.replyTo && !(await menuPick(c.replyTo, REPLY))) return false;
      var box = await waitFor(composer, 1500);
      if (!box) return false;
      insert(box, c.text, true);
      await sleep(80);
      var btn = await waitFor(function () { return sendButton($('#main footer')); }, 1200);
      if (btn) fire(btn); else press(box, 'Enter');
      return true;
    },
    react: async function (c) {
      if (!(await menuPick(c.id, /^(reagir|react)$/i))) return false;
      var pick = await waitFor(function () {
        var imgs = $$('img[alt]');
        for (var i = 0; i < imgs.length; i++) if (imgs[i].getAttribute('alt') === c.emoji && imgs[i].closest('[role="button"], button, [role="application"], [role="dialog"]')) return up(imgs[i]);
        var els = $$('[role="button"], button');
        for (var j = 0; j < els.length; j++) if (txt(els[j]) === c.emoji) return els[j];
        return null;
      }, 1500);
      if (!pick) return false;
      fire(pick);
      return true;
    },
    delete: async function (c) {
      if (!(await menuPick(c.id, /^(apagar|delete)$/i))) return false;
      var d = await waitFor(dialog, 1500);
      if (!d) return false;
      var b = item(c.everyone ? /para todos|for everyone/i : /para mim|for me/i, d) || item(/^(apagar|delete)/i, d);
      if (!b) return false;
      fire(b);
      var ok = await waitFor(function () { var d2 = dialog(); return d2 && item(/^(ok|entendi|got it)$/i, d2); }, 900);
      if (ok) fire(ok);
      return true;
    },
    edit: async function (c) {
      if (!(await menuPick(c.id, /^(editar|edit)$/i))) return false;
      var box = await waitFor(function () { var d = dialog(); return d && $('[contenteditable="true"]', d); }, 1500);
      if (!box) return false;
      insert(box, c.text, true);
      await sleep(80);
      var d = dialog();
      var b = icon(['checkmark', 'checkmark-medium', 'send'], d) || label(/salvar|save|enviar|send/i, d);
      if (b) fire(b); else press(box, 'Enter');
      return true;
    },
    forward: async function (c) {
      if (!(await menuPick(c.id, /^(encaminhar|forward)$/i))) return false;
      var fw = await waitFor(function () { return icon(['forward', 'forward-refreshed'], $('#main footer') || main()) || label(/^(encaminhar|forward)/i, $('#main footer') || main()); }, 1500);
      if (!fw) return false;
      fire(fw);
      var d = await waitFor(dialog, 1500);
      if (!d) return false;
      for (var i = 0; i < c.to.length; i++) {
        var name = c.to[i];
        var box = $('[contenteditable="true"]', d) || $('input', d);
        if (box) {
          if (box.tagName === 'INPUT') { box.focus(); box.value = name; box.dispatchEvent(new Event('input', { bubbles: true })); }
          else insert(box, name, true);
        }
        var hit = await waitFor(function () {
          var ts = $$('span[title]', dialog());
          for (var k = 0; k < ts.length; k++) if (ts[k].getAttribute('title') === name) return up(ts[k]);
          return null;
        }, 2000);
        if (hit) fire(hit);
      }
      await sleep(150);
      var s = await waitFor(function () { return sendButton(dialog()); }, 1500);
      if (!s) return false;
      fire(s);
      return true;
    },
    stickers: async function () {
      var f = $('#main footer');
      var open = icon(['expressions', 'emoji-panel', 'sticker', 'sticker-panel', 'wds-ic-sticker'], f) || label(/emoji|figurinha|sticker|gif/i, f);
      if (!open) return false;
      fire(open);
      var tab = await waitFor(function () { return label(/^(figurinhas?|stickers?)$/i, f) || label(/figurinha|sticker/i, $('#main footer') || document); }, 1500);
      if (tab) { fire(tab); await sleep(500); }
      // Raiz do painel: o menor elemento que contém as figurinhas visíveis.
      var imgs = function () {
        return $$('img', $('#main footer') ? $('#main footer').parentElement : document).filter(function (i) {
          var src = i.getAttribute('src') || '';
          var r = i.getBoundingClientRect();
          return (src.indexOf('blob:') === 0 || src.indexOf('data:') === 0) && r.width >= 40 && r.height >= 40 && r.width <= 160 && !i.closest('[data-id]');
        });
      };
      var found = await waitFor(function () { var l = imgs(); return l.length ? l : null; }, 2500);
      if (!found) return false;
      var thumb = function (img) {
        try {
          var c = document.createElement('canvas');
          c.width = 96; c.height = 96;
          var g = c.getContext('2d');
          var k = Math.min(96 / img.naturalWidth, 96 / img.naturalHeight);
          var w = img.naturalWidth * k, h = img.naturalHeight * k;
          g.drawImage(img, (96 - w) / 2, (96 - h) / 2, w, h);
          return c.toDataURL('image/webp', 0.8);
        } catch (e) { return ''; }
      };
      var read = function () {
        var out = [];
        imgs().slice(0, 60).forEach(function (img, n) {
          var id = 'st' + Date.now() + '_' + n;
          img.setAttribute('data-gc-st', id);
          var uri = thumb(img);
          if (uri) out.push({ id: id, uri: uri });
        });
        return out;
      };
      var data = { recent: [], favorites: [], packs: [] };
      var grab = async function (re, key, title) {
        var b = label(re, $('#main footer') ? $('#main footer').parentElement : document);
        if (!b) return;
        fire(b);
        await sleep(450);
        var list = read();
        if (key === 'packs') data.packs.push({ id: 'pk' + data.packs.length, title: title, items: list });
        else data[key] = list;
      };
      await grab(/recentes|recent/i, 'recent');
      await grab(/favorit|starred/i, 'favorites');
      // O que está na tela agora (a primeira aba do painel) vira o pacote "Figurinhas".
      if (!data.recent.length && !data.favorites.length) data.packs.push({ id: 'pk0', title: 'Figurinhas', items: read() });
      post({ type: 'wa-stickers', data: data });
      return true;
    },
    sendSticker: async function (c) {
      var img = $('[data-gc-st="' + String(c.id).replace(/"/g, '') + '"]');
      if (!img) return false;
      fire(up(img));
      await sleep(300);
      return true;
    },
    voiceStart: async function () {
      var f = $('#main footer');
      var b = icon(['ptt', 'mic-outlined', 'ptt-outline', 'wds-ic-mic'], f) || label(/mensagem de voz|voice message|gravar|record/i, f);
      if (!b) return false;
      fire(b);
      return true;
    },
    voiceCancel: async function () {
      var f = $('#main footer');
      var b = icon(['delete', 'trash', 'wds-ic-delete'], f) || label(/apagar|descartar|cancelar|delete|cancel/i, f);
      if (!b) return false;
      fire(b);
      return true;
    },
    voiceSend: async function () {
      var b = sendButton($('#main footer'));
      if (!b) return false;
      fire(b);
      return true;
    },
    play: async function (c) {
      var e = bubble(c.id);
      if (!e) return false;
      var b = icon(['audio-play', 'audio-pause', 'ptt-play', 'ptt-pause'], e) || label(/reproduzir|pausar|play|pause/i, e);
      if (!b) return false;
      fire(b);
      return true;
    },
    chatAction: async function (c) {
      var head = $('#main header');
      var b = icon(['menu', 'kebab-menu', 'more-refreshed'], head) || label(/mais op[cç][oõ]es|more options|menu/i, head);
      if (!b) return false;
      fire(b);
      var re = c.kind === 'clear' ? /limpar conversa|clear chat/i
        : c.kind === 'delete' ? /apagar conversa|delete chat/i
        : c.kind === 'unblock' ? /desbloquear|unblock/i : /^(bloquear|block)/i;
      var it = await waitFor(function () { return item(re, $('[role="application"]') || document); }, 1500);
      if (!it) return false;
      fire(it);
      var d = await waitFor(dialog, 1500);
      if (!d) return true;
      var ok = item(re, d) || item(/^(ok|confirmar|confirm)$/i, d);
      if (ok) fire(ok);
      return true;
    },
  };
  window.__gcCmd = function (c) {
    var fn = cmds[c.cmd];
    if (!fn) return post({ type: 'wa-done', seq: c.seq, ok: false });
    Promise.resolve()
      .then(function () { return fn(c); })
      .then(function (ok) { setTimeout(scan, 150); post({ type: 'wa-done', seq: c.seq, ok: !!ok }); },
        function (e) { post({ type: 'wa-done', seq: c.seq, ok: false, err: String(e) }); });
  };
})();
true;
`;
