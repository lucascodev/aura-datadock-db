const NOTICE_MS = 4000;

let clearTimer: number | undefined;

export function showNotice(app: HTMLElement, text: string): void {
  const notice = app.querySelector<HTMLElement>('.result-notice');
  if (!notice) {
    return;
  }
  notice.textContent = text;
  window.clearTimeout(clearTimer);
  clearTimer = window.setTimeout(() => {
    notice.textContent = '';
  }, NOTICE_MS);
}
