import locomotiveUrl from '../../assets/christmas-1225.svg?url';
import {createChristmasScene} from './ChristmasScene';
import {reducedMotion} from './MotionPreference';
import '../../styles/christmas-wish.css';
import type {TrainMount} from './TrainBootstrap';
import {trainPhase} from './TrainState';

export async function loadChristmasTrain(): Promise<TrainMount> {
  const locomotive = new Image();
  locomotive.src = locomotiveUrl;
  await locomotive.decode();
  return host => mountChristmasTrain(host, locomotive);
}

function mountChristmasTrain(host: HTMLElement, locomotive: HTMLImageElement) {
  const target = host.querySelector<HTMLElement>('.train-canvas')!;
  const canvas = document.createElement('canvas');
  const scene = createChristmasScene(canvas, locomotive);
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let elapsed = reducedMotion(media) ? 14 : .35;
  let width = Math.max(1, host.clientWidth);
  scene.resize(width);
  let visible = false;
  let disposed = false;
  let lastFrame = 0;
  let frame = 0;

  let closeWish: (() => void) | undefined;
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'wish-trigger';
  const label = document.documentElement.lang.startsWith('zh')
    ? '打开圣诞礼物'
    : 'Open the Christmas present';
  trigger.setAttribute('aria-label', label);
  trigger.setAttribute('aria-haspopup', 'dialog');
  host.after(trigger);
  let hover = false;
  trigger.onpointermove = event => {
    const rect = canvas.getBoundingClientRect();
    hover = event.pointerType !== 'touch' && Math.abs(event.clientX - rect.left - scene.station.star.x) < 48;
  };
  trigger.onpointerleave = () => { hover = false; };
  trigger.onclick = async () => {
    if (!scene.station.inviting || disposed || closeWish || trigger.hasAttribute('aria-busy')) return;
    trigger.setAttribute('aria-busy', 'true');
    try {
      const {openWish} = await import('./ChristmasWish');
      if (disposed || !host.isConnected) return;
      const launch = elapsed;
      hover = false;
      closeWish = openWish(media, () => {
        const rect = canvas.getBoundingClientRect();
        const anchor = scene.starAnchor();
        return {x: rect.left + anchor.x, y: rect.top + anchor.y};
      }, time => {
        elapsed = launch + time;
        // The train keeps going under the painting. The star returns to the parcel.
        draw(0, time < 1.16 ? Math.min(1,time / .29) : Math.max(0,Math.min(1,(11 - time) / .24)));
      }, () => {
        closeWish = undefined;
        if (!disposed) {
          draw();
          update();
          trigger.focus({preventScroll: true});
        }
      });
      update();
    } catch (error) {
      console.warn('Christmas card unavailable', error);
    } finally {
      trigger.removeAttribute('aria-busy');
    }
  };

  function draw(dt = 0, unwrap = 0) {
    const focus = trigger.matches(':focus-visible');
    const center = scene.draw(elapsed, dt, reducedMotion(media), hover || focus, unwrap);
    host.dataset.trainX = center.toFixed(2);
    host.dataset.trainTime = elapsed.toFixed(2);
    const state = scene.station.inviting ? 'open' : 'delivering';
    if (host.dataset.invitation !== state) {
      host.dataset.invitation = state;
      trigger.hidden = !scene.station.inviting;
    }
  }

  draw();
  target.append(canvas);
  host.dataset.renderer = 'christmas-1225';

  function tick(now: number) {
    if (disposed) return;
    const delta = lastFrame ? Math.min((now - lastFrame) / 1000, .1) : 0;
    lastFrame = now;
    elapsed += delta;
    draw(delta);
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    lastFrame = 0;
    const phase = trainPhase(visible && !closeWish, document.hidden, reducedMotion(media), disposed);
    host.dataset.train = phase;
    if (phase === 'reduced' && !closeWish) {
      elapsed = Math.max(14,elapsed);
      draw();
    }
    if (phase === 'running') frame = requestAnimationFrame(tick);
  }

  const intersection = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    update();
  });
  const resize = new ResizeObserver(() => {
    if (disposed || !host.clientWidth || host.clientWidth === width) return;
    width = host.clientWidth;
    scene.resize(width);
    draw();
  });
  intersection.observe(host);
  resize.observe(host);
  media.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  update();

  return () => {
    disposed = true;
    closeWish?.();
    trigger.remove();
    delete host.dataset.invitation;
    update();
    intersection.disconnect();
    resize.disconnect();
    media.removeEventListener('change', update);
    document.removeEventListener('visibilitychange', update);
    canvas.remove();
  };
}
