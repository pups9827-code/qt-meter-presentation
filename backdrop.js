'use strict';

(() => {
  const atmosphere = document.querySelector('.site-atmosphere');
  const animation = atmosphere.querySelector('img');
  const practice = document.querySelector('#sql-practice');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let fadeStart;
  let fadeEnd;
  let travel;
  let animationRequested = false;
  let frame = 0;

  const clamp = value => Math.max(0, Math.min(1, value));

  function render() {
    frame = 0;
    const scroll = Math.max(0, window.scrollY);
    const progress = clamp((scroll - fadeStart) / (fadeEnd - fadeStart));
    // Ease both ends so the transition into the dark part of the page has no seam.
    const opacity = 1 - progress * progress * (3 - 2 * progress);
    const offset = reducedMotion.matches ? 0 : travel * clamp(scroll / fadeEnd);
    atmosphere.style.setProperty('--atmosphere-opacity', opacity);
    atmosphere.style.setProperty('--atmosphere-offset', `${offset}px`);

    const shouldAnimate = opacity > 0 && !document.hidden &&
      !reducedMotion.matches && !navigator.connection?.saveData;
    if (shouldAnimate === animationRequested) return;
    animationRequested = shouldAnimate;
    if (shouldAnimate) {
      animation.src = animation.dataset.src;
    } else {
      animation.classList.remove('has-animation');
      animation.removeAttribute('src');
    }
  }

  function scheduleRender() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function measure() {
    const viewport = window.innerHeight;
    const practiceStart = practice.getBoundingClientRect().top + window.scrollY;
    fadeStart = practiceStart - .12 * viewport;
    fadeEnd = practiceStart + .55 * viewport;
    travel = Math.min(88, viewport * .11);
    scheduleRender();
  }

  animation.addEventListener('load', () => {
    if (animationRequested) animation.classList.add('has-animation');
  });
  animation.addEventListener('error', () => animation.classList.remove('has-animation'));
  window.addEventListener('scroll', scheduleRender, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('pageshow', measure);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    render();
  });
  reducedMotion.addEventListener('change', scheduleRender);
  measure();
})();
