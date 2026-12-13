/* ==============================================================
   PITTOL RONCONI CONTABILIDADE — Animações (GSAP + Lenis)
   1. Lenis: rolagem suave sincronizada com o ScrollTrigger.
   2. Abertura curta (até 1,2s): o logo surge e a página é revelada
      (só na 1ª visita da sessão; clique ou tecla pula).
   3. Hero: título palavra por palavra (máscara, de baixo para cima,
      stagger 0.08s); subtítulo e botões com fade-up; logo com
      parallax ao rolar e inclinação 3D com o mouse (só computador).
   4. Ao rolar: títulos e cards entram em cascata (uma vez só),
      contadores sobem até o valor e a linha do "Como funciona"
      se desenha conforme a rolagem.
   Com "menos movimento" ativado no sistema, nada disto roda e o
   conteúdo aparece direto. Em telas pequenas tudo fica mais curto.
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

  /* Celular: animações mais curtas e deslocamentos menores */
  const small = window.matchMedia('(max-width: 640px)').matches;
  const TEMPO = small ? 0.75 : 1;   // multiplicador de duração
  const MOVE = small ? 0.6 : 1;     // multiplicador de deslocamento
  const t = (s) => s * TEMPO;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- 1. Lenis (rolagem suave) ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({
      duration: 1.15,
      easing: (x) => Math.min(1, 1.001 - Math.pow(2, -10 * x)),
      smoothWheel: true,
      autoRaf: false
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);

    // Links internos (#secao) também rolam suavemente
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const id = link.getAttribute('href');
      const target = id.length > 1 && document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(id === '#inicio' ? 0 : target, { offset: -88, duration: 1.2 });
      history.pushState(null, '', id);
      // Leva o foco junto (importante para o "Pular para o conteúdo" e para leitores de tela)
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  }

  // Cabeçalhos de seção, faixa de confiança e demais blocos passam a ser
  // animados pelo GSAP (tira a animação de CSS para não animar duas vezes)
  const heads = [...document.querySelectorAll('.section__head.reveal')];
  const trustItems = [...document.querySelectorAll('.trust__item')];
  const blocks = [...document.querySelectorAll('.reveal')].filter((el) => !heads.includes(el) && !trustItems.includes(el));
  document.querySelectorAll('.reveal').forEach((el) => el.classList.remove('reveal'));
  gsap.set(blocks, { autoAlpha: 0, y: 40 * MOVE, transition: 'none' });

  // Divide o texto em palavras dentro de "máscaras" de linha
  const splitWords = (el) => SplitText.create(el, { type: 'lines,words', mask: 'lines', linesClass: 'split-line' });

  // Espera as fontes (para as quebras de linha ficarem certas), no máximo 1,2s
  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => setTimeout(r, 1200))
  ]);

  fontsReady.then(() => {
    const hasIntro = html.classList.contains('gsap-intro');
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    /* ---------- 2. Abertura curta (≈1,2s) ---------- */
    const endIntro = () => {
      html.classList.remove('gsap-intro');
      if (lenis) lenis.start();
      try { sessionStorage.setItem('pr_intro', '1'); } catch (e) { /* navegação privada */ }
    };

    if (hasIntro) {
      if (lenis) lenis.stop();
      tl.fromTo('.intro__logo', { opacity: 0, scale: 0.88 }, { opacity: 1, scale: 1, duration: t(0.6), ease: 'power2.out' })
        .to('#intro', { autoAlpha: 0, duration: t(0.45), ease: 'power2.inOut' }, '+=' + t(0.15))
        .add(endIntro)
        .addLabel('hero', '-=' + t(0.35)); // o hero começa enquanto a abertura some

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

    /* ---------- 3. Hero ---------- */
    const title = splitWords('.hero__title');

    tl.set(['.header', '.hero__content', '.hero__logo-frame'], { autoAlpha: 1 }, 'hero')
      .fromTo('.header', { yPercent: -100, transition: 'none' }, {
        yPercent: 0, duration: t(0.8), clearProps: 'transform,transition'
      }, 'hero')
      .from('.hero .eyebrow', { autoAlpha: 0, y: 10, duration: t(0.7) }, 'hero+=' + t(0.05))
      .from(title.words, {
        yPercent: 110, duration: t(0.9), stagger: 0.08 * TEMPO, ease: 'power4.out',
        onComplete: () => title.revert() // devolve o texto original (quebra de linha natural ao redimensionar)
      }, 'hero+=' + t(0.15))
      .from('.hero__subtitle', { autoAlpha: 0, y: 24 * MOVE, duration: t(0.8) }, '-=' + t(0.55))
      .from('.hero__actions .btn', {
        autoAlpha: 0, y: 20 * MOVE, duration: t(0.7), stagger: t(0.1), clearProps: 'transform'
      }, '-=' + t(0.6))
      .from('.hero__brand-call', { autoAlpha: 0, y: 12 * MOVE, duration: t(0.6) }, '-=' + t(0.45))
      .from('.hero__logo-frame', { autoAlpha: 0, scale: 0.9, duration: t(1.1), ease: 'power2.out' }, 'hero+=' + t(0.2))
      .from(trustItems, { autoAlpha: 0, y: 18 * MOVE, duration: t(0.6), stagger: t(0.08), clearProps: 'transform' }, '-=' + t(0.7));

    /* Logo do hero: parallax leve ao rolar */
    gsap.to('.hero__visual', {
      y: 90 * MOVE,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

    /* Logo do hero: inclinação 3D seguindo o mouse (máx. 6°, só computador) */
    const frame = document.querySelector('.hero__logo-frame');
    const hero = document.querySelector('.hero');
    if (finePointer && frame && hero) {
      const MAX_TILT = 6;
      const rotX = gsap.quickTo(frame, 'rotationX', { duration: 0.8, ease: 'power3.out' });
      const rotY = gsap.quickTo(frame, 'rotationY', { duration: 0.8, ease: 'power3.out' });
      const clamp = gsap.utils.clamp(-1, 1);
      hero.addEventListener('pointermove', (e) => {
        const r = frame.getBoundingClientRect();
        const px = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2));
        const py = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2));
        rotY(px * MAX_TILT);
        rotX(-py * MAX_TILT);
      });
      hero.addEventListener('pointerleave', () => { rotX(0); rotY(0); });
    }

    /* ---------- 4. Ao rolar ---------- */

    /* Títulos de seção: palavra por palavra; sobretítulo e texto de apoio com fade-up */
    heads.forEach((head) => {
      const titleEl = head.querySelector('.section__title');
      const split = titleEl ? splitWords(titleEl) : null;
      const stl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        scrollTrigger: { trigger: head, start: 'top 88%', once: true }
      });
      stl.from(head.querySelectorAll('.eyebrow'), { autoAlpha: 0, y: 10, duration: t(0.6) });
      if (split) {
        stl.from(split.words, {
          yPercent: 110, duration: t(0.85), stagger: 0.06 * TEMPO, ease: 'power4.out',
          onComplete: () => split.revert()
        }, '-=' + t(0.4));
      }
      const lead = head.querySelector('.section__lead');
      if (lead) stl.from(lead, { autoAlpha: 0, y: 16 * MOVE, duration: t(0.7) }, '-=' + t(0.5));
    });

    /* Cards e blocos: fade-up em cascata, uma vez só */
    ScrollTrigger.batch(blocks, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => gsap.to(batch, {
        autoAlpha: 1,
        y: 0,
        duration: t(0.9),
        ease: 'power3.out',
        stagger: t(0.08),
        overwrite: true,
        clearProps: 'transform,opacity,visibility,transition' // devolve o hover de CSS aos cards
      })
    });

    /* Contadores: sobem de 0 até o valor de data-count (só se estiver preenchido) */
    document.querySelectorAll('.stat__value').forEach((el) => {
      const target = parseFloat(el.dataset.count);
      if (!(target > 0)) return; // ainda é [EDITAR]: mostra o texto como está
      const suffix = el.dataset.suffix || '';
      const counter = { value: 0 };
      const render = () => { el.textContent = Math.round(counter.value).toLocaleString('pt-BR') + suffix; };
      render();
      gsap.to(counter, {
        value: target,
        duration: t(1.8),
        ease: 'power2.out',
        onUpdate: render,
        scrollTrigger: { trigger: el, start: 'top 90%', once: true }
      });
    });

    /* "Como funciona": a linha entre os passos se desenha com a rolagem */
    const line = document.querySelector('.steps__draw');
    if (line) {
      gsap.fromTo(line, { strokeDashoffset: 1 }, {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: { trigger: '#stepsWrap', start: 'top 75%', end: 'bottom 65%', scrub: 0.6 }
      });
    }

    // Recalcula posições quando tudo (imagens, mapa) terminar de carregar
    window.addEventListener('load', () => ScrollTrigger.refresh());

    // Abriu o site já com um endereço de seção (ex.: index.html#contato)? Vai direto para ela
    const hashTarget = location.hash.length > 1 && document.querySelector(location.hash);
    if (hashTarget && lenis) {
      requestAnimationFrame(() => lenis.scrollTo(hashTarget, { offset: -88, immediate: true, force: true }));
    }
  });
})();
