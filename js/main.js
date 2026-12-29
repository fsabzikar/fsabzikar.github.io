/* Mobile menu */
{
  const burger = document.getElementById('burger'), menu = document.getElementById('menu');
  const set = open => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => set(!menu.classList.contains('open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { set(false); burger.focus(); }
  });
}
