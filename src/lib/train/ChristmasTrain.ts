import locomotiveUrl from '../../assets/christmas-1225.svg?url';
import {createChristmasScene} from './ChristmasScene';
import {reducedMotion} from './MotionPreference';
import {createScrollMotion} from './TrainAnimator';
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

  function draw() {
    host.dataset.trainX = scene.draw(elapsed).toFixed(2);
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
    const phase = trainPhase(visible, document.hidden, reducedMotion(media), disposed);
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
    draw();
  });
  intersection.observe(host);
  resize.observe(host);
  media.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  update();

  return () => {
    disposed = true;
    update();
    intersection.disconnect();
    resize.disconnect();
    media.removeEventListener('change', update);
    document.removeEventListener('visibilitychange', update);
    motion.dispose();
    canvas.remove();
  };
}
