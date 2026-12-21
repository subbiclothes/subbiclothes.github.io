function toggleMobileNav() {
  var m = document.getElementById('nav-mobile'), btn = document.getElementById('nav-hamburger'), icon = document.getElementById('nav-hamburger-icon');
  var open = m.classList.toggle('open');
  m.setAttribute('aria-hidden', !open);
  btn.setAttribute('aria-expanded', open);
  icon.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
}
function closeMobileNav() {
  var m = document.getElementById('nav-mobile');
  if (m && m.classList.contains('open')) toggleMobileNav();
}
document.addEventListener('click', function (e) {
  var nav = document.getElementById('site-nav');
  if (nav && !nav.contains(e.target)) closeMobileNav();
});
window.addEventListener('resize', function () {
  if (window.innerWidth > 640) closeMobileNav();
});

/* Screenshot slots: show a placeholder until the image file exists */
document.querySelectorAll('.shot img').forEach(function (img) {
  function missing() {
    var box = document.createElement('div');
    box.className = 'shot-missing';
    box.innerHTML = '<i class="fa-regular fa-image" aria-hidden="true"></i><span></span>';
    box.lastChild.textContent = 'Screenshot coming soon: ' + (img.alt || '');
    img.replaceWith(box);
  }
  if (img.complete && img.naturalWidth === 0) missing();
  else img.addEventListener('error', missing);
});
