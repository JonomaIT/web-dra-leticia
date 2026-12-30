// Só melhorias: sem este arquivo o menu abre, os links funcionam e a flor aparece pronta.

// Sem script, "Menu" é um link para #menu, e escolher outro destino o fecha. Aqui ele vira um popover:
// fecha com Esc ou toque fora e prende o foco.
if ('popover' in HTMLElement.prototype) {
  const menu = document.getElementById('menu')
  const close = () => { if (menu.matches(':popover-open')) menu.hidePopover() }
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'abre-menu'
  button.textContent = 'Menu'
  menu.popover = 'auto'
  button.popoverTargetElement = menu
  document.querySelector('.abre-menu').replaceWith(button)

  menu.addEventListener('beforetoggle', (e) => {
    // Aberto, o foco fica entre o menu e a barra do topo; o que está atrás sai do caminho.
    for (const el of document.querySelectorAll('.pular, .marca, main, footer')) el.inert = e.newState === 'open'
  })
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) close() })
  // A partir daqui o CSS mostra os links na barra: girar a tela com o menu aberto não pode travar a página.
  matchMedia('(min-width: 1024px)').addEventListener('change', close)
}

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
