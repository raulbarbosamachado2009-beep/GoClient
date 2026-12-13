import { type ComponentRef, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { IS_APP } from '../../platform';
import { ENGINE_JS } from '../vendor/engine.generated';
import { packDir } from './pack';

/**
 * Página invisível que roda o motor do mapa sem internet (`engine-core.ts`): rotas e o índice
 * da busca. Ela só existe enquanto há trabalho (e mais 90 s, para a próxima rota sair na
 * hora); o cálculo roda no motor JavaScript da WebView, fora da linha do app, então a tela
 * não trava enquanto a rota é calculada.
 */
const IDLE_MS = 90_000;
const TIMEOUT_MS = 120_000;

type Pending = {
  resolve: (v: unknown) => void;
  reject: (e: Error) => void;
  progress?: (done: number, total: number) => void;
  timer: ReturnType<typeof setTimeout>;
};
const pending = new Map<number, Pending>();
let nextId = 1;
let send: ((js: string) => void) | null = null;
let ready = false;
const queue: string[] = [];
let mounted = false;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function setMounted(v: boolean) {
  if (mounted === v) return;
  mounted = v;
  for (const l of listeners) l();
}
function touch() {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = null;
  setMounted(true);
}
function maybeIdle() {
  if (pending.size || idleTimer) return;
  idleTimer = setTimeout(() => {
    idleTimer = null;
    if (!pending.size) setMounted(false);
  }, IDLE_MS);
}
function flush() {
  if (!ready || !send) return;
  while (queue.length) send(queue.shift() as string);
}

/** Pede um trabalho ao motor. `progress` recebe o andamento (índice da busca). */
export function engineCall<T>(
  type: 'route' | 'index',
  payload: object,
  progress?: (done: number, total: number) => void,
): Promise<T> {
  if (!IS_APP) return Promise.reject(new Error('Só no app instalado'));
  touch();
  const id = nextId++;
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => {
        pending.delete(id);
        reject(new Error('O cálculo sem internet demorou demais'));
        maybeIdle();
      },
      type === 'index' ? TIMEOUT_MS * 10 : TIMEOUT_MS,
    );
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject, progress, timer });
    queue.push(
      `window.__gcEngine && window.__gcEngine(${JSON.stringify({ id, type, ...payload })});true;`,
    );
    flush();
  });
}

function pageHtml(dir: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body><script>
${ENGINE_JS}
var DIR = ${JSON.stringify(dir)};
function post(m) { try { window.ReactNativeWebView.postMessage(JSON.stringify(m)); } catch (e) {} }
function readFile(path) {
  return new Promise(function (res) {
    var x = new XMLHttpRequest();
    x.open('GET', path, true);
    x.responseType = 'arraybuffer';
    x.onload = function () { res(x.response && x.response.byteLength ? new Uint8Array(x.response) : null); };
    x.onerror = function () { res(null); };
    try { x.send(); } catch (e) { res(null); }
  });
}
async function gunzip(u8) {
  if (u8[0] !== 0x1f || u8[1] !== 0x8b) return u8;
  var s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
function tilePath(z, x, y) { return DIR + 't/' + z + '-' + x + '-' + y + '.pbf'; }
var cache = new Map();
async function roads(x, y) {
  var key = x + '/' + y;
  if (cache.has(key)) { var v = cache.get(key); cache.delete(key); cache.set(key, v); return v; }
  var raw = await readFile(tilePath(Z, x, y));
  var r = null;
  if (raw) { try { r = tileRoads(decodeMvt(await gunzip(raw), ['transportation', 'transportation_name']), x, y); } catch (e) { r = null; } }
  cache.set(key, r);
  // Guarda até ~1500 blocos lidos (as próximas rotas da região saem mais rápido).
  while (cache.size > 1500) cache.delete(cache.keys().next().value);
  return r;
}
async function load(list) {
  var out = [];
  for (var i = 0; i < list.length; i += 24) {
    var part = await Promise.all(list.slice(i, i + 24).map(function (t) { return roads(t[0], t[1]); }));
    for (var k = 0; k < part.length; k++) if (part[k]) out.push(part[k]);
  }
  return out;
}
async function route(m) {
  // Corredor em volta da linha reta; se não achar caminho, alarga.
  var widths = [3, 8, 20];
  for (var w = 0; w < widths.length; w++) {
    var list = corridorTiles(m.points, widths[w]);
    if (list.length > 3000) list = list.slice(0, 3000);
    var tiles = await load(list);
    if (!tiles.length) return null;
    var r = routeThrough(m.points, tiles);
    if (r) return r;
  }
  return null;
}
async function index(m) {
  var b = new IndexBuilder();
  for (var i = 0; i < m.tiles.length; i++) {
    var t = m.tiles[i];
    var raw = await readFile(tilePath(Z, t[0], t[1]));
    if (raw) { try { b.add(decodeMvt(await gunzip(raw), ['transportation_name', 'poi', 'place']), t[0], t[1]); } catch (e) {} }
    if (i % 50 === 0) post({ id: m.id, type: 'progress', done: i, total: m.tiles.length });
  }
  return b.finish();
}
window.__gcEngine = function (m) {
  (m.type === 'route' ? route(m) : index(m))
    .then(function (result) { post({ id: m.id, type: 'result', ok: true, result: result }); })
    .catch(function (e) { post({ id: m.id, type: 'result', ok: false, error: String(e && e.message || e) }); });
};
post({ type: 'ready' });
</script></body></html>`;
}

/** Monta a página do motor quando há trabalho (no layout principal, só no app Android). */
export function OfflineEngineHost() {
  const on = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => mounted,
  );
  if (!IS_APP || !on) return null;
  return <Engine />;
}

function Engine() {
  const web = useRef<ComponentRef<typeof WebView>>(null);
  const [gen, setGen] = useState(0);
  const dir = packDir();
  useEffect(() => {
    send = (js) => web.current?.injectJavaScript(js);
    return () => {
      send = null;
      ready = false;
    };
  }, []);
  return (
    <View pointerEvents="none" style={styles.hidden}>
      <WebView
        key={gen}
        ref={web}
        source={{ html: pageHtml(dir), baseUrl: dir }}
        originWhitelist={['*']}
        javaScriptEnabled
        allowFileAccess
        allowFileAccessFromFileURLs
        allowUniversalAccessFromFileURLs
        allowingReadAccessToURL={dir}
        onRenderProcessGone={() => {
          ready = false;
          setGen((g) => g + 1);
        }}
        onMessage={(e) => {
          try {
            const m = JSON.parse(e.nativeEvent.data) as {
              type: string;
              id?: number;
              ok?: boolean;
              result?: unknown;
              error?: string;
              done?: number;
              total?: number;
            };
            if (m.type === 'ready') {
              ready = true;
              flush();
              return;
            }
            const p = m.id != null ? pending.get(m.id) : undefined;
            if (!p) return;
            if (m.type === 'progress') {
              p.progress?.(m.done ?? 0, m.total ?? 0);
              return;
            }
            clearTimeout(p.timer);
            pending.delete(m.id as number);
            if (m.ok) p.resolve(m.result);
            else p.reject(new Error(m.error ?? 'Falha no cálculo sem internet'));
            maybeIdle();
          } catch {}
        }}
        style={styles.web}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', left: -10, top: -10, width: 1, height: 1, opacity: 0 },
  web: { width: 1, height: 1 },
});
