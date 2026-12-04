/* Conjunto de ícones próprio do Leonida 100%.
 *
 * Estilo inspirado na linguagem visual dos mapas do GTA (selos chapados com contorno preto
 * grosso e pictograma em negrito), desenhado do zero para este projeto — nenhum desenho foi
 * copiado de outros sites. Cada pictograma ocupa uma caixa 24x24 e é preenchido com a cor
 * atual (preto dentro dos selos).
 *
 * Formas de selo por família, para reconhecer o tipo mesmo de longe:
 *   circle  = colecionáveis           square = atividades, serviços, veículos
 *   octagon = operações de gangue     diamond = roubos          star = meus marcadores
 */
(function (App) {
  "use strict";

  const G = {
    // ---------- colecionáveis ----------
    meteor: '<path d="M14.5 6.5l5 2.5 1 5.5-3.5 4.5-5.5.5-4-3.5.5-5z"/><path d="M3 3l6 4M2 8l5 2M7 2l3 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    flamingo: '<path d="M9 3.2c2.2-1 4.2.5 3.6 2.6-.4 1.4-2 2.4-2.2 4 .6-.4 1.6-.6 2.8-.6 3.6 0 6.3 2 6.3 4.6 0 2.1-1.8 3.6-4.3 4.1V22h-1.6v-4h-1.4v4h-1.6v-4.6c-2.2-.9-3.4-2.6-3.1-4.6.2-2 2.3-3.7 2.6-5.5.2-1-.5-1.6-1.3-1.3L6.6 6.6 5 6z"/>',
    card: '<rect x="3" y="5.5" width="11" height="15" rx="1.6" transform="rotate(-12 8.5 13)"/><rect x="10" y="3.5" width="11" height="15" rx="1.6" transform="rotate(10 15.5 11)" fill="#fff" stroke="currentColor" stroke-width="1.8"/><path d="M15.4 8l1.6 2.5-1.6 2.5-1.6-2.5z" transform="rotate(10 15.5 11)"/>',
    camera: '<path fill-rule="evenodd" d="M8.5 5l1.5-2h4l1.5 2H20a2 2 0 012 2v11a2 2 0 01-2 2H4a2 2 0 01-2-2V7a2 2 0 012-2zM12 17.5a4.5 4.5 0 100-9 4.5 4.5 0 000 9zm0-2.3a2.2 2.2 0 110-4.4 2.2 2.2 0 010 4.4z"/>',
    diver: '<path fill-rule="evenodd" d="M3 8h18v5.5a3 3 0 01-3 3h-2.2l-1.6-2h-4.4l-1.6 2H6a3 3 0 01-3-3zm2.3 2.2v3.1c0 .5.4.9.9.9h1.6l1.6-2h6.4l1.6 2h1.6c.5 0 .9-.4.9-.9v-3.1z"/><circle cx="18" cy="20" r="1.6"/><circle cx="14.5" cy="21.5" r="1"/><path d="M20 4v4" stroke="currentColor" stroke-width="2.2"/>',
    book: '<path d="M2 5c3.5-1 7 0 9.2 1.6V21C9 19.4 5.5 18.6 2 19.4zM22 5c-3.5-1-7 0-9.2 1.6V21c2.2-1.6 5.7-2.4 9.2-1.6z"/>',
    magazine: '<path fill-rule="evenodd" d="M5 2h14a1 1 0 011 1v18a1 1 0 01-1 1H5a1 1 0 01-1-1V3a1 1 0 011-1zm2 3v6h10V5zm0 8v1.8h10V13zm0 3.6v1.8h7v-1.8z"/>',
    swap: '<path d="M4 3h7v12H4z"/><path d="M13 9h7v12h-7z"/><path d="M14 5.5h4l-1.5-1.8M10 18.5H6l1.5 1.8" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    note: '<path d="M9 4l11-2.5v13.3a3.2 3.2 0 11-2.2-3V6.3L11.2 7.8v9.5A3.2 3.2 0 119 14.3z"/>',
    mural: '<path fill-rule="evenodd" d="M2 4h20v16H2zm2.4 2.4v11.2h15.2V6.4z"/><path d="M5.5 16.5l4-5.5 3 3.8 2-2.3 3.5 4z"/><circle cx="15.5" cy="9" r="1.6"/>',
    watch: '<path d="M8 1.5h8l.8 4.2H7.2zM8 22.5h8l.8-4.2H7.2z"/><path fill-rule="evenodd" d="M12 4.5a7.5 7.5 0 110 15 7.5 7.5 0 010-15zm0 2.3a5.2 5.2 0 100 10.4 5.2 5.2 0 000-10.4z"/><path d="M12 8.5V12l2.4 1.6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    pistol: '<path d="M2 6.5h19.5v4.2H13l-.6 1.6h-2.8l-1.4 3.4L7.4 21H3l2.2-7.3L4 10.7H2z"/><path d="M10.4 12.3l-.4 1.9h1.6" stroke="currentColor" stroke-width="1.4" fill="none"/>',
    shirt: '<path d="M8.5 2.5L2 6l2.5 5L7 9.8V21.5h10V9.8l2.5 1.2L22 6l-6.5-3.5c-.4 1.6-1.8 2.7-3.5 2.7S8.9 4.1 8.5 2.5z"/>',
    package: '<path fill-rule="evenodd" d="M12 1.5l9.5 4.8v11.4L12 22.5l-9.5-4.8V6.3zm0 2.6L6 7.1l6 3 6-3z"/><path d="M11 13.5c0-1.2 2.4-1.3 2.4-2.6 0-.9-.7-1.4-1.4-1.4-.8 0-1.5.5-1.6 1.3" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="12.1" cy="16" r=".9" fill="#fff"/>',
    bottle: '<path d="M9.5 1.5h5v2h-.8v3.3c2.4 1 4 3.2 4 5.8v9.9H6.3v-9.9c0-2.6 1.6-4.8 4-5.8V3.5h-.8z"/><path d="M8.5 13h7v5h-7z" fill="#fff"/>',
    gift: '<path d="M3 9h18v4H3zM4.5 14h15v8h-15z"/><path d="M12 9c-2-4-6-5-6.5-2.8C5.1 8.3 9 9 12 9c3 0 6.9-.7 6.5-2.8C18 4 14 5 12 9z" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M11 9h2v13h-2z" fill="#fff"/>',
    bin: '<path d="M3 5h18v2.5H3zM9 2h6v2.5H9zM5 9h14l-1.3 13H6.3z"/><path d="M9.5 11.5v8M14.5 11.5v8" stroke="#fff" stroke-width="1.6"/>',
    egg: '<path d="M12 2c4.2 0 7.5 7 7.5 12 0 4.6-3.4 8-7.5 8S4.5 18.6 4.5 14C4.5 9 7.8 2 12 2z"/><path d="M5.5 13l3-2 3 2 3-2 3 2 2-1.3" stroke="#fff" stroke-width="1.6" fill="none"/>',
    chest: '<path d="M3 9.5C3 5.5 6 3.5 12 3.5s9 2 9 6z"/><path fill-rule="evenodd" d="M3 10.5h18V21H3zm7 2v3.5h4V12.5z"/><path d="M3 10h18" stroke="#fff" stroke-width="1.2"/>',
    coin: '<path fill-rule="evenodd" d="M12 2a10 10 0 110 20 10 10 0 010-20zm0 2.6a7.4 7.4 0 100 14.8 7.4 7.4 0 000-14.8z"/><path d="M12 6.5l1.6 3.4 3.7.4-2.7 2.6.7 3.7L12 14.8l-3.3 1.8.7-3.7-2.7-2.6 3.7-.4z"/>',
    anchor: '<path fill-rule="evenodd" d="M12 1.5a3 3 0 011.3 5.7v2.1h3.2v2.4h-3.2v8.1c2.6-.4 4.6-2.2 5.3-4.6l-2-.5 4-3.5 1.2 5.2-1.6-.4c-1.2 4-4.8 6.5-8.2 6.5s-7-2.5-8.2-6.5l-1.6.4 1.2-5.2 4 3.5-2 .5c.7 2.4 2.7 4.2 5.3 4.6v-8.1H7.5V9.3h3.2V7.2A3 3 0 0112 1.5zm0 2a1 1 0 100 2 1 1 0 000-2z"/>',
    sofa: '<path d="M5 6h14a2 2 0 012 2v4H3V8a2 2 0 012-2z"/><path d="M1.5 11a2 2 0 014 0v3h13v-3a2 2 0 014 0v7H1.5z"/><path d="M3.5 18h2.5v3H3.5zM18 18h2.5v3H18z"/>',
    // ---------- acrobacias / atividades ----------
    ramp: '<path d="M2 20h20v2H2z"/><path d="M3 19L15 11v8z"/><circle cx="17" cy="6" r="2.4"/><path d="M14.5 9.5l5-2.5M12 5l2 1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    bridge: '<path d="M1 8h22v2.5H1z"/><path fill-rule="evenodd" d="M2 10.5h20V22h-3.5v-2.5a6.5 6.5 0 00-13 0V22H2z"/><path d="M4 8V4M8 8V5.5M12 8V4.5M16 8V5.5M20 8V4" stroke="currentColor" stroke-width="1.6"/>',
    plane: '<path d="M12 1.5c1.1 0 1.8 1.2 1.8 2.6V9l8.2 4.6v2.3l-8.2-2.4v4.9l2.4 1.8V22l-4.2-1.2L7.8 22v-1.8l2.4-1.8v-4.9L2 15.9v-2.3L10.2 9V4.1c0-1.4.7-2.6 1.8-2.6z"/>',
    knife: '<path d="M2 12l7.5-9h3v18h-3z"/><path d="M14 6h8v2h-8zM14 11h8v2h-8zM14 16h8v2h-8z"/>',
    parachute: '<path d="M2 11C2 5.5 6.5 2 12 2s10 3.5 10 9c-1.4-1.2-3-1.2-4.4 0-1.4-1.2-3.2-1.2-4.6 0h-2c-1.4-1.2-3.2-1.2-4.6 0C5 9.8 3.4 9.8 2 11z"/><path d="M3 11l8 8M21 11l-8 8M8.5 11l3 8M15.5 11l-3 8" stroke="currentColor" stroke-width="1.3" fill="none"/><rect x="10" y="18" width="4" height="4.5" rx="1"/>',
    lotus: '<path d="M12 3c2.2 2 3.3 4.6 3.3 7.3S14.2 15 12 16.5c-2.2-1.5-3.3-3.5-3.3-6.2S9.8 5 12 3z"/><path d="M2 9c3.6 0 7.4 2.7 8.6 7.4C6.4 16.3 3 13.4 2 9zM22 9c-3.6 0-7.4 2.7-8.6 7.4C17.6 16.3 21 13.4 22 9z"/><path d="M3 19.5h18v2H3z"/>',
    fish: '<path d="M2 12c3-4.5 8-6 12.5-4.2L19 4.5V19.5l-4.5-3.3C10 18 5 16.5 2 12z"/><circle cx="7" cy="11" r="1.2" fill="#fff"/><path d="M19.5 12h3" stroke="currentColor" stroke-width="2"/>',
    crosshair: '<path fill-rule="evenodd" d="M12 3a9 9 0 110 18 9 9 0 010-18zm0 2.4a6.6 6.6 0 100 13.2 6.6 6.6 0 000-13.2z"/><path d="M11 0h2v8h-2zM11 16h2v8h-2zM0 11h8v2H0zM16 11h8v2h-8z"/><circle cx="12" cy="12" r="1.8"/>',
    target: '<path fill-rule="evenodd" d="M12 2a10 10 0 110 20 10 10 0 010-20zm0 2.5a7.5 7.5 0 100 15 7.5 7.5 0 000-15zm0 2.5a5 5 0 110 10 5 5 0 010-10zm0 2.4a2.6 2.6 0 100 5.2 2.6 2.6 0 000-5.2z"/>',
    joystick: '<circle cx="12" cy="5" r="3.5"/><path d="M11 8h2v7h-2z"/><path d="M3 15h18a1.5 1.5 0 011.5 1.5V21H1.5v-4.5A1.5 1.5 0 013 15z"/><circle cx="18" cy="13" r="1.6"/>',
    basketball: '<path fill-rule="evenodd" d="M12 2a10 10 0 110 20 10 10 0 010-20z"/><path d="M2.5 12h19M12 2.3v19.4M5.2 4.8c3 2.5 3 11.9 0 14.4M18.8 4.8c-3 2.5-3 11.9 0 14.4" stroke="#fff" stroke-width="1.5" fill="none"/>',
    eightball: '<path fill-rule="evenodd" d="M12 2a10 10 0 110 20 10 10 0 010-20zm0 5.2a4.6 4.6 0 100 9.2 4.6 4.6 0 000-9.2z"/><text x="12" y="14.6" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="7.5" text-anchor="middle">8</text>',
    golf: '<path d="M7 1.5h2V21H7z"/><path d="M9 2l10 3.8L9 9.6z"/><ellipse cx="12" cy="21.3" rx="9" ry="1.8"/><circle cx="16" cy="17.5" r="2"/>',
    dumbbell: '<path d="M1.5 9.5h2v5h-2zM4 6.5h3.5v11H4zM16.5 6.5H20v11h-3.5zM20.5 9.5h2v5h-2zM7.5 10.8h9v2.4h-9z"/>',
    carfront: '<path fill-rule="evenodd" d="M5.5 4.5h13l2.2 6.5h.8a1 1 0 011 1v6.5h-2.5v2.5h-3.5v-2.5h-9v2.5H4v-2.5H1.5V12a1 1 0 011-1h.8zm1.7 2.3L5.8 11h12.4l-1.4-4.2zM4.5 13v2.5h3.5V13zm11.5 0v2.5h3.5V13z"/>',
    alert: '<path fill-rule="evenodd" d="M12 1.5l11 19.5H1zm-1.4 6.3l.4 7.2h2l.4-7.2zM12 16.3a1.5 1.5 0 100 3 1.5 1.5 0 000-3z"/>',
    skull: '<path fill-rule="evenodd" d="M12 2c5 0 8.5 3.4 8.5 8 0 2.6-1.2 4.5-3 5.6V19H6.5v-3.4C4.7 14.5 3.5 12.6 3.5 10c0-4.6 3.5-8 8.5-8zM8.5 9a2.2 2.2 0 100 4.4 2.2 2.2 0 000-4.4zm7 0a2.2 2.2 0 100 4.4 2.2 2.2 0 000-4.4zM12 13.6l-1.4 2.2h2.8z"/><path d="M7.5 19.5h2v2.5h-2zM11 19.5h2v2.5h-2zM14.5 19.5h2v2.5h-2z"/>',
    checker: '<path d="M4 2h2v20H4z"/><path fill-rule="evenodd" d="M6 3h15v11H6zm0 0v3.7h3.75V3zm7.5 0v3.7h3.75V3zM9.75 6.7v3.6h3.75V6.7zm7.5 0v3.6H21V6.7zM6 10.3V14h3.75v-3.7zm7.5 0V14h3.75v-3.7z"/>',
    stopwatch: '<path d="M9.5 1h5v2.2h-5z"/><path fill-rule="evenodd" d="M12 4a9 9 0 110 18 9 9 0 010-18zm0 2.4a6.6 6.6 0 100 13.2 6.6 6.6 0 000-13.2z"/><path d="M11 8h2v5.5h-2z"/><path d="M18 4.5l2.5 2.5" stroke="currentColor" stroke-width="2.2"/>',
    drone: '<circle cx="5" cy="5" r="3.5"/><circle cx="19" cy="5" r="3.5"/><circle cx="5" cy="19" r="3.5"/><circle cx="19" cy="19" r="3.5"/><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.8"/><rect x="9" y="9" width="6" height="6" rx="1.5"/>',
    // ---------- roubos ----------
    bank: '<path d="M12 1.5l10.5 5.5v2.5h-21V7z"/><path d="M3.5 11h3v7.5h-3zM8.8 11h3v7.5h-3zM14.2 11h3v7.5h-3zM17.5 11h3v7.5h-3z"/><path d="M1.5 19.5h21V22h-21z"/>',
    vault: '<path fill-rule="evenodd" d="M2 3h20v16H2zm10 3a5 5 0 100 10 5 5 0 000-10zm0 2.5a2.5 2.5 0 110 5 2.5 2.5 0 010-5z"/><path d="M4 19.5h3v2.5H4zM17 19.5h3v2.5h-3z"/><path d="M12 6v-1M17 11h1M12 16v1M7 11H6" stroke="currentColor" stroke-width="1.6"/>',
    cash: '<path fill-rule="evenodd" d="M1.5 5h21v14h-21zm10.5 3a4 4 0 100 8 4 4 0 000-8z"/><text x="12" y="14.4" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="6.2" text-anchor="middle">$</text>',
    diamond: '<path d="M6.5 3h11L22 9l-10 12.5L2 9z"/><path d="M2 9h20M9 3l3 6 3-6M12 9v12" stroke="#fff" stroke-width="1.2" fill="none"/>',
    store: '<path d="M2 3h20l1 6.5c0 1.6-1.3 2.5-2.8 2.5S17.5 11 17.5 9.5c0 1.5-1.3 2.5-2.8 2.5S12 11 12 9.5C12 11 10.7 12 9.2 12S6.5 11 6.5 9.5C6.5 11 5.3 12 3.8 12S1 11.1 1 9.5z"/><path fill-rule="evenodd" d="M3 13h18v9H3zm2.5 2.5V22h4.5v-6.5zm7.5 0v4h5.5v-4z"/>',
    burger: '<path d="M2.5 10c0-4.2 4.3-7 9.5-7s9.5 2.8 9.5 7z"/><path d="M1.5 11.5h21v2.6l-3.5 1.4-3.5-1.4-3.5 1.4-3.5-1.4L5 15.5l-3.5-1.4z"/><path d="M2.5 17h19v1.5c0 1.9-1.6 3.5-3.5 3.5H6c-1.9 0-3.5-1.6-3.5-3.5z"/>',
    safe: '<path fill-rule="evenodd" d="M2.5 2h19v18h-19zm2.5 2.5v13h14v-13zm7 2.5a3.5 3.5 0 110 7 3.5 3.5 0 010-7z"/><path d="M4 20.5h3V22H4zM17 20.5h3V22h-3z"/><path d="M16.5 8.5v4" stroke="currentColor" stroke-width="2"/>',
    atm: '<path fill-rule="evenodd" d="M2 2h20v13H2zm3 3v2h14V5z"/><path d="M6 15h12v7H6z"/><text x="12" y="13.3" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="5" text-anchor="middle" fill="#fff">ATM</text>',
    flask: '<path d="M8.5 1.5h7v2h-1v5.4l6.2 10.4A2 2 0 0119 22.5H5a2 2 0 01-1.7-3.2l6.2-10.4V3.5h-1z"/><path d="M6.5 16h11" stroke="#fff" stroke-width="1.6"/>',
    moneybag: '<path d="M8 2h8l-2 4h-4z"/><path d="M10 6.5h4c4 2 7 6.5 7 10.5 0 3-2.2 5-5 5H8c-2.8 0-5-2-5-5 0-4 3-8.5 7-10.5z"/><text x="12" y="18.5" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="8" text-anchor="middle" fill="#fff">$</text>',
    phone: '<path fill-rule="evenodd" d="M7 1h10a2 2 0 012 2v18a2 2 0 01-2 2H7a2 2 0 01-2-2V3a2 2 0 012-2zm.5 3v14h9V4zM12 19.3a1.2 1.2 0 100 2.4 1.2 1.2 0 000-2.4z"/>',
    // ---------- veículos ----------
    sportscar: '<path fill-rule="evenodd" d="M1.5 13.5c0-1.2.8-2 2-2.3l4.3-1C9.5 8 12 7 15 7c2.7 0 4.6 1.6 5.6 3.8 1.2.2 1.9 1.1 1.9 2.2V17H20a3 3 0 00-6 0h-4a3 3 0 00-6 0H1.5zm9.2-2.7L13.5 9c-1.6 0-2.8.6-3.6 1.8z"/><circle cx="7" cy="17.3" r="2.2"/><circle cx="17" cy="17.3" r="2.2"/>',
    classiccar: '<path d="M2 13l1.5-3.5h4L10 6h6l2.6 3.5h2.4L22 13v4h-2a3 3 0 00-6 0h-4a3 3 0 00-6 0H2z"/><circle cx="7" cy="17.3" r="2.2"/><circle cx="17" cy="17.3" r="2.2"/><path d="M11 7.6h4.3l1.7 2H11z" fill="#fff"/>',
    list: '<path fill-rule="evenodd" d="M4 2h16v20H4zm3 4v2h2V6zm4 0v2h6V6zm-4 5v2h2v-2zm4 0v2h6v-2zm-4 5v2h2v-2zm4 0v2h6v-2z"/>',
    truck: '<path d="M1.5 5h12v11h-12zM14.5 9h4.5l3.5 4v3h-8z"/><circle cx="6" cy="18" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="M16 10.5h2.4l1.8 2.2H16z" fill="#fff"/>',
    spray: '<path d="M7 7h8v15H7zM8.5 3h5v3h-5z"/><path d="M15 4.5h2M18.5 2.5l1.5-1M18.5 6.5l1.5 1M19 4.5h2.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M8.5 12h5v4h-5z" fill="#fff"/>',
    wrench: '<path d="M21.5 6.5a5.5 5.5 0 01-7.3 5.2L5.5 20.4a2.1 2.1 0 01-3-3l8.7-8.7A5.5 5.5 0 0117.5 1.5L14 5l1 4 4 1z"/>',
    fuel: '<path fill-rule="evenodd" d="M3 2h11v20H3zm2.5 2.5v5h6v-5z"/><path d="M14 8h2.5c1 0 1.5.7 1.5 1.5v8a1.5 1.5 0 003 0V7.5L18 4.5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    drops: '<path d="M8 2c2.6 3.6 4.5 6.3 4.5 8.7a4.5 4.5 0 01-9 0C3.5 8.3 5.4 5.6 8 2zM16.5 9c2.2 3 3.8 5.2 3.8 7.3a3.8 3.8 0 01-7.6 0c0-2.1 1.6-4.3 3.8-7.3z"/>',
    plug: '<path d="M8 1.5h2.2v5H8zM13.8 1.5H16v5h-2.2z"/><path d="M5 7h14v4a7 7 0 01-5.6 6.9V22h-2.8v-4.1A7 7 0 015 11z"/><path d="M12.8 8.5l-3 4.5h3l-1.6 3.5" stroke="#fff" stroke-width="1.4" fill="none"/>',
    garage: '<path d="M12 1.5l11 6v2.5h-2V22H3V10H1V7.5z"/><path d="M6 12h12v2H6zM6 15.5h12v2H6zM6 19h12v2H6z" fill="#fff"/>',
    bus: '<path fill-rule="evenodd" d="M5 1.5h14a2 2 0 012 2v15.5h-1.5V22h-3v-3h-9v3h-3v-3H3V3.5a2 2 0 012-2zM5.5 5v6.5h13V5zM7 14a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm10 0a1.5 1.5 0 100 3 1.5 1.5 0 000-3z"/>',
    train: '<path fill-rule="evenodd" d="M6 1.5h12a3 3 0 013 3v12a2.5 2.5 0 01-2.5 2.5l2 3.5h-2.8l-2-3.5H8.3l-2 3.5H3.5l2-3.5A2.5 2.5 0 013 16.5v-12a3 3 0 013-3zM5.5 5v5.5h13V5zM7.5 13a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm9 0a1.5 1.5 0 100 3 1.5 1.5 0 000-3z"/>',
    ferry: '<path d="M8 3h5v4H8zM5 8h12l1.5 4H3.5z"/><path d="M1 13h22l-3 6H4z"/><path d="M1 21.5c2 0 2-1.2 4-1.2s2 1.2 4 1.2 2-1.2 4-1.2 2 1.2 4 1.2 2-1.2 4-1.2" stroke="currentColor" stroke-width="1.6" fill="none"/>',
    key: '<path fill-rule="evenodd" d="M7.5 3a6 6 0 015.6 8.2l9.4 9.3V23h-4v-2h-2v-2h-2l-2.4-2.4A6 6 0 117.5 3zm-1 3.5a2 2 0 100 4 2 2 0 000-4z"/>',
    helipad: '<path fill-rule="evenodd" d="M12 1.5a10.5 10.5 0 110 21 10.5 10.5 0 010-21zm0 2.5a8 8 0 100 16 8 8 0 000-16z"/><path d="M7.5 6.5h2.6v4.2h3.8V6.5h2.6v11h-2.6v-4.4h-3.8v4.4H7.5z"/>',
    sailboat: '<path d="M11 1.5v14H3z"/><path d="M13 4c4 2.5 6.5 6.7 7 11.5h-7z"/><path d="M1.5 17h21l-3 5h-15z"/>',
    takeoff: '<path d="M2 19.5h20V22H2z"/><path d="M1.5 12.2l2-1 3 1.8 4.4-1.6L6 4.6l2.4-.9 8 5.6 4.2-1.6c1.2-.4 2.4.1 2.8 1 .3.9-.3 1.8-1.5 2.3L5.4 17.4z"/>',
    // ---------- serviços ----------
    house: '<path d="M12 1.5l11 9.5h-3V22h-5.5v-6.5h-5V22H4V11H1z"/>',
    cocktail: '<path d="M2 3h20l-8.6 9.6V19h4.6v3H6v-3h4.6v-6.4z"/><path d="M18 1l-3 5" stroke="currentColor" stroke-width="1.8"/>',
    disco: '<path fill-rule="evenodd" d="M12 4a9 9 0 110 18 9 9 0 010-18z"/><path d="M11 0h2v4h-2z"/><path d="M3.3 11h17.4M3.3 15h17.4M12 4c-2.5 2.5-3.5 5.5-3.5 9s1 6.5 3.5 9M12 4c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9" stroke="#fff" stroke-width="1.2" fill="none"/>',
    hanger: '<path d="M12 6.5V5a2 2 0 112 2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 6.8L1.6 15.3c-1 .8-.4 2.2.8 2.2h19.2c1.2 0 1.8-1.4.8-2.2zM12 9.7L5.2 15h13.6z" fill-rule="evenodd"/>',
    shoe: '<path d="M2 7h5.5c.5 2 2.3 3 4.5 3l3.6 1.6c3.6.6 6.4 2.4 6.4 5.4v2.5H2z"/><path d="M2 20.5h20V22H2z"/><path d="M10 11.5l1.5-1.6M12.5 12.5l1.5-1.6" stroke="#fff" stroke-width="1.3"/>',
    scissors: '<path fill-rule="evenodd" d="M6 13.5a4 4 0 110 8 4 4 0 010-8zm0 2.2a1.8 1.8 0 100 3.6 1.8 1.8 0 000-3.6zM6 2.5a4 4 0 110 8 4 4 0 010-8zm0 2.2a1.8 1.8 0 100 3.6 1.8 1.8 0 000-3.6z"/><path d="M8.8 9.2L22 19M8.8 14.8L22 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    tattoo: '<path d="M19.5 1.5l3 3-9.5 9.5-3-3z"/><path d="M9 12l3 3-4.5 4.5-3-3z"/><path d="M4.5 16.5L1.5 22.5l6-3" /><path d="M14.5 3.5l6 6" stroke="#fff" stroke-width="1.2"/>',
    headphones: '<path d="M3 14v-2a9 9 0 0118 0v2" stroke="currentColor" stroke-width="2.6" fill="none"/><path d="M2 13.5h5.5v9H4a2 2 0 01-2-2zM16.5 13.5H22v7a2 2 0 01-2 2h-3.5z"/>',
    coffee: '<path d="M3 8h14v7a6 6 0 01-6 6H9a6 6 0 01-6-6z"/><path d="M17 10h1.5a3 3 0 010 6H16.5" stroke="currentColor" stroke-width="2.2" fill="none"/><path d="M7 1.5c-1 1.3 1 2.2 0 3.5M11 1.5c-1 1.3 1 2.2 0 3.5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M2 22h16v1.5H2z"/>',
    hotdog: '<path d="M4 10.5C2.3 10.5 1 11.8 1 13.5S2.3 16.5 4 16.5h16c1.7 0 3-1.3 3-3s-1.3-3-3-3z"/><rect x="2.5" y="7.5" width="19" height="5" rx="2.5"/><path d="M5 10c1-1.2 2-1.2 3 0s2 1.2 3 0 2-1.2 3 0 2 1.2 3 0 2-1.2 2.5 0" stroke="#fff" stroke-width="1.3" fill="none"/>',
    shield: '<path d="M12 1.5l9 3.5v6.5c0 5.4-3.8 9.5-9 11-5.2-1.5-9-5.6-9-11V5z"/><path d="M12 6l1.6 3.4 3.7.4-2.7 2.6.7 3.7L12 14.3l-3.3 1.8.7-3.7-2.7-2.6 3.7-.4z" fill="#fff"/>',
    cross: '<path d="M8.5 2h7v6.5H22v7h-6.5V22h-7v-6.5H2v-7h6.5z"/>',
    flame: '<path d="M12 1.5c1 4 6.5 6.4 6.5 12.5a6.5 6.5 0 01-13 0c0-3.3 2-5 2.8-7.2.7 1.6 1.4 2.6 2.4 3C10.4 7.3 10.8 4.2 12 1.5z"/><path d="M12 13.5c1.4 1.8 2.4 3 2.4 4.6a2.4 2.4 0 01-4.8 0c0-1.6 1-2.8 2.4-4.6z" fill="#fff"/>',
    backpack: '<path d="M9 1.5h6v3H9z"/><path d="M6.5 4.5h11a3 3 0 013 3V22h-17V7.5a3 3 0 013-3z"/><path d="M7 12h10v5H7z" fill="#fff"/>',
    dot: '<circle cx="12" cy="12" r="5"/>',
    star: '<path d="M12 1.5l3.2 6.6 7.3 1-5.3 5.1 1.3 7.3L12 18l-6.5 3.5 1.3-7.3-5.3-5.1 7.3-1z"/>',
  };

  // Categoria -> pictograma.
  const CAT_GLYPH = {
    meteorite: "meteor", cocaine_flamingo: "flamingo", underwater: "diver", magazine: "book", style_magazine: "magazine",
    book_swap: "swap", playlist: "note", mural_1010: "mural", luxury_watch: "watch", unique_weapon: "pistol",
    unique_clothing: "shirt", hidden_package: "package", message_bottle: "bottle", loot_box: "gift", scoop: "bin", easter_egg: "egg",
    kenton_treasure: "chest", gold_doubloon: "coin", shipwreck: "anchor",
    waink_landmark: "camera", waink_curiosity: "camera", waink_sculpture: "camera", waink_peewee: "camera", waink_noflusher: "camera",
    ahol_street_art: "sofa",
    stunt_jump: "ramp", under_bridge: "bridge", knife_flight: "knife", base_jump: "parachute",
    meditation: "lotus", fishing: "fish", hunting: "crosshair", shooting_range: "target", arcade: "joystick", basketball: "basketball",
    pool: "eightball", golf: "golf", mini_golf: "golf", gym: "dumbbell", car_meet: "carfront", random_event: "alert", gang_compound: "skull",
    race: "checker", race_challenge: "stopwatch", drone_race: "drone",
    bank: "bank", big_bank: "vault", payday: "cash", smash_grab: "diamond", convenience: "store", fast_food: "burger",
    liquor: "bottle", safe: "safe", atm_towable: "atm", kitty_litter: "flask", fence: "moneybag", contact: "phone",
    standout_vehicle: "sportscar", wyman: "classiccar", randy: "list", moses: "truck", pay_n_spray: "spray", mod_shop: "wrench",
    gas_station: "fuel", car_wash: "drops", ev_charger: "plug", garage: "garage", bus_stop: "bus", train_station: "train",
    ferry: "ferry", rental: "key", helipad: "helipad", marina: "sailboat", airport: "takeoff",
    safehouse: "house", ammunation: "pistol", atm: "atm", nightclub: "disco", clothing: "hanger", footwear: "shoe", hair: "scissors",
    tattoo: "tattoo", electronics: "headphones", cafe: "coffee", bar: "cocktail", street_food: "hotdog", police: "shield",
    hospital: "cross", fire_station: "flame", pickup: "backpack", gtadb_landmark: "dot", user_marker: "star",
  };

  // Siglas das gangues nos selos octogonais (texto, não logotipos).
  const GANG_TEXT = {
    op_kingfishers: "KF", op_kolt: "K&A", op_m7: "M7", op_polilla: "PN", op_final_chapter: "FC",
    op_san4san: "S4S", op_ptt: "PTT", op_guardia: "GB", op_criminals: "☠",
  };

  const GROUP_SHAPE = {
    collectibles: "circle", kenton: "circle", cards: "circle", waink: "circle", ahol: "circle",
    stunts: "square", activities: "square", racing: "square", vehicles: "square", services: "square",
    robberies: "diamond", illegal_ops: "octagon", places: "dot", mine: "star",
  };

  // Paleta pastel dos selos (pictograma preto por cima, contorno preto grosso).
  const GROUP_FILL = {
    collectibles: "#ffd166", kenton: "#f2c14e", cards: "#ff9ecd", waink: "#8fd3ff", ahol: "#b8e986",
    stunts: "#ffab76", activities: "#7fe0c4", racing: "#c9a7ff", robberies: "#ff8f8f", illegal_ops: "#ffd45c",
    vehicles: "#a9bcff", services: "#e6edf7", places: "#e1e6f0", mine: "#ffffff",
  };

  const STROKE = "#111";

  function shapePath(shape) {
    switch (shape) {
      case "square": return '<rect x="2.5" y="2.5" width="35" height="35" rx="9"/>';
      case "diamond": return '<rect x="7.5" y="7.5" width="25" height="25" rx="5" transform="rotate(45 20 20)"/>';
      case "octagon": return '<path d="M13.2 2.5h13.6l10.7 10.7v13.6L26.8 37.5H13.2L2.5 26.8V13.2z"/>';
      case "star": return '<path d="M20 2l5.3 11 12.2 1.7-8.8 8.5 2.1 12.1L20 29.5 9.2 35.3l2.1-12.1-8.8-8.5 12.2-1.7z"/>';
      default: return '<circle cx="20" cy="20" r="17.5"/>';
    }
  }

  /**
   * SVG completo do selo (40x40) de uma categoria.
   * state: "todo" | "done" | "bad" ; selected: realce.
   */
  function badgeSVG(catId, groupId, state, selected) {
    const shape = GROUP_SHAPE[groupId] || "circle";
    const fill = state === "done" ? "#8b8f99" : (GROUP_FILL[groupId] || "#eee");
    const glyphColor = state === "done" ? "#3d4048" : "#111";
    let inner;
    if (GANG_TEXT[catId]) {
      const t = GANG_TEXT[catId], fs = t.length >= 3 ? 10.5 : 14;
      inner = `<text x="20" y="${20 + fs * 0.36}" font-family="Arial Black,Impact,Arial,sans-serif" font-weight="900" font-size="${fs}" text-anchor="middle" fill="${glyphColor}">${t}</text>`;
    } else {
      const g = G[CAT_GLYPH[catId] || (catId.startsWith("card_") ? "card" : "dot")] || G.dot;
      const scale = shape === "diamond" ? 0.8 : shape === "star" ? 0.62 : 0.86;
      const off = 20 - 12 * scale;
      inner = `<g transform="translate(${off} ${off + (shape === "star" ? 2 : 0)}) scale(${scale})" fill="${glyphColor}" color="${glyphColor}">${g}</g>`;
    }
    const ring = selected ? `<circle cx="20" cy="20" r="19" fill="none" stroke="#ffb547" stroke-width="3"/>` : "";
    const check = state === "done" ? '<circle cx="32" cy="32" r="7" fill="#2ecc71" stroke="#111" stroke-width="2"/><path d="M28.6 32l2.3 2.3 4.4-4.6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>' : "";
    const warn = state === "bad" ? '<circle cx="32" cy="8" r="7" fill="#ff9f1c" stroke="#111" stroke-width="2"/><text x="32" y="12" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="10" text-anchor="middle" fill="#111">?</text>' : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40">
      <g fill="${fill}" stroke="${STROKE}" stroke-width="3" stroke-linejoin="round">${shapePath(shape)}</g>${inner}${ring}${check}${warn}</svg>`;
  }

  const cache = new Map();
  let onLoad = null;

  /* ---------- pacote de ícones local (opcional) ----------
     Um "pacote" = manifest.json + atlas.png no formato do icon-set do MapGenie (ícones do GTA VI).
     NÃO acompanha o projeto: fica só no computador do usuário (pasta icones/ ao lado do programa,
     ou carregado na aba Dados). Sem pacote, usamos os selos próprios acima. */
  let pack = null; // {manifest, img, url, version}

  function spriteFor(catId) {
    if (!pack) return null;
    const c = App.Model && App.Model.cats[catId];
    if (!c) return null;
    const m = pack.manifest;
    let glyphKey = null, markerKey = null;
    if (c.mg && m.categories && m.categories[c.mg]) { glyphKey = m.categories[c.mg].glyph; markerKey = m.categories[c.mg].marker; }
    else if (c.mgIcon && m.icons && m.icons[c.mgIcon]) {
      glyphKey = m.icons[c.mgIcon];
      markerKey = Object.keys(m.markers || {}).find((k) => k.startsWith("m." + c.mgIcon + ".")) || null;
    }
    const glyph = glyphKey && m.glyphs && m.glyphs[glyphKey];
    const marker = markerKey && m.markers && m.markers[markerKey];
    if (!glyph && !marker) return null;
    return { glyph: glyph || marker, marker: marker || glyph };
  }

  /** Selo do pacote desenhado num canvas, com os mesmos estados visuais. */
  function packCanvas(sp, state, selected) {
    const r = sp.glyph, size = 80, cv = document.createElement("canvas");
    cv.width = size; cv.height = size;
    const ctx = cv.getContext("2d"), inset = 3;
    if (state === "done") ctx.filter = "grayscale(1) brightness(.85) opacity(.85)";
    ctx.drawImage(pack.img, r.x, r.y, r.w, r.h, inset, inset, size - 2 * inset, size - 2 * inset);
    ctx.filter = "none";
    if (selected) { ctx.beginPath(); ctx.arc(40, 40, 37, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = "#ffb547"; ctx.stroke(); }
    const corner = (cx, cy, fill, draw) => {
      ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = "#111"; ctx.stroke(); draw();
    };
    if (state === "done") corner(64, 64, "#2ecc71", () => {
      ctx.beginPath(); ctx.moveTo(57.5, 64); ctx.lineTo(62, 68.5); ctx.lineTo(70.5, 59.5);
      ctx.lineWidth = 4; ctx.strokeStyle = "#fff"; ctx.lineCap = "round"; ctx.stroke();
    });
    if (state === "bad") corner(64, 16, "#ff9f1c", () => {
      ctx.fillStyle = "#111"; ctx.font = "900 18px Arial Black,Arial,sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", 64, 17);
    });
    return cv;
  }

  const Icons = {
    G, CAT_GLYPH, GROUP_FILL, GROUP_SHAPE,
    setOnLoad(fn) { onLoad = fn; },
    get pack() { return pack; },
    /** Ativa um pacote: manifest (objeto) + url da imagem (arquivo local ou data:). */
    usePack(manifest, url) {
      return new Promise((resolve, reject) => {
        if (!manifest || !manifest.glyphs || !manifest.categories) return reject(new Error("manifest.json inválido"));
        const img = new Image();
        img.onload = () => { pack = { manifest, img, url, version: manifest.version }; cache.clear(); onLoad && onLoad(); resolve(pack); };
        img.onerror = () => reject(new Error("não foi possível abrir atlas.png"));
        img.src = url;
      });
    },
    clearPack() { pack = null; cache.clear(); onLoad && onLoad(); },
    coverage() {
      if (!pack || !App.Model) return { covered: 0, total: 0 };
      const ids = Object.keys(App.Model.cats).filter((id) => id !== "gtadb_landmark" && id !== "user_marker");
      return { covered: ids.filter((id) => spriteFor(id)).length, total: ids.length };
    },
    svg(catId, groupId, state, selected) { return badgeSVG(catId, groupId, state || "todo", selected); },
    /** HTML pequeno para listas/legenda. */
    html(catId, groupId, size, state, ownOnly) {
      const s = size || 22, sp = ownOnly ? null : spriteFor(catId);
      if (sp) {
        const g = sp.glyph, k = s / g.w, W = pack.manifest.atlas.width, H = pack.manifest.atlas.height;
        const f = state === "done" ? "filter:grayscale(1) opacity(.7);" : "";
        return `<span class="mk mk-pack ${state === "done" ? "is-done" : ""}" style="width:${s}px;height:${s}px;background:url('${pack.url}') ${-g.x * k}px ${-g.y * k}px / ${W * k}px ${H * k}px no-repeat;${f}"></span>`;
      }
      return `<span class="mk" style="width:${s}px;height:${s}px">${badgeSVG(catId, groupId, state || "todo").replace('width="40" height="40"', `width="${s}" height="${s}"`)}</span>`;
    },
    /** Imagem (para o canvas) — carregada uma vez por combinação. */
    image(catId, groupId, state, selected) {
      const sp = spriteFor(catId);
      if (sp) {
        const pk = "pack|" + catId + "|" + state + "|" + (selected ? 1 : 0);
        let cv = cache.get(pk);
        if (!cv) { cv = packCanvas(sp, state, selected); cv.isPack = true; cache.set(pk, cv); }
        return cv;
      }
      const key = catId + "|" + state + "|" + (selected ? 1 : 0);
      let img = cache.get(key);
      if (!img) {
        img = new Image();
        img.decoding = "async";
        img.onload = () => onLoad && onLoad();
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(badgeSVG(catId, groupId, state, selected));
        cache.set(key, img);
      }
      return img.complete && img.naturalWidth ? img : null;
    },
  };

  App.Icons = Icons;
})(window.App);
