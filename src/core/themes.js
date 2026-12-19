/**
 * ANSI and browser CSS theming engine for Flash Console.
 */

export const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  italic: '\x1b[3m',
  underline: '\x1b[4m',
  strikethrough: '\x1b[9m',

  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',

  brightRed: '\x1b[91m',
  brightGreen: '\x1b[92m',
  brightYellow: '\x1b[93m',
  brightBlue: '\x1b[94m',
  brightMagenta: '\x1b[95m',
  brightCyan: '\x1b[96m',
  brightWhite: '\x1b[97m',

  bgBlack: '\x1b[40m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
  bgMagenta: '\x1b[45m',
  bgCyan: '\x1b[46m',
  bgWhite: '\x1b[47m',
  bgGray: '\x1b[100m',
};

const COLOR_TO_ANSI_FG = {
  black: ANSI.black,
  red: ANSI.red,
  green: ANSI.green,
  yellow: ANSI.yellow,
  orange: ANSI.yellow,
  blue: ANSI.blue,
  magenta: ANSI.magenta,
  purple: ANSI.magenta,
  cyan: ANSI.cyan,
  white: ANSI.white,
  gray: ANSI.gray,
  grey: ANSI.gray,
};

const COLOR_TO_ANSI_BG = {
  black: ANSI.bgBlack,
  red: ANSI.bgRed,
  green: ANSI.bgGreen,
  yellow: ANSI.bgYellow,
  orange: ANSI.bgYellow,
  blue: ANSI.bgBlue,
  magenta: ANSI.bgMagenta,
  purple: ANSI.bgMagenta,
  cyan: ANSI.bgCyan,
  white: ANSI.bgWhite,
  gray: ANSI.bgGray,
  grey: ANSI.bgGray,
};

/**
 * Converts a CSS string or style object into a browser `%c` CSS string.
 * @param {string | Record<string, any> | undefined} style
 * @returns {string}
 */
export function styleToCss(style) {
  if (!style) return '';
  if (typeof style === 'string') return style;
  if (typeof style !== 'object') return '';

  const parts = [];
  if (style.color) parts.push(`color: ${style.color}`);
  if (style.background) parts.push(`background: ${style.background}`);
  if (style.backgroundColor) parts.push(`background-color: ${style.backgroundColor}`);
  if (style.bold) parts.push('font-weight: bold');
  if (style.italic) parts.push('font-style: italic');
  if (style.underline) parts.push('text-decoration: underline');
  if (style.strikethrough) parts.push('text-decoration: line-through');
  if (style.fontSize) parts.push(`font-size: ${style.fontSize}`);
  if (style.padding) parts.push(`padding: ${style.padding}`);
  if (style.borderRadius) parts.push(`border-radius: ${style.borderRadius}`);
  if (style.border) parts.push(`border: ${style.border}`);
  if (style.fontFamily) parts.push(`font-family: ${style.fontFamily}`);
  return parts.join('; ');
}

/**
 * Converts a style object into an ANSI escape prefix string.
 * @param {Record<string, any> | string | undefined} style
 * @returns {string}
 */
export function styleToAnsi(style) {
  if (!style) return '';
  if (typeof style === 'string') {
    return ANSI[style] || '';
  }
  if (typeof style !== 'object') return '';

  let seq = '';
  if (style.bold) seq += ANSI.bold;
  if (style.dim) seq += ANSI.dim;
  if (style.italic) seq += ANSI.italic;
  if (style.underline) seq += ANSI.underline;
  if (style.strikethrough) seq += ANSI.strikethrough;
  if (style.color) {
    const key = String(style.color).toLowerCase();
    if (COLOR_TO_ANSI_FG[key]) seq += COLOR_TO_ANSI_FG[key];
  }
  const bg = style.background || style.backgroundColor;
  if (bg) {
    const key = String(bg).toLowerCase();
    if (COLOR_TO_ANSI_BG[key]) seq += COLOR_TO_ANSI_BG[key];
  }
  return seq;
}

export const BUILTIN_THEMES = {
  default: {
    name: 'default',
    levels: {
      TRACE: {
        icon: '◌',
        label: 'TRACE',
        ansi: ANSI.gray,
        css: 'color: #6b7280; font-weight: 500;',
      },
      DEBUG: {
        icon: '⚙',
        label: 'DEBUG',
        ansi: ANSI.magenta,
        css: 'color: #a855f7; font-weight: 600;',
      },
      INFO: {
        icon: 'ℹ',
        label: 'INFO',
        ansi: ANSI.cyan,
        css: 'color: #0ea5e9; font-weight: 600;',
      },
      SUCCESS: {
        icon: '✔',
        label: 'SUCCESS',
        ansi: ANSI.green,
        css: 'color: #10b981; font-weight: 700;',
      },
      WARN: {
        icon: '⚠',
        label: 'WARN',
        ansi: ANSI.yellow,
        css: 'color: #f59e0b; font-weight: 700;',
      },
      ERROR: {
        icon: '✖',
        label: 'ERROR',
        ansi: `${ANSI.bold}${ANSI.red}`,
        css: 'color: #ffffff; background: #ef4444; padding: 1px 6px; border-radius: 3px; font-weight: 700;',
      },
    },
    meta: {
      timestamp: { ansi: ANSI.gray, css: 'color: #9ca3af;' },
      namespace: { ansi: `${ANSI.bold}${ANSI.blue}`, css: 'color: #3b82f6; font-weight: 600;' },
      duration: { ansi: ANSI.dim + ANSI.yellow, css: 'color: #d97706;' },
    },
  },

  minimal: {
    name: 'minimal',
    levels: {
      TRACE: { icon: '·', label: 'TRC', ansi: ANSI.gray, css: 'color: #9ca3af;' },
      DEBUG: { icon: '·', label: 'DBG', ansi: ANSI.gray, css: 'color: #6b7280;' },
      INFO: { icon: '›', label: 'INF', ansi: ANSI.blue, css: 'color: #2563eb;' },
      SUCCESS: { icon: '✓', label: 'OK ', ansi: ANSI.green, css: 'color: #059669;' },
      WARN: { icon: '!', label: 'WRN', ansi: ANSI.yellow, css: 'color: #d97706;' },
      ERROR: { icon: '×', label: 'ERR', ansi: ANSI.red, css: 'color: #dc2626; font-weight: 700;' },
    },
    meta: {
      timestamp: { ansi: ANSI.dim, css: 'color: #9ca3af;' },
      namespace: { ansi: ANSI.dim, css: 'color: #6b7280;' },
      duration: { ansi: ANSI.dim, css: 'color: #9ca3af;' },
    },
  },

  neon: {
    name: 'neon',
    levels: {
      TRACE: { icon: '◈', label: 'TRACE', ansi: ANSI.gray, css: 'color: #94a3b8;' },
      DEBUG: { icon: '◆', label: 'DEBUG', ansi: ANSI.brightMagenta, css: 'color: #e879f9; font-weight: 700;' },
      INFO: { icon: '◉', label: 'INFO', ansi: ANSI.brightCyan, css: 'color: #22d3ee; font-weight: 700;' },
      SUCCESS: { icon: '★', label: 'SUCCESS', ansi: ANSI.brightGreen, css: 'color: #4ade80; font-weight: 700;' },
      WARN: { icon: '▲', label: 'WARN', ansi: ANSI.brightYellow, css: 'color: #facc15; font-weight: 700;' },
      ERROR: {
        icon: '✖',
        label: 'ERROR',
        ansi: `${ANSI.bold}${ANSI.brightRed}`,
        css: 'color: #fff; background: #f43f5e; padding: 1px 6px; border-radius: 3px; font-weight: 700;',
      },
    },
    meta: {
      timestamp: { ansi: ANSI.dim + ANSI.cyan, css: 'color: #67e8f9;' },
      namespace: { ansi: ANSI.brightMagenta, css: 'color: #c084fc; font-weight: 600;' },
      duration: { ansi: ANSI.brightYellow, css: 'color: #fde047;' },
    },
  },

  ocean: {
    name: 'ocean',
    levels: {
      TRACE: { icon: '~', label: 'TRACE', ansi: ANSI.gray, css: 'color: #64748b;' },
      DEBUG: { icon: '◦', label: 'DEBUG', ansi: ANSI.blue, css: 'color: #38bdf8;' },
      INFO: { icon: '●', label: 'INFO', ansi: ANSI.cyan, css: 'color: #0284c7; font-weight: 600;' },
      SUCCESS: { icon: '✔', label: 'SUCCESS', ansi: ANSI.green, css: 'color: #14b8a6; font-weight: 600;' },
      WARN: { icon: '▲', label: 'WARN', ansi: ANSI.yellow, css: 'color: #eab308; font-weight: 600;' },
      ERROR: { icon: '✖', label: 'ERROR', ansi: ANSI.red, css: 'color: #f43f5e; font-weight: 700;' },
    },
    meta: {
      timestamp: { ansi: ANSI.gray, css: 'color: #94a3b8;' },
      namespace: { ansi: ANSI.cyan, css: 'color: #0ea5e9;' },
      duration: { ansi: ANSI.blue, css: 'color: #38bdf8;' },
    },
  },

  monochrome: {
    name: 'monochrome',
    levels: {
      TRACE: { icon: '', label: 'TRACE', ansi: '', css: '' },
      DEBUG: { icon: '', label: 'DEBUG', ansi: '', css: '' },
      INFO: { icon: '', label: 'INFO', ansi: '', css: '' },
      SUCCESS: { icon: '', label: 'SUCCESS', ansi: '', css: '' },
      WARN: { icon: '', label: 'WARN', ansi: '', css: '' },
      ERROR: { icon: '', label: 'ERROR', ansi: '', css: '' },
    },
    meta: {
      timestamp: { ansi: '', css: '' },
      namespace: { ansi: '', css: '' },
      duration: { ansi: '', css: '' },
    },
  },
};

const customThemes = new Map();

/**
 * Registers a custom theme that can be referenced by name in configuration.
 * @param {string} name
 * @param {object} themeDefinition
 */
export function registerTheme(name, themeDefinition) {
  if (typeof name !== 'string' || !name.trim()) {
    throw new TypeError('Theme name must be a non-empty string.');
  }
  if (!themeDefinition || typeof themeDefinition !== 'object') {
    throw new TypeError('Theme definition must be an object.');
  }
  const merged = {
    name,
    levels: {
      ...BUILTIN_THEMES.default.levels,
      ...(themeDefinition.levels || {}),
    },
    meta: {
      ...BUILTIN_THEMES.default.meta,
      ...(themeDefinition.meta || {}),
    },
  };
  customThemes.set(name, merged);
  return merged;
}

/**
 * Resolves a theme by name or returns a merged custom theme object.
 * @param {string | object} theme
 */
export function getTheme(theme = 'default') {
  if (typeof theme === 'object' && theme !== null) {
    return {
      name: theme.name || 'custom',
      levels: {
        ...BUILTIN_THEMES.default.levels,
        ...(theme.levels || {}),
      },
      meta: {
        ...BUILTIN_THEMES.default.meta,
        ...(theme.meta || {}),
      },
    };
  }
  if (customThemes.has(theme)) return customThemes.get(theme);
  if (BUILTIN_THEMES[theme]) return BUILTIN_THEMES[theme];
  return BUILTIN_THEMES.default;
}

export function listThemes() {
  return [...Object.keys(BUILTIN_THEMES), ...customThemes.keys()];
}
