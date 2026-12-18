import locomotiveUrl from '../../assets/christmas-1225.svg?url';
import {createChristmasScene} from './ChristmasScene';
import {reducedMotion} from './MotionPreference';
import '../../styles/christmas-wish.css';
import {CYCLE_SECONDS, createScrollMotion} from './TrainAnimator';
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
  let elapsed = reducedMotion(media) ? 5.65 : 4.94;
  let width = Math.max(1, host.clientWidth);
  let margin = scene.resize(width);
  let visible = false;
  let disposed = false;
  let lastFrame = 0;
  let frame = 0;

  let closeWish: (() => void) | undefined;
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'wish-trigger';
  trigger.title = document.documentElement.lang.startsWith('zh')
    ? '点击列车，画一棵圣诞树'
    : 'Click the train to paint a Christmas tree';
  trigger.setAttribute('aria-label', trigger.title);
  trigger.setAttribute('aria-haspopup', 'dialog');
  host.after(trigger);
  trigger.onclick = async () => {
    if (disposed || closeWish || trigger.hasAttribute('aria-busy')) return;
    trigger.setAttribute('aria-busy', 'true');
    try {
      const {openWish} = await import('./ChristmasWish');
      if (disposed || !host.isConnected) return;
      const launch = elapsed;
      // Bring the same locomotive into view behind the opaque card for its return.
      const arrival = launch + CYCLE_SECONDS - (launch % CYCLE_SECONDS) + 3.15;
      closeWish = openWish(media, () => {
        const rect = canvas.getBoundingClientRect();
        const anchor = scene.starAnchor(elapsed);
        return {x: rect.left + anchor.x, y: rect.top + anchor.y};
      }, time => {
        elapsed = time < 1.16 ? launch + time * .78 : arrival + (time - 9.1) * .86;
        draw(true);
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

  function draw(sendingStar = false) {
    host.dataset.trainX = scene.draw(elapsed, sendingStar).toFixed(2);
    host.dataset.trainTime = elapsed.toFixed(2);
  }

  draw();
  target.append(canvas);
  host.dataset.renderer = 'christmas-1225';
  const motion = createScrollMotion();

  function tick(now: number) {
    if (disposed) return;
    const delta = lastFrame ? Math.min((now - lastFrame) / 1000, .1) : 0;
    lastFrame = now;
    const movement = motion.step(delta, width, margin);
    elapsed += delta * movement.multiplier;
    host.dataset.trainSpeed = movement.speed.toFixed(2);
    host.dataset.trainMultiplier = movement.multiplier.toFixed(3);
    host.dataset.trainMin = movement.min.toFixed(3);
    host.dataset.trainMax = movement.max.toFixed(3);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    lastFrame = 0;
    const phase = trainPhase(visible && !closeWish, document.hidden, reducedMotion(media), disposed);
    host.dataset.train = phase;
    if (phase === 'running') frame = requestAnimationFrame(tick);
  }

  const intersection = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    update();
  });
  const resize = new ResizeObserver(() => {
    if (disposed || !host.clientWidth || host.clientWidth === width) return;
    width = host.clientWidth;
    margin = scene.resize(width);
    draw(Boolean(closeWish));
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
    update();
    intersection.disconnect();
    resize.disconnect();
    media.removeEventListener('change', update);
    document.removeEventListener('visibilitychange', update);
    motion.dispose();
    canvas.remove();
  };
}
