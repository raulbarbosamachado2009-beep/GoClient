/**
 * Script posto na página do WhatsApp Web (dentro da janela do GoClient). Ele **só observa**:
 * conta se a conta está vinculada (lista de conversas na tela), lê o número de não lidas
 * do título da aba (para a bolinha do menu) e percebe quando uma mensagem
 * nova sai na conversa aberta, para o Lucas dizer "Enviado!". As ações que a pessoa toca
 * nas telas do GoClient (enviar, responder…) ficam em `live/script.ts`; nada sai sem um
 * toque dela (automatizar o envio pode bloquear o número).
 */
export type WhatsAppMessage =
  | { type: 'wa'; logged: boolean }
  | { type: 'wa-sent' }
  /** Conversas não lidas, do título da página ("(3) WhatsApp"), para a bolinha do menu. */
  | { type: 'wa-unread'; count: number }
  /** A página abriu (`on: true`) ou fechou o microfone (gravação de áudio). */
  | { type: 'wa-mic'; on: boolean; denied?: boolean };

/**
 * Posto antes da página carregar: avisa o app quando o WhatsApp Web pede o microfone (a
 * pessoa tocou em gravar um áudio) e quando solta. O app então desliga a escuta do Lucas,
 * que segura o microfone do aparelho, e só depois entrega o pedido à página. Não grava nem
 * lê nada: o áudio continua indo só para o WhatsApp.
 */
export const WHATSAPP_MIC_SCRIPT = `
(function () {
  if (window.__gcWaMic) return;
  window.__gcWaMic = true;
  var post = function (m) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify(m)); } catch (e) {}
  };
  var md = navigator.mediaDevices;
  if (!md || !md.getUserMedia) return;
  var original = md.getUserMedia.bind(md);
  var live = 0;
  var done = function () {
    live = Math.max(0, live - 1);
    if (live === 0) post({ type: 'wa-mic', on: false });
  };
  var track = function (t) {
    var ended = false;
    var end = function () { if (!ended) { ended = true; done(); } };
    var stop = t.stop.bind(t);
    t.stop = function () { stop(); end(); };
    t.addEventListener('ended', end);
  };
  md.getUserMedia = function (c) {
    if (!c || !c.audio) return original(c);
    post({ type: 'wa-mic', on: true });
    // Dá tempo de o reconhecimento de voz do Lucas fechar o microfone.
    return new Promise(function (r) { setTimeout(r, 450); }).then(function () {
      return original(c);
    }).then(function (stream) {
      var audio = stream.getAudioTracks();
      live += audio.length;
      // Volume da gravação para a onda do GoClient (só o nível, 10 vezes por segundo).
      try {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        var ctx = new Ctx();
        var an = ctx.createAnalyser();
        an.fftSize = 512;
        ctx.createMediaStreamSource(stream).connect(an);
        var buf = new Uint8Array(512);
        var timer = setInterval(function () {
          if (live === 0) { clearInterval(timer); try { ctx.close(); } catch (e) {} return; }
          an.getByteTimeDomainData(buf);
          var sum = 0;
          for (var i = 0; i < buf.length; i++) { var v = (buf[i] - 128) / 128; sum += v * v; }
          post({ type: 'wa-level', level: Math.min(1, Math.sqrt(sum / buf.length) * 6) });
        }, 100);
      } catch (e) {}
      for (var i = 0; i < audio.length; i++) track(audio[i]);
      if (!audio.length && live === 0) post({ type: 'wa-mic', on: false });
      return stream;
    }, function (err) {
      var denied = !!err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      if (live === 0 || denied) post({ type: 'wa-mic', on: live > 0, denied: denied });
      throw err;
    });
  };
})();
true;
`;

export const WHATSAPP_SCRIPT = `
(function () {
  if (window.__gcWa) return;
  window.__gcWa = true;
  var post = function (m) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify(m)); } catch (e) {}
  };
  var lastLogged = null;
  var lastUnread = -1;
  var watching = false;
  var base = -1;
  var outgoing = function () {
    var main = document.querySelector('#main');
    return main ? main.querySelectorAll('.message-out').length : -1;
  };
  // O app avisa quando abriu uma conversa com a mensagem pronta.
  window.__gcWatchSend = function () { watching = true; base = -1; };
  setInterval(function () {
    var logged = !!document.querySelector('#side, #pane-side');
    if (logged !== lastLogged) { lastLogged = logged; post({ type: 'wa', logged: logged }); }
    var t = /^\\((\\d+)\\)/.exec(document.title || '');
    var unread = t ? parseInt(t[1], 10) : 0;
    if (unread !== lastUnread) { lastUnread = unread; post({ type: 'wa-unread', count: unread }); }
    if (!watching) return;
    var n = outgoing();
    if (n < 0) return;
    if (base < 0) { base = n; return; }
    if (n > base) { watching = false; post({ type: 'wa-sent' }); }
  }, 800);
})();
true;
`;
