// Ikony kreskowe 24×24 (stroke = currentColor), spójne w całej grze.
const P = {
  frost: '<path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/><path d="M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2M4.2 10.6l3.1-.5-1.1-3M19.8 13.4l-3.1.5 1.1 3M4.2 13.4l3.1.5-1.1 3M19.8 10.6l-3.1-.5 1.1-3"/>',
  gift: '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19M12 9v11.5"/><path d="M12 9c-1.6-3.2-5.8-4.6-6.2-2.2C5.4 9 9.6 9 12 9zM12 9c1.6-3.2 5.8-4.6 6.2-2.2C18.6 9 14.4 9 12 9z"/>',
  frog: '<circle cx="8" cy="7.5" r="2.6"/><circle cx="16" cy="7.5" r="2.6"/><path d="M5.6 9.6C3.8 11.3 3.5 14 4.6 16c1.4 2.6 4.3 3.6 7.4 3.6s6-1 7.4-3.6c1.1-2 .8-4.7-1-6.4"/><path d="M8.5 14.2c2.2 1.4 4.8 1.4 7 0"/><circle cx="8" cy="7.5" r=".6" fill="currentColor"/><circle cx="16" cy="7.5" r=".6" fill="currentColor"/>',
  scales: '<path d="M12 3v17M7 20.5h10M4.5 6.5h15"/><path d="M4.5 6.5L2 13h5l-2.5-6.5zM19.5 6.5L17 13h5l-2.5-6.5z"/><path d="M2 13a2.5 2.5 0 0 0 5 0M17 13a2.5 2.5 0 0 0 5 0"/>',
  orbit: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(-25 12 12)"/><circle cx="19.6" cy="7.4" r="1.4" fill="currentColor"/>',
  morse: '<circle cx="4" cy="12" r="1.6" fill="currentColor"/><path d="M8.5 12h6"/><circle cx="19.5" cy="12" r="1.6" fill="currentColor"/><path d="M6 6.5a9 9 0 0 1 12 0M6 17.5a9 9 0 0 0 12 0"/>',
  hourglass: '<path d="M6 2.8h12M6 21.2h12"/><path d="M7.2 2.8c0 5 4.8 6.4 4.8 9.2s-4.8 4.2-4.8 9.2M16.8 2.8c0 5-4.8 6.4-4.8 9.2s4.8 4.2 4.8 9.2"/><path d="M9.3 19.6c1-1.6 4.4-1.6 5.4 0"/>',
  wheel: '<circle cx="12" cy="12" r="9.3"/><circle cx="12" cy="12" r="5.2"/><path d="M12 2.7v2.4M12 18.9v2.4M2.7 12h2.4M18.9 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M5.4 18.6l1.7-1.7M16.9 7.1l1.7-1.7"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  note: '<path d="M9 18V5.5l11-2.3V15.5"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="15.5" r="2.5"/><path d="M9 9.2l11-2.3"/>',
  reindeer: '<path d="M8.5 9.5c-.3-2.4-2.2-3.4-2.2-5.7M6.3 6.2L3.5 5M7.6 8.1L5 8.6M15.5 9.5c.3-2.4 2.2-3.4 2.2-5.7M17.7 6.2L20.5 5M16.4 8.1L19 8.6"/><path d="M8 10.2c0-1.3 1.8-1.6 4-1.6s4 .3 4 1.6c0 2.2-1 3.2-1.6 5.6-.4 1.7-1 3-2.4 3s-2-1.3-2.4-3C9 13.4 8 12.4 8 10.2z"/><circle cx="12" cy="18.6" r="1.6" fill="currentColor"/>',
  house: '<path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5v11h13v-11"/><rect x="10" y="14.5" width="4" height="6"/><path d="M16 6.5V4h2v4.2"/>',
  bulb: '<path d="M9 17.5h6M9.8 20.8h4.4"/><path d="M12 3a6.2 6.2 0 0 0-3.6 11.3c.6.5.9 1.2.9 2v1.2h5.4v-1.2c0-.8.3-1.5.9-2A6.2 6.2 0 0 0 12 3z"/>',
  door: '<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M3 21h18"/><circle cx="15" cy="12.5" r="1" fill="currentColor"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor"/>',
  back: '<path d="M14.5 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  bulbHint: '<path d="M9 17.5h6M9.8 20.8h4.4"/><path d="M12 3a6.2 6.2 0 0 0-3.6 11.3c.6.5.9 1.2.9 2v1.2h5.4v-1.2c0-.8.3-1.5.9-2A6.2 6.2 0 0 0 12 3z"/>',
  skip: '<path d="M5 5l8 7-8 7V5zM15 5l0 14M19 5v14"/>',
  play: '<path d="M7 4.5v15l12.5-7.5L7 4.5z" fill="currentColor"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  menu: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z"/>',
  pen: '<path d="M4 20l4.2-1 10.6-10.6a2.1 2.1 0 0 0-3-3L5.2 16 4 20z"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.4c2.6 0 4.2 1.6 4.6 4.6"/>',
  mask: '<path d="M4 5.5c5 1.6 11 1.6 16 0v6c0 5-3.6 8.5-8 8.5s-8-3.5-8-8.5v-6z"/><path d="M8 11c.8-.8 2.2-.8 3 0M13 11c.8-.8 2.2-.8 3 0M9 15.2c1.8 1.4 4.2 1.4 6 0"/>',
};
export function icon(name, size = 24, extra = '') {
  return `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${P[name] || ''}</svg>`;
}
