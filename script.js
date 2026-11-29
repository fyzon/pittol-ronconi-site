/* ==============================================================
   PITTOL RONCONI CONTABILIDADE — Scripts
   JavaScript puro, sem dependências (exceto os ícones Lucide).
   ============================================================== */

/* ---------- Configurações fáceis de editar ---------- */
const CONFIG = {
  whatsapp: '5527999884683', // número com DDI 55 + DDD, só dígitos
  cookieKey: 'pr_cookies_ok' // nome usado para lembrar que o aviso foi aceito
};

document.addEventListener('DOMContentLoaded', () => {
  /* ---------- 1. Ícones Lucide ---------- */
  if (window.lucide) window.lucide.createIcons();

  /* ---------- 2. Header: sombra ao rolar ---------- */
  const header = document.getElementById('header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- 3. Menu hambúrguer (celular) ---------- */
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');

  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  };

  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  // Fecha o menu ao clicar em um link
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
  // Fecha com a tecla Esc
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ---------- 4. Destaca no menu a seção visível ---------- */
  const navLinks = [...document.querySelectorAll('.nav__link')];
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + entry.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- 5. Animações de entrada ao rolar ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => revealer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- 6. FAQ: mantém só uma pergunta aberta por vez ---------- */
  const faqItems = document.querySelectorAll('.faq__item');
  faqItems.forEach((item) => {
    item.addEventListener('toggle', () => {
      if (item.open) faqItems.forEach((other) => { if (other !== item) other.open = false; });
    });
  });

  /* ---------- 7. Máscara simples de telefone: (27) 99999-9999 ---------- */
  const phoneInput = document.getElementById('telefone');
  phoneInput.addEventListener('input', () => {
    let d = phoneInput.value.replace(/\D/g, '').slice(0, 11);
    if (d.length > 10) d = d.replace(/^(\d{2})(\d{5})(\d{0,4})$/, '($1) $2-$3');
    else if (d.length > 6) d = d.replace(/^(\d{2})(\d{4})(\d{0,4})$/, '($1) $2-$3');
    else if (d.length > 2) d = d.replace(/^(\d{2})(\d{0,5})$/, '($1) $2');
    else if (d.length > 0) d = d.replace(/^(\d{0,2})$/, '($1');
    phoneInput.value = d;
  });

  /* ---------- 8. Formulário → WhatsApp ----------
     Valida os campos, monta a mensagem e abre o WhatsApp com o texto. */
  const form = document.getElementById('quoteForm');

  const showError = (field, msg) => {
    const el = document.getElementById(field.id + '-erro');
    if (el) el.textContent = msg;
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) field.setAttribute('aria-describedby', field.id + '-erro');
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = form.nome;
    const tel = form.telefone;
    const email = form.email;
    const tipo = form.tipo;
    const msg = form.mensagem;
    let firstInvalid = null;

    const check = (field, condition, message) => {
      showError(field, condition ? '' : message);
      if (!condition && !firstInvalid) firstInvalid = field;
    };

    check(nome, nome.value.trim().length >= 2, 'Informe seu nome.');
    check(tel, tel.value.replace(/\D/g, '').length >= 10, 'Informe um telefone com DDD.');
    check(email, !email.value.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()), 'Informe um e-mail válido.');
    check(tipo, tipo.value !== '', 'Selecione o tipo de cliente.');

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // Texto que chega no WhatsApp do escritório
    const linhas = [
      'Olá! Vim pelo site e gostaria de um orçamento.',
      '',
      `*Nome:* ${nome.value.trim()}`,
      `*Telefone:* ${tel.value.trim()}`,
      email.value.trim() ? `*E-mail:* ${email.value.trim()}` : null,
      `*Tipo de cliente:* ${tipo.value}`,
      msg.value.trim() ? `*Mensagem:* ${msg.value.trim()}` : null
    ].filter((l) => l !== null);

    const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(linhas.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
  });

  /* ---------- 9. Aviso de cookies / LGPD ---------- */
  const banner = document.getElementById('cookieBanner');
  let accepted = false;
  try { accepted = localStorage.getItem(CONFIG.cookieKey) === '1'; } catch (err) { /* navegação privada */ }
  if (!accepted) banner.hidden = false;

  document.getElementById('cookieAccept').addEventListener('click', () => {
    try { localStorage.setItem(CONFIG.cookieKey, '1'); } catch (err) { /* ignora */ }
    banner.hidden = true;
  });
});
