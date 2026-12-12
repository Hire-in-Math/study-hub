// Wallpapers page: previews play only while on screen; cards and heading animate in.
{
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const vids = [...document.querySelectorAll('.wp-card video')]
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    const v = e.target
    if (e.isIntersecting && !reduce) v.play().catch(() => {})
    else v.pause()
  }), { threshold: 0.35 })
  vids.forEach((v) => io.observe(v))

  if (!reduce && window.anime) {
    const { animate, stagger, splitText, onScroll } = anime
    document.querySelectorAll('.split').forEach((h) => {
      const { words } = splitText(h, { words: { wrap: 'clip' } })
      animate(words, { y: ['110%', '0%'], duration: 1000, delay: stagger(70), ease: 'outExpo' })
    })
    animate(['.wp-hero .lede', '.wp-actions .bubble-btn', '.wp-how li'], { opacity: [0, 1], y: [18, 0], duration: 800, delay: stagger(80, { start: 250 }), ease: 'outExpo' })
    animate('.more-card', { opacity: [0, 1], y: [24, 0], duration: 800, delay: stagger(70), ease: 'outExpo', autoplay: onScroll({ target: '.more-grid', enter: '90% start' }) })
    document.querySelectorAll('.wp-card').forEach((card, i) => animate(card, {
      opacity: [0, 1], y: [40, 0], scale: [0.96, 1], duration: 900, delay: (i % 2) * 120, ease: 'outExpo',
      autoplay: onScroll({ target: card, enter: '92% start' }),
    }))
  }
}
