/* ===== EDIT THESE TWO SETTINGS ===== */
const LINKEDIN_URL = '';        // e.g. 'https://www.linkedin.com/in/your-name/'
const FORMSPREE_ENDPOINT = '';  // e.g. 'https://formspree.io/f/abcdwxyz' (empty = open the visitor's email app)
/* =================================== */

const EMAIL = 'ajitakharel2@gmail.com';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

// LinkedIn: links appear only once a real profile URL is set
if (/^https:\/\/([a-z]+\.)?linkedin\.com\/in\/[^/]+/i.test(LINKEDIN_URL)) {
  $$('[data-linkedin]').forEach(a => { a.href = LINKEDIN_URL; });
  $$('[data-linkedin-wrap]').forEach(el => { el.hidden = false; });
  $$('[data-linkedin-text]').forEach(el => { el.textContent = 'View my profile'; });
}

// Mobile menu
const menu = $('#menu');
const menuBtn = $('.menu-btn');
function setMenu(open) {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
$('.logo').addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});
document.addEventListener('click', e => { if (!e.target.closest('.nav')) setMenu(false); });

// Active section highlighting and back-to-top button
const navLinks = $$('a', menu);
const sections = navLinks.map(a => $(a.getAttribute('href')));
const toTop = $('.to-top');
function onScroll() {
  const line = window.scrollY + window.innerHeight * 0.35;
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
  let current = 0;
  sections.forEach((s, i) => { if (s.offsetTop <= line) current = i; });
  if (atEnd) current = sections.length - 1;
  navLinks.forEach((a, i) => i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  toTop.classList.toggle('off', window.scrollY < 500);
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
onScroll();

// Entrance animations
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -40px' });
  $$('.reveal').forEach(el => io.observe(el));
} else {
  $$('.reveal').forEach(el => el.classList.add('in'));
}

// Resume preview, with a clear message if the PDF is missing
(async function resumePreview() {
  const view = $('#resume-view');
  const message = $('#resume-message');
  const src = view.dataset.src;

  // Browsers block file checks when index.html is opened straight from disk
  if (location.protocol !== 'file:') {
    try {
      const res = await fetch(src, { method: 'HEAD', cache: 'no-store' });
      if (res.status === 404) {
        message.textContent = 'The resume PDF has not been added yet. Site owner: place it at ' + src;
        $$('[data-resume]').forEach(a => {
          a.removeAttribute('href');
          a.setAttribute('aria-disabled', 'true');
        });
        return;
      }
    } catch (e) { /* offline or blocked: keep the buttons as they are */ }
  }

  // Many phone browsers cannot show a PDF inside a page
  if (navigator.pdfViewerEnabled === false) {
    message.textContent = 'This browser cannot preview PDFs inside a page. Tap "View Full Resume" to open it.';
    return;
  }
  const frame = document.createElement('iframe');
  frame.src = src + '#view=FitH';
  frame.title = "Preview of Ajita Kharel's resume";
  view.replaceChildren(frame);
})();

// Contact form
const form = $('#contact-form');
const status = $('#form-status');
const copyBtn = $('#copy-message');
const fields = ['name', 'email', 'subject', 'message'].map(id => document.getElementById(id));

function check(field) {
  const value = field.value.trim();
  let error = '';
  if (!value) error = 'Please enter your ' + field.id + '.';
  else if (field.id === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error = 'Please enter a valid email address.';
  field.setAttribute('aria-invalid', Boolean(error));
  document.getElementById(field.id + '-error').textContent = error;
  return !error;
}
fields.forEach(f => f.addEventListener('input', () => { if (f.getAttribute('aria-invalid') === 'true') check(f); }));

function say(text, bad) { status.textContent = text; status.classList.toggle('bad', Boolean(bad)); }
const values = () => Object.fromEntries(fields.map(f => [f.id, f.value.trim()]));
const bodyText = v => `${v.message}\n\nFrom: ${v.name}\nReply to: ${v.email}`;

form.addEventListener('submit', async e => {
  e.preventDefault();
  say('');
  const bad = fields.filter(f => !check(f));
  if (bad.length) { say('Please fix the highlighted fields.', true); bad[0].focus(); return; }
  const v = values();

  if (FORMSPREE_ENDPOINT) {
    const button = $('button[type=submit]', form);
    button.disabled = true;
    say('Sending…');
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      say('Thank you. Your message has been sent.');
    } catch (err) {
      say('Sorry, the message could not be sent. Please email ' + EMAIL + '.', true);
      copyBtn.hidden = false;
    }
    button.disabled = false;
    return;
  }

  window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(v.subject)}&body=${encodeURIComponent(bodyText(v))}`;
  say('Your email app should open with the message ready. Press send there to deliver it. If nothing opens, copy it and email ' + EMAIL + '.');
  copyBtn.hidden = false;
});

copyBtn.addEventListener('click', async () => {
  const v = values();
  try {
    await navigator.clipboard.writeText(`To: ${EMAIL}\nSubject: ${v.subject}\n\n${bodyText(v)}`);
    say('Message copied. Paste it into an email to ' + EMAIL + '.');
  } catch (e) {
    say('Could not copy. Please select your message and copy it.', true);
  }
});

$('#year').textContent = new Date().getFullYear();
