const beijingOffset = 8 * 60 * 60 * 1000;
const dayLength = 24 * 60 * 60 * 1000;

export function trainCalendar(now: number) {
  const beijing = new Date(now + beijingOffset);
  const month = beijing.getUTCMonth() + 1;
  const day = beijing.getUTCDate();
  return {
    christmas: (month === 12 && day >= 10) || (month === 1 && day <= 10),
    untilMidnight: dayLength - beijing.getTime() % dayLength,
  };
}

export function watchTrainSeason(mount: (christmas: boolean) => () => void) {
  let current: boolean | undefined;
  let unmount: (() => void) | undefined;
  let timer: number;

  function refresh() {
    window.clearTimeout(timer);
    const {christmas, untilMidnight} = trainCalendar(Date.now());
    if (christmas !== current) {
      unmount?.();
      current = christmas;
      document.documentElement.dataset.season = christmas ? 'christmas' : 'regular';
      unmount = mount(christmas);
    }
    timer = window.setTimeout(refresh, untilMidnight);
  }
  function onVisible() {
    if (!document.hidden) refresh();
  }
  function stop() {
    window.clearTimeout(timer);
    unmount?.();
    unmount = undefined;
    current = undefined;
    delete document.documentElement.dataset.season;
    document.removeEventListener('visibilitychange', onVisible);
  }
  function resume() {
    document.addEventListener('visibilitychange', onVisible);
    refresh();
  }
  function dispose() {
    stop();
    window.removeEventListener('pageshow', resume);
    window.removeEventListener('pagehide', onHide);
    document.removeEventListener('astro:before-swap', dispose);
  }
  function onHide(event: PageTransitionEvent) {
    if (event.persisted) stop();
    else dispose();
  }

  window.addEventListener('pageshow', resume);
  window.addEventListener('pagehide', onHide);
  document.addEventListener('astro:before-swap', dispose);
  resume();
  return dispose;
}
