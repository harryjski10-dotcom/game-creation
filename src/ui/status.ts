export function createStatus() {
  const status = document.querySelector<HTMLParagraphElement>('#status');
  const error = document.querySelector<HTMLElement>('#error');
  const detail = document.querySelector<HTMLParagraphElement>('#error-detail');
  if (!status || !error || !detail) throw new Error('App shell is incomplete.');
  return {
    status(message: string) { status.textContent = message; },
    error(message: string) {
      status.textContent = 'Renderer unavailable';
      detail.textContent = message;
      error.hidden = false;
    },
  };
}
