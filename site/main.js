// Só melhorias: sem este arquivo o menu abre, os links funcionam e a flor aparece pronta.

// O menu é um popover do navegador; aqui ele prende o foco e fecha quando a pessoa escolhe um destino.
const menu = document.getElementById('menu')
menu.addEventListener('beforetoggle', (e) => {
  // Aberto, o foco fica entre o menu e a barra do topo; o que está atrás sai do caminho.
  for (const el of document.querySelectorAll('.pular, .marca, main, footer')) el.inert = e.newState === 'open'
})
menu.addEventListener('click', (e) => {
  if (e.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover()
})

// A flor é bordada uma vez, quando aparece na tela.
const flor = document.querySelector('.flor')
if ('IntersectionObserver' in window) {
  flor.classList.add('espera')
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return
    flor.classList.replace('espera', 'costura')
    obs.disconnect()
  }, { threshold: 0.4 }).observe(flor)
}

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
