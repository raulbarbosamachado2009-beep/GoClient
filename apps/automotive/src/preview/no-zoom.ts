/**
 * Preview no navegador (iPhone): nada de zoom (pedido do usuário em 01/12/2026). O Safari do
 * iOS aproxima a página sozinho quando um campo de texto com letra menor que 16 px ganha o
 * foco, e com dois toques rápidos. Como o app é desenhado em 1600×900 (ou 720 de largura) e
 * reduzido com `zoom`, quase todo campo fica abaixo de 16 px na tela.
 *
 * - viewport sem escala (vale quando a página é a principal);
 * - `touch-action: manipulation` (sem zoom de dois toques);
 * - no toque/foco de um campo, se a letra na tela ficar menor que 16 px, ela sobe só o
 *   bastante para 16 px (vale também dentro de iframes, onde o viewport é ignorado).
 *
 * Só no navegador; devolve a função que desfaz.
 */
export function preventWebZoom(scale: () => number): () => void {
  if (typeof document === 'undefined') return () => {};
  const meta =
    document.querySelector<HTMLMetaElement>('meta[name=viewport]') ??
    document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'viewport' }));
  meta.content =
    'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
  const style = document.createElement('style');
  style.textContent =
    'html,body{touch-action:manipulation;-webkit-text-size-adjust:100%;text-size-adjust:100%}';
  document.head.appendChild(style);

  const grow = (t: EventTarget | null) => {
    const el = t as HTMLElement | null;
    if (!el || !(el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable))
      return;
    const size = Number.parseFloat(getComputedStyle(el).fontSize) || 0;
    const k = scale() || 1;
    if (size * k < 16) el.style.fontSize = `${Math.ceil((16 / k) * 10) / 10}px`;
  };
  const onEvent = (e: Event) => grow(e.target);
  document.addEventListener('touchstart', onEvent, { capture: true, passive: true });
  document.addEventListener('pointerdown', onEvent, { capture: true, passive: true });
  document.addEventListener('focusin', onEvent, true);
  return () => {
    document.removeEventListener('touchstart', onEvent, true);
    document.removeEventListener('pointerdown', onEvent, true);
    document.removeEventListener('focusin', onEvent, true);
    style.remove();
  };
}
