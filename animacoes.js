/* ==============================================================
   PITTOL RONCONI CONTABILIDADE — Animações GSAP
   1. Abertura: logo, nome e cidade surgem e a cortina sobe
      (só na 1ª visita de cada sessão; clique ou tecla pula).
   2. Hero: título sobe palavra por palavra, subtítulo surge
      palavra a palavra, botões e logo entram em sequência.
   3. Ao rolar: títulos de cada seção sobem palavra por palavra
      e os textos de apoio surgem em seguida.
   Quem prefere menos movimento (configuração do sistema) vê a
   página sem estas animações. Ajuste velocidades em TEMPO.
   ============================================================== */
(function () {
  const html = document.documentElement;
  if (!html.classList.contains('gsap')) return;

  // Se algum plugin não carregou, mostra a página normalmente
  if (!window.gsap || !window.SplitText || !window.ScrollTrigger) {
    html.classList.remove('gsap', 'gsap-intro');
    return;
  }
  gsap.registerPlugin(SplitText, ScrollTrigger);

  /* Multiplicador de velocidade: 1 = normal, 0.8 = mais rápido, 1.2 = mais lento */
  const TEMPO = 1;
  const t = (s) => s * TEMPO;

  // Cabeçalhos de seção e faixa de confiança passam a ser animados pelo GSAP
  // (tira a animação de CSS deles para não animar duas vezes)
  document.querySelectorAll('.section__head.reveal, .trust__item.reveal')
    .forEach((el) => el.classList.remove('reveal'));

  // Divide o texto em palavras dentro de "máscaras" de linha (efeito de subir de trás da linha)
  const splitWords = (el) => SplitText.create(el, { type: 'lines,words', mask: 'lines', linesClass: 'split-line' });

  // Espera as fontes (para as quebras de linha ficarem certas), no máximo 1,5s
  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => setTimeout(r, 1500))
  ]);

  fontsReady.then(() => {
    const hasIntro = html.classList.contains('gsap-intro');
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    /* ---------- 1. Abertura ---------- */
    const endIntro = () => {
      html.classList.remove('gsap-intro');
      try { sessionStorage.setItem('pr_intro', '1'); } catch (e) { /* navegação privada */ }
    };

    if (hasIntro) {
      const name = SplitText.create('.intro__name', { type: 'chars', mask: 'chars' });
      const tag = SplitText.create('.intro__tag', { type: 'words' });

      tl.from('.intro__logo', { autoAlpha: 0, scale: 0.85, y: 10, duration: t(0.9), ease: 'power2.out' })
        .from(name.chars, { yPercent: 110, duration: t(0.6), stagger: t(0.035) }, '-=' + t(0.45))
        .from('.intro__line', { scaleX: 0, duration: t(0.6), ease: 'power2.inOut' }, '-=' + t(0.3))
        .from(tag.words, { autoAlpha: 0, y: 12, duration: t(0.45), stagger: t(0.07) }, '-=' + t(0.3))
        .to('.intro__inner', { autoAlpha: 0, y: -24, duration: t(0.45), ease: 'power2.in' }, '+=' + t(0.4))
        .to('#intro', { yPercent: -100, duration: t(0.85), ease: 'power4.inOut' }, '-=' + t(0.1))
        .add(endIntro)
        .addLabel('hero', '-=' + t(0.7)); // o hero começa enquanto a cortina ainda sobe

      // Pular a abertura: clique ou qualquer tecla
      const skip = () => {
        if (tl.time() < tl.labels.hero) {
          tl.seek('hero');
          endIntro();
        }
        window.removeEventListener('keydown', skip);
      };
      document.getElementById('intro').addEventListener('click', skip);
      window.addEventListener('keydown', skip);
    } else {
      tl.addLabel('hero', 0);
    }

    /* ---------- 2. Hero ---------- */
    const title = splitWords('.hero__title');
    const subtitle = SplitText.create('.hero__subtitle', { type: 'words' });

    tl.set(['.header', '.hero__content', '.hero__logo-frame'], { autoAlpha: 1 }, 'hero')
      .from('.header', { yPercent: -100, duration: t(0.8) }, 'hero')
      .from('.hero .eyebrow', { autoAlpha: 0, y: 10, letterSpacing: '0.4em', duration: t(0.9) }, 'hero+=' + t(0.1))
      .from(title.words, {
        yPercent: 110, duration: t(0.9), stagger: t(0.07), ease: 'power4.out',
        onComplete: () => title.revert() // devolve o texto original (quebra de linha natural ao redimensionar)
      }, 'hero+=' + t(0.2))
      .from(subtitle.words, { autoAlpha: 0, y: 14, duration: t(0.5), stagger: t(0.018) }, '-=' + t(0.5))
      .from('.hero__actions .btn', { autoAlpha: 0, y: 20, duration: t(0.6), stagger: t(0.12) }, '-=' + t(0.35))
      .from('.hero__brand-call', { autoAlpha: 0, x: -12, duration: t(0.6) }, '-=' + t(0.3))
      .from('.hero__logo-frame', { autoAlpha: 0, scale: 0.88, duration: t(1.2), ease: 'power2.out' }, 'hero+=' + t(0.3))
      .from('.trust__item', { autoAlpha: 0, y: 18, duration: t(0.6), stagger: t(0.08) }, '-=' + t(0.6));

    /* ---------- 3. Títulos e textos ao rolar ---------- */
    document.querySelectorAll('main .section .section__title').forEach((el) => {
      const head = el.closest('.section__head') || el.parentElement;
      const split = splitWords(el);
      const extras = head.querySelectorAll('.eyebrow');
      const lead = head.querySelector('.section__lead');
      const leadSplit = lead ? SplitText.create(lead, { type: 'words' }) : null;

      const stl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
      if (extras.length) stl.from(extras, { autoAlpha: 0, y: 10, letterSpacing: '0.35em', duration: t(0.7) });
      stl.from(split.words, {
        yPercent: 110, duration: t(0.85), stagger: t(0.06), ease: 'power4.out',
        onComplete: () => split.revert()
      }, extras.length ? '-=' + t(0.45) : 0);
      if (leadSplit) {
        stl.from(leadSplit.words, {
          autoAlpha: 0, y: 10, duration: t(0.45), stagger: t(0.012),
          onComplete: () => leadSplit.revert()
        }, '-=' + t(0.45));
      }
    });

    // Recalcula posições quando tudo (imagens, mapa) terminar de carregar
    window.addEventListener('load', () => ScrollTrigger.refresh());
  });
})();
