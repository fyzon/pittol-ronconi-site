/* ==============================================================
   PITTOL RONCONI CONTABILIDADE — Scripts da interface
   Tema claro/escuro, header, menu, FAQ, formulário, WhatsApp,
   cookies e microinterações. JavaScript puro (sem dependências,
   exceto os ícones Lucide). As animações GSAP ficam em animacoes.js.
   Também é usado pela página de Política de Privacidade: cada
   bloco só roda se os elementos dele existirem na página.
   ============================================================== */

/* ---------- Configurações fáceis de editar ---------- */
const CONFIG = {
  whatsapp: '5527999884683',      // número com DDI 55 + DDD, só dígitos
  cookieKey: 'pr_cookies_ok',     // lembra que o aviso de cookies foi aceito
  themeKey: 'pr_tema',            // lembra o tema escolhido (light | dark)
  bubbleKey: 'pr_balao_fechado',  // lembra (na sessão) que o balão do WhatsApp foi fechado
  bubbleDelay: 8000,              // tempo até o balão "Fale com a gente!" aparecer (ms)
  themeColor: { light: '#FFFFFF', dark: '#0E0F11' } // cor da barra do navegador no celular
};

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
// Efeitos de mouse só em computador (mouse de verdade), nunca em telas de toque
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

/* Lê/grava no armazenamento do navegador sem quebrar em navegação privada */
const store = {
  get(area, key) { try { return window[area].getItem(key); } catch (e) { return null; } },
  set(area, key, value) { try { window[area].setItem(key, value); } catch (e) { /* ignora */ } }
};

document.addEventListener('DOMContentLoaded', () => {
  /* ---------- 1. Ícones Lucide ---------- */
  if (window.lucide) window.lucide.createIcons();

  initTheme();
  initHeader();
  initMenu();
  initScrollSpy();
  initReveal();
  initFaq();
  initStepsLine();
  initForm();
  initCookies();
  initWhatsAppBubble();
  initPointerEffects();
});

/* ==============================================================
   2. TEMA CLARO / ESCURO
   - 1ª visita: segue o sistema (prefers-color-scheme).
   - Depois do clique: salva no localStorage e respeita nas próximas visitas.
   - Troca com View Transitions (círculo saindo do botão);
     sem suporte, faz uma transição suave de cores (0.3s).
   ============================================================== */
function initTheme() {
  const toggles = document.querySelectorAll('[data-theme-toggle]');
  const labels = document.querySelectorAll('[data-theme-label]');
  const meta = document.querySelector('meta[name="theme-color"]');
  const icons = document.querySelectorAll('link[data-dark]');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  const current = () => (root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

  const apply = (theme) => {
    root.setAttribute('data-theme', theme);
    if (meta) meta.setAttribute('content', CONFIG.themeColor[theme]);
    icons.forEach((link) => link.setAttribute('href', link.getAttribute(theme === 'dark' ? 'data-dark' : 'data-light')));
    const dark = theme === 'dark';
    toggles.forEach((btn) => btn.setAttribute('aria-label', dark ? 'Ativar modo claro' : 'Ativar modo escuro'));
    labels.forEach((el) => { el.textContent = dark ? 'Modo claro' : 'Modo escuro'; });
  };
  apply(current());

  const switchTheme = (next, x, y) => {
    // Sem View Transitions (ou com menos movimento): transição suave de cores
    if (!document.startViewTransition || reduceMotion.matches) {
      root.classList.add('theme-fade');
      apply(next);
      setTimeout(() => root.classList.remove('theme-fade'), 350);
      return;
    }
    // Com View Transitions: círculo se expandindo a partir do botão
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = document.startViewTransition(() => apply(next));
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  };

  toggles.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const next = current() === 'dark' ? 'light' : 'dark';
      // Clique com mouse: usa a posição do clique. Teclado: o centro do botão.
      const rect = btn.getBoundingClientRect();
      const x = e.detail > 0 ? e.clientX : rect.left + rect.width / 2;
      const y = e.detail > 0 ? e.clientY : rect.top + rect.height / 2;
      store.set('localStorage', CONFIG.themeKey, next);
      switchTheme(next, x, y);
    });
  });

  // Enquanto o usuário não escolher, acompanha a mudança de tema do sistema
  systemDark.addEventListener('change', (e) => {
    const saved = store.get('localStorage', CONFIG.themeKey);
    if (saved !== 'light' && saved !== 'dark') apply(e.matches ? 'dark' : 'light');
  });
}

/* ==============================================================
   3. HEADER: encolhe ao rolar, esconde ao descer e volta ao subir.
   Também atualiza a barra de progresso nos navegadores sem
   CSS scroll-driven animations.
   ============================================================== */
function initHeader() {
  const header = document.getElementById('header');
  if (!header) return;
  const progress = document.querySelector('.progress');
  const progressFallback = progress && !(window.CSS && CSS.supports('animation-timeline: scroll()'));
  let lastY = window.scrollY;
  let ticking = false;

  const update = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 10);

    const menuOpen = header.classList.contains('menu-open');
    const focusInside = !!header.querySelector(':focus-visible'); // navegação por teclado no header
    if (y > 160 && y > lastY + 4 && !menuOpen && !focusInside) header.classList.add('is-hidden');
    else if (y < lastY - 4 || y <= 160) header.classList.remove('is-hidden');
    lastY = y;

    if (progressFallback && !reduceMotion.matches) {
      const max = document.documentElement.scrollHeight - innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    }
    ticking = false;
  };
  update();
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  // Se o foco do teclado entrar no header escondido, ele reaparece
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
}

/* ---------- 4. Menu hambúrguer (celular) ---------- */
function initMenu() {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const header = document.getElementById('header');
  if (!nav || !toggle) return;

  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  };

  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
}

/* ---------- 5. Destaca no menu a seção visível ---------- */
function initScrollSpy() {
  const navLinks = [...document.querySelectorAll('.nav__link')];
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  if (!sections.length || !('IntersectionObserver' in window)) return;

  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + entry.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => spy.observe(s));
}

/* ---------- 6. Entrada ao rolar (reserva quando o GSAP não está ativo) ---------- */
function initReveal() {
  const revealEls = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const revealer = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach((el) => revealer.observe(el));
}

/* ==============================================================
   7. FAQ: altura animada, ícone "+" vira "×" e só uma aberta por vez.
   Continua usando <details>, então funciona sem JavaScript.
   ============================================================== */
function initFaq() {
  const items = [...document.querySelectorAll('.faq__item')];
  if (!items.length) return;

  const nextFrame = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));

  const close = (item) => {
    if (!item.classList.contains('is-open')) return;
    item.classList.remove('is-open');
    if (reduceMotion.matches) { item.open = false; return; }
    const answer = item.querySelector('.faq__answer');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (!item.classList.contains('is-open')) item.open = false;
    };
    answer.addEventListener('transitionend', finish, { once: true });
    setTimeout(finish, 600); // garantia caso o evento não dispare
  };

  items.forEach((item) => {
    if (item.open) item.classList.add('is-open');

    item.querySelector('summary').addEventListener('click', (e) => {
      e.preventDefault();
      if (item.classList.contains('is-open')) {
        close(item);
      } else {
        items.forEach((other) => { if (other !== item) close(other); });
        item.open = true; // o evento "toggle" abaixo inicia a animação
      }
    });

    // Também cobre a abertura pela busca do navegador (Ctrl+F)
    item.addEventListener('toggle', () => {
      if (item.open && !item.classList.contains('is-open')) nextFrame(() => item.classList.add('is-open'));
      if (!item.open) item.classList.remove('is-open');
    });
  });
}

/* ==============================================================
   8. COMO FUNCIONA: calcula o traçado da linha que liga os números
   dos passos (horizontal no computador, vertical no celular).
   O desenho conforme a rolagem é feito em animacoes.js.
   ============================================================== */
function initStepsLine() {
  const wrap = document.getElementById('stepsWrap');
  if (!wrap) return;
  const svg = wrap.querySelector('.steps__line');
  const paths = wrap.querySelectorAll('.steps__line path');
  const nums = [...wrap.querySelectorAll('.step__num')];

  // Centro de cada número, relativo ao bloco (ignora transformações das animações)
  const centerOf = (el) => {
    let x = el.offsetWidth / 2;
    let y = el.offsetHeight / 2;
    let node = el;
    while (node && node !== wrap) {
      x += node.offsetLeft;
      y += node.offsetTop;
      node = node.offsetParent;
    }
    return [Math.round(x), Math.round(y)];
  };

  const draw = () => {
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const d = nums.map((n, i) => (i ? 'L' : 'M') + centerOf(n).join(' ')).join(' ');
    paths.forEach((p) => p.setAttribute('d', d));
  };
  draw();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(wrap);
  else window.addEventListener('resize', draw);
  if (document.fonts) document.fonts.ready.then(draw);
}

/* ==============================================================
   9. FORMULÁRIO → WHATSAPP
   - Máscara de telefone
   - Validação em tempo real com mensagens amigáveis
   - Animação de sucesso (check desenhado) e depois abre o WhatsApp
   ============================================================== */
function initForm() {
  const form = document.getElementById('quoteForm');
  if (!form) return;

  /* Máscara simples de telefone: (27) 99999-9999 */
  const phone = form.telefone;
  phone.addEventListener('input', () => {
    let d = phone.value.replace(/\D/g, '').slice(0, 11);
    if (d.length > 10) d = d.replace(/^(\d{2})(\d{5})(\d{0,4})$/, '($1) $2-$3');
    else if (d.length > 6) d = d.replace(/^(\d{2})(\d{4})(\d{0,4})$/, '($1) $2-$3');
    else if (d.length > 2) d = d.replace(/^(\d{2})(\d{0,5})$/, '($1) $2');
    else if (d.length > 0) d = d.replace(/^(\d{0,2})$/, '($1');
    phone.value = d;
  });

  /* Regras e mensagens (edite os textos à vontade) */
  const rules = {
    nome: (v) => (v.trim().length >= 2 ? '' : 'Como podemos te chamar? Digite seu nome.'),
    telefone: (v) => {
      const digits = v.replace(/\D/g, '').length;
      if (!digits) return 'Precisamos de um telefone para responder você.';
      return digits >= 10 ? '' : 'Faltou algum número? Inclua o DDD, ex.: (27) 99999-9999.';
    },
    email: (v) => (!v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Esse e-mail parece incompleto. Pode conferir?'),
    tipo: (v) => (v ? '' : 'Escolha uma opção para entendermos o seu caso.')
  };
  const fields = Object.keys(rules).map((name) => form[name]);

  const validate = (field) => {
    const msg = rules[field.name](field.value);
    const errorEl = document.getElementById(field.id + '-erro');
    if (errorEl) errorEl.textContent = msg;
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) field.setAttribute('aria-describedby', field.id + '-erro');
    else field.removeAttribute('aria-describedby');
    field.classList.toggle('is-valid', !msg && field.value.trim() !== '');
    return !msg;
  };

  // Valida ao sair do campo e, depois disso, a cada digitação
  fields.forEach((field) => {
    field.addEventListener('blur', () => {
      if (field.value.trim() || field.dataset.touched) { field.dataset.touched = '1'; validate(field); }
    });
    const live = () => { if (field.dataset.touched) validate(field); };
    field.addEventListener('input', live);
    field.addEventListener('change', () => { field.dataset.touched = '1'; validate(field); });
  });

  const success = document.getElementById('formSuccess');
  const successLink = document.getElementById('formSuccessLink');
  let openTimer = null;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let firstInvalid = null;
    fields.forEach((field) => {
      field.dataset.touched = '1';
      if (!validate(field) && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) { firstInvalid.focus(); return; }

    // Texto que chega no WhatsApp do escritório
    const v = (name) => form[name].value.trim();
    const linhas = [
      'Olá! Vim pelo site e gostaria de um orçamento.',
      '',
      `*Nome:* ${v('nome')}`,
      `*Telefone:* ${v('telefone')}`,
      v('email') ? `*E-mail:* ${v('email')}` : null,
      `*Tipo de cliente:* ${v('tipo')}`,
      v('mensagem') ? `*Mensagem:* ${v('mensagem')}` : null
    ].filter((l) => l !== null);
    const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(linhas.join('\n'))}`;

    // Mostra a confirmação (check desenhado) e então abre o WhatsApp.
    // O botão "Abrir o WhatsApp" fica de reserva caso o navegador bloqueie a nova aba.
    successLink.href = url;
    success.hidden = false;
    successLink.focus({ preventScroll: true });
    clearTimeout(openTimer);
    openTimer = setTimeout(() => window.open(url, '_blank', 'noopener'), reduceMotion.matches ? 0 : 1100);
  });

  document.getElementById('formAgain').addEventListener('click', () => {
    clearTimeout(openTimer);
    success.hidden = true;
    form.reset();
    fields.forEach((field) => {
      delete field.dataset.touched;
      field.classList.remove('is-valid');
      field.setAttribute('aria-invalid', 'false');
      const errorEl = document.getElementById(field.id + '-erro');
      if (errorEl) errorEl.textContent = '';
    });
    form.nome.focus();
  });
}

/* ---------- 10. Aviso de cookies / LGPD ---------- */
function initCookies() {
  const banner = document.getElementById('cookieBanner');
  if (!banner) return;
  if (store.get('localStorage', CONFIG.cookieKey) !== '1') banner.hidden = false;

  document.getElementById('cookieAccept').addEventListener('click', () => {
    store.set('localStorage', CONFIG.cookieKey, '1');
    banner.hidden = true;
    document.dispatchEvent(new CustomEvent('pr:cookies-ok'));
  });
}

/* ---------- 11. Balão "Fale com a gente!" do WhatsApp (após 8s, fechável) ---------- */
function initWhatsAppBubble() {
  const bubble = document.getElementById('waBubble');
  if (!bubble || store.get('sessionStorage', CONFIG.bubbleKey) === '1') return;
  const banner = document.getElementById('cookieBanner');

  const show = () => {
    // Não disputa espaço com o aviso de cookies: espera ele ser fechado
    if (banner && !banner.hidden) {
      document.addEventListener('pr:cookies-ok', () => setTimeout(show, 1500), { once: true });
      return;
    }
    bubble.hidden = false;
  };
  setTimeout(show, CONFIG.bubbleDelay);

  document.getElementById('waBubbleClose').addEventListener('click', () => {
    bubble.hidden = true;
    store.set('sessionStorage', CONFIG.bubbleKey, '1');
  });
}

/* ==============================================================
   12. MICROINTERAÇÕES COM O MOUSE (só computador, sem "menos movimento")
   - Botões magnéticos: acompanham levemente o cursor
   - Cards: luz suave seguindo o mouse
   (A inclinação 3D do logo do hero fica em animacoes.js)
   ============================================================== */
function initPointerEffects() {
  if (!finePointer.matches || reduceMotion.matches) return;

  document.querySelectorAll('.magnetic').forEach((btn) => {
    const strength = 0.22; // quanto o botão acompanha o cursor
    const max = 10;        // deslocamento máximo em px
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = Math.max(-max, Math.min(max, (e.clientX - (r.left + r.width / 2)) * strength));
      const dy = Math.max(-max, Math.min(max, (e.clientY - (r.top + r.height / 2)) * strength));
      btn.style.setProperty('--mx', dx.toFixed(1) + 'px');
      btn.style.setProperty('--my', dy.toFixed(1) + 'px');
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.setProperty('--mx', '0px');
      btn.style.setProperty('--my', '0px');
    });
  });

  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--x', (e.clientX - r.left).toFixed(0) + 'px');
      card.style.setProperty('--y', (e.clientY - r.top).toFixed(0) + 'px');
    });
  });
}
