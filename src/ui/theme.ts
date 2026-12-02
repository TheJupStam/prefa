export type Theme = 'kafeneio' | 'aegean';

const KEY = 'prefa-theme';
const THEME_COLOR: Record<Theme, string> = { kafeneio: '#1d130b', aegean: '#eaf3fb' };

export function loadTheme(): Theme {
  return localStorage.getItem(KEY) === 'aegean' ? 'aegean' : 'kafeneio';
}

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[t]);
  localStorage.setItem(KEY, t);
}
