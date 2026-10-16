import { BLOCKS, HOTBAR, type B } from '../world/blocks';

export interface HudHandlers {
  onSelect: (i: number) => void;
  onToggleSound: () => boolean;
  onToggleMusic: () => boolean;
  onNewWorld: () => void;
  onTimeSkip: () => void;
  onRotate: (dir: 1 | -1) => void;
  onMode: () => 'build' | 'break';
  onShare: () => void;
}

const ICONS = {
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  music: '<svg viewBox="0 0 24 24"><path d="M9 17.5V6l10-2v11.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7" cy="17.5" r="2.3" fill="currentColor"/><circle cx="17" cy="15.5" r="2.3" fill="currentColor"/></svg>',
  dice: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><circle cx="15" cy="15" r="1.4" fill="currentColor"/><circle cx="15" cy="9" r="1.4" fill="currentColor"/><circle cx="9" cy="15" r="1.4" fill="currentColor"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  rotL: '<svg viewBox="0 0 24 24"><path d="M7 8.5A7 7 0 1 1 5 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M7.5 3.5v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  rotR: '<svg viewBox="0 0 24 24"><path d="M17 8.5A7 7 0 1 0 19 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M16.5 3.5v5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3.5v11M8 7.5l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11v7.5a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  pick: '<svg viewBox="0 0 24 24"><path d="M5 19l8-8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M9.5 5.5c4-2 8-1 10 1-3-.5-6 .5-8.5 3" fill="currentColor"/></svg>',
  cube: '<svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
};

/** Draws a tiny isometric cube swatch for a block. */
function blockIcon(id: B): string {
  const d = BLOCKS[id];
  const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  const shade = (n: number, k: number) => {
    const r = Math.round(((n >> 16) & 255) * k);
    const g = Math.round(((n >> 8) & 255) * k);
    const b = Math.round((n & 255) * k);
    return `rgb(${r},${g},${b})`;
  };
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 4 28 10.5 16 17 4 10.5z" fill="${hex(d.top)}"/>
    <path d="M4 10.5 16 17v12L4 22.5z" fill="${shade(d.side, 0.82)}"/>
    <path d="M28 10.5 16 17v12l12-6.5z" fill="${shade(d.side, 0.68)}"/>
  </svg>`;
}

export class Hud {
  private slots: HTMLButtonElement[] = [];
  private toastEl: HTMLDivElement;
  private toastTimer = 0;
  readonly hint: HTMLDivElement;
  private timeLabel: HTMLSpanElement;
  private modeBtn: HTMLButtonElement;

  constructor(root: HTMLElement, h: HudHandlers, title: string, subtitle: string) {
    root.insertAdjacentHTML(
      'beforeend',
      `
      <header class="hud-top">
        <div class="glass pill brand">
          <span class="logo" aria-hidden="true"></span>
          <span class="brand-text"><strong data-title></strong><span class="sub" data-subtitle></span></span>
          <span class="divider"></span>
          <span class="time" data-time>Day</span>
        </div>
        <div class="glass pill actions">
          <button class="icon" data-act="share" aria-label="Share screenshot" title="Share">${ICONS.share}</button>
          <button class="icon" data-act="time" aria-label="Skip time" title="Skip ahead">${ICONS.sun}</button>
          <button class="icon" data-act="music" aria-label="Toggle music" title="Music">${ICONS.music}</button>
          <button class="icon" data-act="sound" aria-label="Toggle sound" title="Sound">${ICONS.sound}</button>
          <button class="icon" data-act="new" aria-label="New island" title="New island">${ICONS.dice}</button>
        </div>
      </header>
      <nav class="glass hotbar" aria-label="Blocks"></nav>
      <div class="rotate-ctl">
        <button class="glass round" data-act="rotL" aria-label="Rotate left">${ICONS.rotL}</button>
        <button class="glass round" data-act="rotR" aria-label="Rotate right">${ICONS.rotR}</button>
      </div>
      <div class="touch-ctl">
        <div class="joy glass" data-joy><div class="knob" data-knob></div></div>
        <div class="touch-right">
          <button class="glass round mode" data-act="mode" aria-label="Toggle build mode">${ICONS.cube}</button>
          <button class="glass round jump" data-jump aria-label="Jump"><svg viewBox="0 0 24 24"><path d="M6 14l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        </div>
      </div>
      <div class="hint glass" data-hint>
        <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move</span>
        <span><kbd>Click</kbd> dig</span>
        <span><kbd>Right-click</kbd> build</span>
        <span><kbd>Q</kbd><kbd>E</kbd> rotate</span>
      </div>
      <div class="toast glass" role="status" aria-live="polite"></div>
      `,
    );
    // User-visible strings go through textContent only, never innerHTML (XSS).
    root.querySelector('[data-title]')!.textContent = title;
    root.querySelector('[data-subtitle]')!.textContent = subtitle;
    const bar = root.querySelector<HTMLElement>('.hotbar')!;
    HOTBAR.forEach((id, i) => {
      const b = document.createElement('button');
      b.className = 'slot';
      b.innerHTML = `${blockIcon(id)}<span class="key">${i < 9 ? i + 1 : i === 9 ? 0 : ''}</span>`;
      b.setAttribute('aria-label', BLOCKS[id].name);
      b.title = BLOCKS[id].name;
      b.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        h.onSelect(i);
      });
      bar.appendChild(b);
      this.slots.push(b);
    });
    this.toastEl = root.querySelector('.toast')!;
    this.hint = root.querySelector('[data-hint]')!;
    this.timeLabel = root.querySelector('[data-time]')!;
    this.modeBtn = root.querySelector('[data-act="mode"]')!;

    root.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        if (act === 'sound') btn.innerHTML = h.onToggleSound() ? ICONS.sound : ICONS.mute;
        if (act === 'music') btn.classList.toggle('off', !h.onToggleMusic());
        if (act === 'new') h.onNewWorld();
        if (act === 'time') h.onTimeSkip();
        if (act === 'share') h.onShare();
        if (act === 'rotL') h.onRotate(-1);
        if (act === 'rotR') h.onRotate(1);
        if (act === 'mode') {
          const m = h.onMode();
          btn.innerHTML = m === 'build' ? ICONS.cube : ICONS.pick;
          btn.classList.toggle('dig', m === 'break');
        }
      });
    });
  }

  select(i: number) {
    this.slots.forEach((s, k) => s.classList.toggle('active', k === i));
  }

  setTime(label: string) {
    if (this.timeLabel.textContent !== label) this.timeLabel.textContent = label;
  }

  toast(text: string, ms = 1800) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), ms);
  }

  hideHint() {
    this.hint.classList.add('gone');
  }

  get modeButton() {
    return this.modeBtn;
  }
}
