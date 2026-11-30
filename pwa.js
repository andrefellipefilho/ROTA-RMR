// Recursos de PWA: registro do Service Worker, botão de instalação e aviso de conexão.
(function () {
  const $ = id => document.getElementById(id);

  // 1) Service Worker (exige HTTPS ou localhost)
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW não registrado:', err));
    });
  }

  // 2) Instalação
  let pedido = null;
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    pedido = e;
    if (!standalone) { $('instalar').hidden = false; $('btnInstalar').hidden = false; }
  });
  window.addEventListener('appinstalled', () => { $('instalar').hidden = true; pedido = null; });

  $('btnInstalar').onclick = async () => {
    if (!pedido) return;
    pedido.prompt();
    await pedido.userChoice;
    pedido = null;
    $('instalar').hidden = true;
  };
  $('btnFecharInstalar').onclick = () => { $('instalar').hidden = true; };

  // iPhone/iPad não têm o evento de instalação: mostramos a instrução manual.
  if (ios && !standalone) {
    $('instalar').hidden = false;
    $('dicaIos').hidden = false;
  }

  // 3) Indicador de conexão
  function rede() {
    const off = !navigator.onLine;
    $('rede').hidden = !off;
  }
  window.addEventListener('online', rede);
  window.addEventListener('offline', rede);
  rede();
})();
