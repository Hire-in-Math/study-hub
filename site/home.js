// Study Hub landing page motion, built with anime.js v4 (same system as the LyricWall site).
{
  const { animate, createTimeline, stagger, onScroll, splitText, createDrawable, scrambleText, utils } = anime;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const post = (frame, msg) => frame?.contentWindow?.postMessage(msg, '*');
  const pop = (el, target) => {
    if (reduce) return;
    animate(el, { scale: [0.9, 1], duration: 500, ease: 'outElastic(1, .5)' });
    if (target) animate(target, { scale: [0.985, 1], duration: 600, ease: 'outElastic(1, .6)' });
  };

  // Scale the 1600x1000 app to fit each screen
  $$('.screen').forEach((scr) => {
    const fs = scr.querySelectorAll('iframe');
    const fit = () => fs.forEach((f) => (f.style.transform = `scale(${scr.clientWidth / 1600})`));
    new ResizeObserver(fit).observe(scr); fit();
  });

  // ---------- Layouts: click a chip and the real app switches ----------
  const SCENES = {
    lofi: 'The default: a lo-fi city at night, with your timer, tasks, music and a pet in a bento grid.',
    catroom: 'Just a pixel cat in a cozy room and your music. The cat wanders the rug and naps when you focus.',
    zen: 'Only a big serif clock and the current lyric line. Nothing else on the screen.',
    dots: 'A dot-matrix clock in red on black, with a borderless timer and lyrics.',
    stage: 'Lyrics as chat bubbles, LyricWall style, over a pixel sunset with a duck vibing along.',
    cafe: 'Rain on the window, serif numbers and soft glass. Turn on the café sounds.',
    pixel: 'Pixel fonts, a sunset beach and a shiba patrolling the shore.',
    neon: 'Orbitron numbers, hot pink and a ghost buddy over a glowing grid.',
    terminal: 'Green on black in VT323, with a 24-hour clock and seconds.',
    exam: 'Countdown to the exam, timer, tasks, notes and focus stats. Busy on purpose.',
    editorial: 'Playfair headlines on warm black, no cards, no borders.',
    command: 'Everything at once: 12 widgets in a six-column grid.',
  };
  const frame = $('#demo');
  let current = 'lofi';
  const setScene = (k) => {
    current = k;
    post(frame, { type: 'sh-scene', key: k });
    document.body.dataset.look = k;
    $('#lookDesc').textContent = SCENES[k];
  };
  frame?.addEventListener('load', () => setScene(current));
  $('#lookDesc').textContent = SCENES.lofi;
  const lookBtns = $$('.looks button');
  lookBtns.forEach((b) => b.addEventListener('click', () => {
    lookBtns.forEach((x) => x.setAttribute('aria-checked', x === b));
    setScene(b.dataset.scene);
    pop(b, '.styles-sec .monitor');
  }));

  // ---------- Pets ----------
  const petFrame = $('#petDemo');
  const NAMES = { cat: 'Mochi', dog: 'Biscuit', bunny: 'Clover', frog: 'Pip', duck: 'Quackers', ghost: 'Boo' };
  const pet = { species: 'cat', coat: 'ginger' };
  const coatBox = $('#coats');
  let coatsShown = false
  const renderCoats = () => {
    const coats = window.PET_COATS[pet.species];
    coatBox.innerHTML = Object.entries(coats).map(([k, [b, d]], i) =>
      `<button role="radio" aria-checked="${k === pet.coat}" data-coat="${k}"><span class="sw" style="--sw: linear-gradient(135deg, ${b} 55%, ${d} 55%)"></span>${k[0].toUpperCase() + k.slice(1)}</button>`).join('');
    coatBox.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      pet.coat = b.dataset.coat;
      coatBox.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', x === b));
      sendPet(); pop(b, '#petScreen');
    }));
    const btns = coatBox.querySelectorAll('button');
    if (!coatsShown) { coatsShown = true; return }
    if (reduce) btns.forEach((b) => (b.style.opacity = 1))
    else animate(btns, { opacity: [0, 1], y: [12, 0], scale: [0.85, 1], delay: stagger(40), duration: 500, ease: 'outBack(1.6)' });
  };
  const sendPet = () => post(petFrame, { type: 'sh-pet', species: pet.species, coat: pet.coat });
  const petBtns = $$('.pets button');
  petBtns.forEach((b) => b.addEventListener('click', () => {
    petBtns.forEach((x) => x.setAttribute('aria-checked', x === b));
    pet.species = b.dataset.pet;
    pet.coat = Object.keys(window.PET_COATS[pet.species])[0];
    renderCoats(); sendPet(); pop(b, '#petScreen');
    $('#petDesc').textContent = `Say hi to ${NAMES[pet.species]}.`;
  }));
  renderCoats();
  petFrame?.addEventListener('load', () => { post(petFrame, { type: 'sh-scene', key: 'catroom' }); setTimeout(sendPet, 60) });
  let napping = false;
  const ACT = {
    focus: () => { napping = !napping; post(petFrame, { type: 'sh-timer', run: napping }); return napping ? `${NAMES[pet.species]} curls up while your focus timer runs. Click again to stop.` : 'Timer paused. Back to hanging out.'; },
    celebrate: () => { post(petFrame, { type: 'sh-poke', what: 'celebrate' }); return 'You finished a session or a task. Victory lap!'; },
    drink: () => { post(petFrame, { type: 'sh-poke', what: 'drink' }); return 'Logged a glass of water. It sips too.'; },
    love: () => { post(petFrame, { type: 'sh-poke', what: 'love' }); return 'Click your pet in the app for hearts.'; },
  };
  $$('.acts button').forEach((b) => b.addEventListener('click', () => {
    $('#petDesc').textContent = ACT[b.dataset.act]();
    if (b.dataset.act === 'focus') b.textContent = napping ? 'Wake up (stop focus)' : 'Nap (start focus)';
    pop(b);
  }));

  // ---------- Idle mode: switch the preview between the hub and its idle screen ----------
  const idleBtns = $$('.idles button');
  idleBtns.forEach((b) => b.addEventListener('click', () => {
    idleBtns.forEach((x) => x.setAttribute('aria-checked', x === b));
    $('#idleDemo')?.contentWindow?.postMessage({ type: 'sh-idle', on: b.dataset.idle === '1' }, '*');
    pop(b);
  }));

  // ---------- Music: flip the mini monitor between the widget and full-screen lyrics ----------
  const viewBtns = $$('.views button');
  viewBtns.forEach((b) => b.addEventListener('click', () => {
    viewBtns.forEach((x) => x.setAttribute('aria-checked', x === b));
    $('#lwScreen').dataset.view = b.dataset.view;
    pop(b, '#lwScreen');
  }));

  // ---------- Pet parade: they hop across, rest, turn around ----------
  const parade = $('#parade');
  const pets = $$('.parade-pet');
  const W = () => parade.clientWidth;
  pets.forEach((p, i) => {
    let x = (i + 0.5) * (W() / pets.length) - 40;
    const svg = p.querySelector('svg');
    p.style.transform = `translateX(${x}px)`;
    if (reduce) return;
    const walk = () => {
      const target = utils.random(0, Math.max(0, W() - 90));
      const dist = Math.abs(target - x);
      svg.style.transform = target < x ? 'scaleX(-1)' : '';
      const hops = Math.max(1, Math.round(dist / 46));
      const dur = hops * 340;
      animate(p, { translateX: [x, target], duration: dur, ease: 'linear', onComplete: () => { x = target; setTimeout(walk, utils.random(900, 3500)); } });
      animate(svg, { translateY: [0, -16, 0], duration: 340, loop: hops - 1, ease: 'outQuad' });
    };
    setTimeout(walk, 800 + i * 400);
  });

  if (reduce) {
    // No motion: show everything in its final state.
  } else {
    // ---------- 1. Intro: the icon draws itself, then the cat drops onto the monitor ----------
    const tagline = $('#tagline');
    const tagText = tagline.textContent;
    tagline.textContent = ' ';
    const word = splitText('.wordmark', { chars: { wrap: 'clip' } });

    createTimeline({ defaults: { ease: 'outExpo' } })
      .add(['.intro-logo', '.wordmark'], { opacity: [0, 1], duration: 1 }, 0)
      .add(createDrawable('.intro-logo .sh-frame'), { draw: ['0 0', '0 1'], duration: 1600, ease: 'inOutQuart' }, 0)
      .add(createDrawable('.intro-logo .sh-lines path'), { draw: ['0 0', '0 1'], duration: 1100, delay: stagger(110), ease: 'inOutCubic' }, 250)
      .add(createDrawable('.intro-logo .sh-glow path'), { draw: ['0 0', '0 1'], duration: 1100, delay: stagger(110), ease: 'inOutCubic' }, 250)
      .add('.intro-logo .sh-glow', { opacity: [0, 0.8], duration: 1200 }, 900)
      .add('.intro-logo .sh-fill', { opacity: [0, 1], duration: 900 }, 1100)
      .add('.intro-logo .sh-arc', { opacity: [0, 1], duration: 1 }, 1200)
      .add(createDrawable('.intro-logo .sh-arc'), { draw: ['0 0', '0 1'], duration: 1000, ease: 'inOutCubic' }, 1200)
      .add('.intro-logo .sh-cat .px-row', { opacity: [0, 1], translateY: [-14, 0], duration: 500, delay: stagger(55, { from: 'last' }), ease: 'outBounce' }, 1500)
      .add('.intro-logo .sh-z', { opacity: [0, 1], duration: 600 }, 2200)
      .add('.intro-glow', { opacity: [0, 1], scale: [0.5, 1], duration: 2000 }, 900)
      .add(word.chars, { y: ['110%', '0%'], duration: 1000, delay: stagger(45) }, 1300)
      .add(tagline, { innerHTML: scrambleText({ text: tagText, cursor: '_' }), duration: 1100, ease: 'linear' }, 1800)
      .add('.intro-cta .bubble-btn', { opacity: [0, 1], y: [24, 0], scale: [0.85, 1], duration: 700, delay: stagger(120), ease: 'outBack(1.7)' }, 2200)
      .add(['.intro-fine', '.scroll-cue'], { opacity: [0, 1], duration: 800 }, 2600);

    // the cat breathes and the z's float once it's asleep
    animate('.sh-cat', { scaleY: [1, 1.035], duration: 1700, ease: 'inOutSine', loop: true, alternate: true, delay: 2600 });
    animate('.sh-z .z1', { translateY: [0, -14], opacity: [1, 0.25], duration: 1800, ease: 'inOutSine', loop: true, alternate: true, delay: 2600 });
    animate('.sh-z .z2', { translateY: [0, -18], opacity: [0.8, 0.15], duration: 2100, ease: 'inOutSine', loop: true, alternate: true, delay: 2900 });
    animate('.intro-logo .sh-glow', { opacity: [0.8, 0.4], duration: 2200, ease: 'inOutSine', loop: true, alternate: true, delay: 3200 });

    animate(['.intro-logo .logo-svg', '.wordmark-wrap'], {
      y: [0, -90], scale: [1, 0.86], opacity: [1, 0],
      autoplay: onScroll({ target: '.intro', enter: 'start start', leave: 'start end', sync: true }),
    });

    // ---------- 2. Layouts: the monitor powers on as it scrolls into view ----------
    createTimeline({ autoplay: onScroll({ target: '.styles-sec', enter: '80% start' }) })
      .add('.styles-sec .monitor-wrap', { opacity: [0, 1], scale: [0.9, 1], y: [40, 0], duration: 1100, ease: 'outExpo' }, 0)
      .add('.styles-sec .wall-light', { opacity: [0, 0.55], scale: [0.6, 1], duration: 1400, ease: 'outQuad' }, 200)
      .add('.looks button', { opacity: [0, 1], y: [20, 0], scale: [0.8, 1], delay: stagger(45), duration: 700, ease: 'outBack(1.6)' }, 150)
      .add(['.styles-copy', '.look-desc', '.more-styles'], { opacity: [0, 1], y: [16, 0], delay: stagger(90), duration: 800, ease: 'outExpo' }, 250);

    // ---------- 3/4. Pets + LyricWall ----------
    createTimeline({ autoplay: onScroll({ target: '.lw-sec', enter: 'end start', leave: 'center center', sync: true }) })
      .add(createDrawable('.waves path'), { draw: ['0 0', '0 1'], delay: stagger(160), duration: 1000, ease: 'inOutSine' });
    $$('.lights-text').forEach((t) => animate(t.querySelectorAll('.chips button'), {
      opacity: [0, 1], y: [20, 0], scale: [0.8, 1], delay: stagger(40), duration: 700, ease: 'outBack(1.6)',
      autoplay: onScroll({ target: t, enter: '85% start' }),
    }));
    $$('.mini-monitor').forEach((m) => animate(m, {
      opacity: [0, 1], scale: [0.9, 1], y: [40, 0], duration: 1200, ease: 'outExpo',
      autoplay: onScroll({ target: m, enter: '90% start' }),
    }));

    // ---------- Headings rise word by word ----------
    $$('.split').forEach((h) => {
      const { words } = splitText(h, { words: { wrap: 'clip' } });
      animate(words, { y: ['110%', '0%'], duration: 1000, delay: stagger(70), ease: 'outExpo', autoplay: onScroll({ target: h, enter: '85% start' }) });
    });
    $$('.lights-copy').forEach((p) => animate(p, { opacity: [0, 1], y: [24, 0], duration: 900, ease: 'outExpo', autoplay: onScroll({ target: p, enter: '90% start' }) }));

    // ---------- 5. Features ----------
    animate('.feature-list article', {
      opacity: [0, 1], y: [40, 0], duration: 900, ease: 'outExpo', delay: stagger(90),
      autoplay: onScroll({ target: '.feature-list', enter: '85% start' }),
    });

    // ---------- 6. Steps: a line draws down as you scroll ----------
    animate(createDrawable('.steps-line path'), {
      draw: ['0 0', '0 1'], ease: 'linear',
      autoplay: onScroll({ target: '.steps-wrap', enter: '70% start', leave: '40% end', sync: true }),
    });
    $$('.steps > li').forEach((li) => animate(li, { opacity: [0, 1], x: [-30, 0], duration: 900, ease: 'outExpo', autoplay: onScroll({ target: li, enter: '85% start' }) }));

    // ---------- 7. FAQ ----------
    animate('.faq details', { opacity: [0, 1], y: [20, 0], duration: 700, delay: stagger(60), ease: 'outExpo', autoplay: onScroll({ target: '.faq', enter: '80% start' }) });

    // ---------- 8. Finale: the icon draws again ----------
    createTimeline({ autoplay: onScroll({ target: '.finale', enter: '80% start' }) })
      .add('.finale-logo', { opacity: [0, 1], duration: 1 }, 0)
      .add(createDrawable('.finale-logo .sh-frame'), { draw: ['0 0', '0 1'], duration: 1200, ease: 'inOutQuart' }, 0)
      .add(createDrawable('.finale-logo .sh-lines path, .finale-logo .sh-glow path'), { draw: ['0 0', '0 1'], duration: 1000, delay: stagger(50), ease: 'inOutCubic' }, 150)
      .add('.finale-logo .sh-glow', { opacity: [0, 0.8], duration: 900 }, 700)
      .add('.finale-logo .sh-fill', { opacity: [0, 1], duration: 700 }, 800)
      .add('.finale-logo .sh-arc', { opacity: [0, 1], duration: 400 }, 900)
      .add('.finale-logo .sh-cat .px-row', { opacity: [0, 1], translateY: [-12, 0], duration: 450, delay: stagger(45, { from: 'last' }), ease: 'outBounce' }, 1000)
      .add('.finale-logo .sh-z', { opacity: [0, 1], duration: 500 }, 1500)
      .add('.finale .bubble-btn', { opacity: [0, 1], y: [24, 0], scale: [0.85, 1], duration: 700, delay: stagger(120), ease: 'outBack(1.7)' }, 900);
  }
}
