// The three top phones circle each other like a slow merry-go-round: the one at the front is biggest.
// The whole turn is handed to the browser as one animation, so the graphics chip runs it and it stays smooth even
// while the page is busy. It stays still when the device asks for less motion.
(() => {
  const fan = document.querySelector('.fan');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!fan || !fan.animate) return;
  const phones = [...fan.querySelectorAll('.phone')];
  const TURN = 14000; // milliseconds for one full turn
  const STEPS = 120;
  let running = [], size = '';

  function build() {
    const spinning = !calm.matches;
    fan.classList.toggle('fan--spin', spinning);
    const width = phones[0].offsetWidth;
    // as wide a circle as fits, so no phone leaves the picture
    const radius = Math.min(width * 1.1, fan.clientWidth / 2 - width * 0.45);
    const next = spinning ? `${width}/${Math.round(radius)}` : 'still';
    if (next === size) return;
    size = next;
    const at = running[0]?.currentTime || 0; // carry on from the same place after a resize
    running.forEach((a) => a.cancel());
    running = !spinning ? [] : phones.map((phone, i) => {
      const frames = Array.from({ length: STEPS + 1 }, (_, step) => {
        // the middle phone starts in front
        const angle = (step / STEPS + (i - 1) / phones.length) * Math.PI * 2;
        const near = (Math.cos(angle) + 1) / 2; // 1 at the front, 0 at the back
        // the third number only decides which phone is drawn on top
        return { transform: `translate3d(${(Math.sin(angle) * radius).toFixed(2)}px, ${((near - 1) * 28).toFixed(2)}px, ${(near * 200).toFixed(2)}px) scale(${(0.72 + 0.28 * near).toFixed(4)})` };
      });
      const turn = phone.animate(frames, { duration: TURN, iterations: Infinity, easing: 'linear' });
      turn.currentTime = at;
      return turn;
    });
    // start all three on the same beat
    const start = document.timeline.currentTime - at;
    running.forEach((a) => { a.startTime = start; });
  }

  new ResizeObserver(build).observe(fan);
  calm.addEventListener('change', build);
  build();
})();
