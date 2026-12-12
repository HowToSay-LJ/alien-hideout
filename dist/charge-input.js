import {CHARGE_MS, chargeRadius} from './armory-state.js';

export function bindChargeInput({canvas, button, current, walking, aimStart, aimEnd, fire, suppressClick}) {
  const gauge = document.createElement('div');
  gauge.className = 'charge-gauge'; gauge.hidden = true;
  gauge.innerHTML = '<b></b><progress aria-label="蓄力进度"></progress>';
  const label = gauge.querySelector('b'), bar = gauge.querySelector('progress');
  bar.max = CHARGE_MS;
  document.getElementById('playHud').append(gauge);
  let hold = null, frame = 0;

  function cancel() {
    if (!hold) return;
    if (hold.onCanvas) aimEnd(hold.input);
    hold = null; cancelAnimationFrame(frame); gauge.hidden = true;
  }
  function paint() {
    if (!hold || current() !== hold.token) { cancel(); return; }
    const ms = Math.min(CHARGE_MS, performance.now() - hold.start);
    bar.value = ms;
    label.textContent = (ms === CHARGE_MS ? '已蓄满' : '蓄力 ' + (ms / 1000).toFixed(1) + ' 秒') + ' · 半径 ' + chargeRadius(ms).toFixed(1) + ' 米';
    frame = requestAnimationFrame(paint);
  }
  function start(input, token, onCanvas) {
    hold = {input, token, onCanvas, start:performance.now()};
    gauge.hidden = false; paint();
  }
  function release(input, x, y) {
    if (!hold || hold.input !== input) return false;
    const duration = performance.now() - hold.start, valid = current() === hold.token;
    cancel();
    if (valid) fire(x, y, duration);
    return true;
  }
  for (const el of [canvas, button]) {
    el.addEventListener('pointerdown', e => {
      const token = current();
      if (e.button !== 0 || !token) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (hold) return;
      if (el === button) suppressClick();
      else { canvas.focus({preventScroll:true}); aimStart(e); }
      el.setPointerCapture(e.pointerId);
      start(e.pointerId, token, el === canvas);
    }, true);
  }
  window.addEventListener('pointerup', e => {
    if (e.button !== 0 || hold?.input !== e.pointerId) return;
    const centered = !hold.onCanvas || walking();
    e.stopImmediatePropagation();
    release(e.pointerId, centered ? innerWidth/2 : e.clientX, centered ? innerHeight/2 : e.clientY);
  }, true);
  window.addEventListener('pointercancel', e => { if (hold?.input === e.pointerId) cancel(); }, true);
  window.addEventListener('keydown', e => {
    if (e.key !== ' ' || !current()) return;
    const onButton = e.target === button;
    if (!onButton && (walking() || e.target.closest?.('button,input,select,textarea,[contenteditable=true]'))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!hold && !e.repeat) start('space', current(), false);
  }, true);
  window.addEventListener('keyup', e => {
    if (e.key === ' ' && release('space', innerWidth/2, innerHeight/2)) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);
  return cancel;
}
