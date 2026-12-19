import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { loadData, saveData, STORAGE_KEYS } from '../utils/storage';

const ThemeContext = createContext(null);

// Available themes — each defines CSS custom properties applied to :root
export const THEMES = [
  {
    id: 'dark',
    name: 'Midnight',
    description: 'Deep indigo dark mode',
    preview: ['#090715', '#1e1b4b', '#4f46e5'],
    color: '#6366f1',
    mode: 'dark',
  },
  {
    id: 'light',
    name: 'Daylight',
    description: 'Warm stone light mode',
    preview: ['#f5f5f4', '#e7e5e4', '#ffffff'],
    color: '#ffffff',
    mode: 'light',
  },
  {
    id: 'sky-mint',
    name: 'Sky Mint',
    description: 'Bright airy sky & mint light mode',
    preview: ['#e0f2fe', '#ffffff', '#0ea5e9'],
    color: '#7dd3fc',
    mode: 'light',
  },
  {
    id: 'sky-mint-dark',
    name: 'Sky Mint Dark',
    description: 'Deep twilight sky & crisp mint dark mode',
    preview: ['#04111c', '#0b2234', '#38bdf8'],
    color: '#38bdf8',
    mode: 'dark',
  },
  {
    id: 'peach-bloom',
    name: 'Peach Bloom',
    description: 'Bright warm peach & coral light mode',
    preview: ['#ffedd5', '#ffffff', '#fb7185'],
    color: '#fda4af',
    mode: 'light',
  },
  {
    id: 'peach-bloom-dark',
    name: 'Peach Bloom Dark',
    description: 'Deep warm ember peach & coral dark mode',
    preview: ['#180b0b', '#2b1315', '#fb923c'],
    color: '#fb923c',
    mode: 'dark',
  },
  {
    id: 'cotton-candy',
    name: 'Cotton Candy',
    description: 'Bright pastel lilac & sky light mode',
    preview: ['#fae8ff', '#ffffff', '#c084fc'],
    color: '#e879f9',
    mode: 'light',
  },
  {
    id: 'cotton-candy-dark',
    name: 'Cotton Candy Dark',
    description: 'Deep twilight fuchsia & sky dark mode',
    preview: ['#12091c', '#221235', '#e879f9'],
    color: '#e879f9',
    mode: 'dark',
  },
  {
    id: 'sunny-citrus',
    name: 'Sunny Citrus',
    description: 'Bright lemon & tangerine light mode',
    preview: ['#fef9c3', '#ffffff', '#f59e0b'],
    color: '#fde047',
    mode: 'light',
  },
  {
    id: 'sunny-citrus-dark',
    name: 'Sunny Citrus Dark',
    description: 'Deep roasted gold & citrus dark mode',
    preview: ['#140f02', '#261d06', '#facc15'],
    color: '#facc15',
    mode: 'dark',
  },
  {
    id: 'matcha-frost',
    name: 'Matcha Frost',
    description: 'Bright pastel mint & green light mode',
    preview: ['#dcfce7', '#ffffff', '#10b981'],
    color: '#6ee7b7',
    mode: 'light',
  },
  {
    id: 'matcha-frost-dark',
    name: 'Matcha Frost Dark',
    description: 'Deep forest jade & icy mint dark mode',
    preview: ['#03140e', '#08271c', '#34d399'],
    color: '#34d399',
    mode: 'dark',
  },
  {
    id: 'pearl-rose',
    name: 'Pearl Rose',
    description: 'Bright rosewater & pearl light mode',
    preview: ['#ffe4e6', '#ffffff', '#f472b6'],
    color: '#f9a8d4',
    mode: 'light',
  },
  {
    id: 'pearl-rose-dark',
    name: 'Pearl Rose Dark',
    description: 'Deep velvet rose & pearl glow dark mode',
    preview: ['#170610', '#2b0d1e', '#f472b6'],
    color: '#f472b6',
    mode: 'dark',
  },
  {
    id: 'aurora-ice',
    name: 'Aurora Ice',
    description: 'Bright icy cyan & violet light mode',
    preview: ['#cffafe', '#ffffff', '#06b6d4'],
    color: '#67e8f9',
    mode: 'light',
  },
  {
    id: 'aurora-ice-dark',
    name: 'Aurora Ice Dark',
    description: 'Deep arctic cyan & periwinkle dark mode',
    preview: ['#04101a', '#0c2032', '#22d3ee'],
    color: '#22d3ee',
    mode: 'dark',
  },
  {
    id: 'christmas',
    name: 'Christmas',
    description: 'Snowy frost, holly green & crimson with snowfall',
    preview: ['#eef7f4', '#ffffff', '#dc2626'],
    color: '#dc2626',
    mode: 'light',
  },
  {
    id: 'christmas-dark',
    name: 'Christmas Dark',
    description: 'Evergreen night, warm red & snowfall glow',
    preview: ['#071410', '#102820', '#ef4444'],
    color: '#ef4444',
    mode: 'dark',
  },
  {
    id: 'notebook-light',
    name: 'Notebook Light',
    description: 'Warm parchment & fountain pen ink',
    preview: ['#f5f0e6', '#fdfbf7', '#b45309'],
    color: '#f5f0e6',
    mode: 'light',
  },
  {
    id: 'notebook-dark',
    name: 'Notebook Dark',
    description: 'Obsidian leather & gilded brass',
    preview: ['#131215', '#1a191d', '#f59e0b'],
    color: '#f59e0b',
    comingSoon: true,
    mode: 'dark',
  },
];

export const COLOR_THEME_BASES = [
  'sky-mint',
  'peach-bloom',
  'cotton-candy',
  'sunny-citrus',
  'matcha-frost',
  'pearl-rose',
  'aurora-ice',
  'christmas',
];

export function isLightThemeMode(themeId) {
  const found = THEMES.find((t) => t.id === themeId);
  return found ? found.mode === 'light' : themeId === 'light' || themeId === 'notebook-light';
}

export function getBaseThemeId(themeId) {
  if (typeof themeId !== 'string') return 'dark';
  if (themeId.endsWith('-dark')) {
    const base = themeId.slice(0, -5);
    if (COLOR_THEME_BASES.includes(base)) return base;
  }
  return themeId;
}

export function toDarkModeVariant(themeId, enableDark) {
  const base = getBaseThemeId(themeId);
  if (COLOR_THEME_BASES.includes(base)) {
    return enableDark ? `${base}-dark` : base;
  }
  if (themeId === 'light' || themeId === 'dark') {
    return enableDark ? 'dark' : 'light';
  }
  if (themeId === 'notebook-light') {
    return enableDark ? 'dark' : 'notebook-light';
  }
  return enableDark ? 'dark' : 'light';
}

export function getDisplayThemes(isDark) {
  const byId = Object.fromEntries(THEMES.map((t) => [t.id, t]));
  const items = [byId.dark, byId.light];
  for (const base of COLOR_THEME_BASES) {
    const lightObj = byId[base];
    const darkObj = byId[`${base}-dark`];
    if (lightObj && darkObj) {
      items.push(
        isDark
          ? {
              ...darkObj,
              name: lightObj.name,
              familyId: base,
              darkSupported: true,
            }
          : {
              ...lightObj,
              familyId: base,
              darkSupported: true,
            }
      );
    }
  }
  if (byId['notebook-light']) items.push(byId['notebook-light']);
  if (byId['notebook-dark']) items.push(byId['notebook-dark']);
  return items.filter(Boolean);
}

function applyTheme(themeId) {
  const root = document.documentElement;
  // Remove all theme classes
  THEMES.forEach((t) => root.classList.remove(`theme-${t.id}`));
  root.classList.add(`theme-${themeId}`);
  // Also toggle dark / light-theme classes for Tailwind & CSS rules
  const isLight = isLightThemeMode(themeId);
  const isDark = !isLight;
  root.classList.toggle('dark', isDark);
  root.classList.toggle('light-theme', isLight);
  document.body.classList.toggle('dark', isDark);
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    const saved = loadData(STORAGE_KEYS.THEME, 'dark');
    const themeObj = THEMES.find((t) => t.id === saved);
    if (!themeObj || themeObj?.comingSoon) {
      saveData(STORAGE_KEYS.THEME, 'dark');
      return 'dark';
    }
    return saved;
  });

  const activeTransitionRef = useRef(null);
  const lastPointerRef = useRef({
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 0,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 0,
  });

  useEffect(() => {
    function capturePointer(e) {
      if (typeof e.clientX === 'number' && typeof e.clientY === 'number') {
        lastPointerRef.current = { x: e.clientX, y: e.clientY };
      }
    }
    window.addEventListener('pointerdown', capturePointer, { capture: true, passive: true });
    return () => window.removeEventListener('pointerdown', capturePointer, { capture: true });
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  function setTheme(id, originEvent) {
    const themeObj = THEMES.find((t) => t.id === id);
    if (themeObj?.comingSoon) return;
    if (id === theme) return;

    saveData(STORAGE_KEYS.THEME, id);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (reducedMotion || typeof document === 'undefined') {
      setThemeState(id);
      return;
    }

    const x =
      typeof originEvent?.clientX === 'number'
        ? originEvent.clientX
        : lastPointerRef.current.x ?? window.innerWidth / 2;
    const y =
      typeof originEvent?.clientY === 'number'
        ? originEvent.clientY
        : lastPointerRef.current.y ?? window.innerHeight / 2;

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    if (typeof document.startViewTransition === 'function') {
      if (activeTransitionRef.current) {
        try {
          activeTransitionRef.current.skipTransition();
        } catch {}
        activeTransitionRef.current = null;
      }

      const root = document.documentElement;
      root.classList.add('theme-blooming');

      const transition = document.startViewTransition(() => {
        flushSync(() => {
          applyTheme(id);
          setThemeState(id);
        });
      });
      activeTransitionRef.current = transition;

      // Luminous GPU-composited wavefront ring that rides the exact bloom boundary
      const accent = themeObj?.preview?.[2] || themeObj?.color || '#6366f1';
      const halo = document.createElement('div');
      halo.style.cssText = [
        'position:fixed',
        `left:${x}px`,
        `top:${y}px`,
        `width:${endRadius * 2}px`,
        `height:${endRadius * 2}px`,
        'margin-left:' + -endRadius + 'px',
        'margin-top:' + -endRadius + 'px',
        'border-radius:9999px',
        'pointer-events:none',
        'z-index:10000',
        `border:2.5px solid ${accent}cc`,
        `background:radial-gradient(circle, transparent 74%, ${accent}18 90%, ${accent}44 98%, transparent 100%)`,
        `box-shadow:inset 0 0 42px 4px ${accent}55, 0 0 32px 6px ${accent}66`,
        'will-change:transform,opacity',
      ].join(';');
      document.body.appendChild(halo);

      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(1px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 720,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );

          halo.animate(
            [
              { transform: 'scale(0.005)', opacity: 0.95 },
              { transform: 'scale(0.75)', opacity: 0.9, offset: 0.65 },
              { transform: 'scale(1)', opacity: 0 },
            ],
            {
              duration: 720,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              fill: 'forwards',
            }
          );
        })
        .catch(() => {});

      transition.finished
        .finally(() => {
          if (activeTransitionRef.current === transition) {
            activeTransitionRef.current = null;
          }
          root.classList.remove('theme-blooming');
          halo.remove();
        })
        .catch(() => {});
      return;
    }

    // Fallback bloom overlay for browsers without View Transitions API
    const overlay = document.createElement('div');
    const bg = themeObj?.preview?.[0] || '#090715';
    const accent = themeObj?.preview?.[2] || '#6366f1';
    overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:99999',
      'pointer-events:none',
      `background:radial-gradient(circle at ${x}px ${y}px, ${accent}33 0%, ${bg} 45%)`,
      `clip-path:circle(0px at ${x}px ${y}px)`,
      'transition:clip-path 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease',
      'opacity:1',
    ].join(';');
    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
      overlay.style.clipPath = `circle(${endRadius}px at ${x}px ${y}px)`;
    });

    setTimeout(() => {
      applyTheme(id);
      setThemeState(id);
      overlay.style.opacity = '0';
      setTimeout(() => overlay.remove(), 240);
    }, 260);
  }

  const isDark = !isLightThemeMode(theme);

  function setDarkMode(enableDark, originEvent) {
    const nextId = toDarkModeVariant(theme, Boolean(enableDark));
    setTheme(nextId, originEvent);
  }

  function toggleDarkMode(originEvent) {
    setDarkMode(!isDark, originEvent);
  }

  // Legacy toggle kept for any components still using it
  function toggleTheme(originEvent) {
    toggleDarkMode(originEvent);
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, isDark, setDarkMode, toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
