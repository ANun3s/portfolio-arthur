// Relógio local de Belo Horizonte no rodapé.
export function initClock(timeZone) {
  const time = document.querySelector('[data-clock-time]');
  const date = document.querySelector('[data-clock-date]');
  if (!time || !date) return;
  const timeFmt = new Intl.DateTimeFormat('pt-BR', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateFmt = new Intl.DateTimeFormat('pt-BR', { timeZone, weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  const tick = () => {
    const now = new Date();
    time.textContent = timeFmt.format(now);
    date.textContent = dateFmt.format(now);
  };
  tick();
  setInterval(tick, 1000);
}
