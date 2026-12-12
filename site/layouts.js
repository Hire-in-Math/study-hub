// Layouts page: filter by vibe, and cards animate in.
{
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const chips = [...document.querySelectorAll('.ly-filters button')]
  const cards = [...document.querySelectorAll('.ly-card')]
  const show = (v) => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.vibe === v)))
    cards.forEach((c) => { c.hidden = v !== 'All' && c.dataset.vibe !== v })
    try { history.replaceState(null, '', v === 'All' ? location.pathname : '#' + v.toLowerCase()) } catch {}
    if (!reduce && window.anime) {
      const vis = cards.filter((c) => !c.hidden)
      window.anime.animate(vis, { opacity: [0, 1], y: [16, 0], duration: 600, delay: window.anime.stagger(30), ease: 'outExpo' })
    }
  }
  chips.forEach((c) => c.addEventListener('click', () => show(c.dataset.vibe)))
  const fromHash = chips.find((c) => '#' + c.dataset.vibe.toLowerCase() === location.hash)
  if (fromHash) show(fromHash.dataset.vibe)

  if (!reduce && window.anime) {
    const { animate, stagger, splitText, onScroll } = anime
    document.querySelectorAll('.split').forEach((h) => {
      const { words } = splitText(h, { words: { wrap: 'clip' } })
      animate(words, { y: ['110%', '0%'], duration: 1000, delay: stagger(70), ease: 'outExpo' })
    })
    animate(['.wp-hero .lede', '.wp-actions .bubble-btn', '.wp-how li', '.ly-filters button'], { opacity: [0, 1], y: [18, 0], duration: 800, delay: stagger(40, { start: 250 }), ease: 'outExpo' })
    cards.forEach((card, i) => animate(card, {
      opacity: [0, 1], y: [30, 0], duration: 800, delay: (i % 3) * 90, ease: 'outExpo',
      autoplay: onScroll({ target: card, enter: '95% start' }),
    }))
  }
}
