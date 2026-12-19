import { isBrowser, isNode, isTTY, now } from '../core/environment.js';
import { ANSI, styleToAnsi, styleToCss } from '../core/themes.js';
import { colorize, formatDuration, stripAnsi } from '../formatter/index.js';

const DEFAULT_SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

const VARIANT_STYLES = {
  info: { ansi: ANSI.bgBlue + ANSI.white + ANSI.bold, icon: 'ℹ', fg: ANSI.cyan },
  success: { ansi: ANSI.bgGreen + ANSI.black + ANSI.bold, icon: '✔', fg: ANSI.green },
  warn: { ansi: ANSI.bgYellow + ANSI.black + ANSI.bold, icon: '⚠', fg: ANSI.yellow },
  error: { ansi: ANSI.bgRed + ANSI.white + ANSI.bold, icon: '✖', fg: ANSI.red },
  debug: { ansi: ANSI.bgMagenta + ANSI.white + ANSI.bold, icon: '⚙', fg: ANSI.magenta },
  neutral: { ansi: ANSI.bgGray + ANSI.white + ANSI.bold, icon: '•', fg: ANSI.gray },
};

const BORDERS = {
  unicode: {
    topLeft: '┌', topMid: '┬', topRight: '┐',
    midLeft: '├', midMid: '┼', midRight: '┤',
    botLeft: '└', botMid: '┴', botRight: '┘',
    horiz: '─', vert: '│',
  },
  ascii: {
    topLeft: '+', topMid: '+', topRight: '+',
    midLeft: '+', midMid: '+', midRight: '+',
    botLeft: '+', botMid: '+', botRight: '+',
    horiz: '-', vert: '|',
  },
};

function truncateText(text, maxWidth) {
  const str = String(text ?? '');
  if (!maxWidth || str.length <= maxWidth) return str;
  if (maxWidth <= 1) return str.slice(0, maxWidth);
  return `${str.slice(0, maxWidth - 1)}…`;
}

function padCell(text, width, align = 'left') {
  const raw = String(text ?? '');
  const visibleLen = stripAnsi(raw).length;
  const diff = Math.max(0, width - visibleLen);
  if (align === 'right') return `${' '.repeat(diff)}${raw}`;
  if (align === 'center') {
    const left = Math.floor(diff / 2);
    const right = diff - left;
    return `${' '.repeat(left)}${raw}${' '.repeat(right)}`;
  }
  return `${raw}${' '.repeat(diff)}`;
}

/**
 * Interactive Console & Terminal UI toolkit: tables, spinners, progress bars,
 * badges, boxes, dividers, typewriter animation, and safe dialogs.
 */
export class TerminalUI {
  constructor(logger = null, options = {}) {
    this._logger = logger;
    this._dialogs = {
      prompt: options.promptHandler || null,
      confirm: options.confirmHandler || null,
      alert: options.alertHandler || null,
    };
  }

  _useColors(override) {
    if (typeof override === 'boolean') return override;
    return this._logger ? this._logger.config.useColors() : false;
  }

  _output(text) {
    const cfg = this._logger ? this._logger.getConfig() : {};
    if (cfg.writer) {
      cfg.writer(`${text}\n`);
      return;
    }
    const outConsole = this._logger ? this._logger.config.getConsole() : globalThis.console;
    outConsole.log(text);
  }

  /**
   * Renders structured data (array of objects, array of values, or key-value object)
   * as a formatted table.
   * @param {Array<any> | Record<string, any>} data
   * @param {object} [options]
   * @returns {string}
   */
  table(data, options = {}) {
    const {
      columns = null,
      borderStyle = 'unicode',
      maxCellWidth = 40,
      colors = undefined,
      print = true,
      align = 'left',
    } = options;

    const useColors = this._useColors(colors);

    let rows = [];
    let headers = [];

    if (Array.isArray(data)) {
      if (data.length === 0) {
        const empty = colorize('(empty table)', ANSI.gray, useColors);
        if (print) this._output(empty);
        return empty;
      }
      const isObjectRows = data.every((item) => item !== null && typeof item === 'object' && !Array.isArray(item));
      if (isObjectRows) {
        if (Array.isArray(columns) && columns.length > 0) {
          headers = columns.map(String);
        } else {
          const keySet = new Set();
          for (const row of data) {
            for (const key of Object.keys(row)) keySet.add(key);
          }
          headers = [...keySet];
        }
        rows = data.map((row) =>
          headers.map((h) => {
            const val = row[h];
            if (val === null) return 'null';
            if (val === undefined) return '';
            if (typeof val === 'object') return JSON.stringify(val);
            return String(val);
          })
        );
      } else {
        headers = ['Index', 'Value'];
        rows = data.map((item, idx) => [
          String(idx),
          typeof item === 'object' && item !== null ? JSON.stringify(item) : String(item),
        ]);
      }
    } else if (data && typeof data === 'object') {
      const entries = Object.entries(data);
      if (entries.length === 0) {
        const empty = colorize('(empty table)', ANSI.gray, useColors);
        if (print) this._output(empty);
        return empty;
      }
      headers = ['Key', 'Value'];
      rows = entries.map(([k, v]) => [
        String(k),
        typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v),
      ]);
    } else {
      throw new TypeError('table() expects an array or plain object.');
    }

    const clippedHeaders = headers.map((h) => truncateText(h, maxCellWidth));
    const clippedRows = rows.map((row) => row.map((cell) => truncateText(cell, maxCellWidth)));

    const widths = clippedHeaders.map((h, i) =>
      Math.max(h.length, ...clippedRows.map((r) => (r[i] ? r[i].length : 0)))
    );

    const b = BORDERS[borderStyle] || BORDERS.unicode;
    const makeRule = (left, mid, right) =>
      colorize(
        `${left}${widths.map((w) => b.horiz.repeat(w + 2)).join(mid)}${right}`,
        ANSI.gray,
        useColors
      );

    const vBar = colorize(b.vert, ANSI.gray, useColors);
    const headerRow = `${vBar} ${clippedHeaders
      .map((h, i) => colorize(padCell(h, widths[i], align), ANSI.bold + ANSI.cyan, useColors))
      .join(` ${vBar} `)} ${vBar}`;

    const bodyRows = clippedRows.map(
      (row) =>
        `${vBar} ${row.map((cell, i) => padCell(cell, widths[i], align)).join(` ${vBar} `)} ${vBar}`
    );

    const rendered = [
      makeRule(b.topLeft, b.topMid, b.topRight),
      headerRow,
      makeRule(b.midLeft, b.midMid, b.midRight),
      ...bodyRows,
      makeRule(b.botLeft, b.botMid, b.botRight),
    ].join('\n');

    if (print) {
      this._output(rendered);
    }
    return rendered;
  }

  /**
   * Formats a visual badge (e.g. " ENV  production ").
   * @param {string} label
   * @param {string} [value]
   * @param {'info' | 'success' | 'warn' | 'error' | 'debug' | 'neutral'} [variant='info']
   * @param {object} [options]
   * @returns {string}
   */
  badge(label, value = '', variant = 'info', options = {}) {
    const useColors = this._useColors(options.colors);
    const style = VARIANT_STYLES[variant] || VARIANT_STYLES.info;
    const tag = colorize(` ${String(label).toUpperCase()} `, style.ansi, useColors);
    const suffix = value !== '' && value !== undefined ? ` ${colorize(String(value), style.fg, useColors)}` : '';
    const rendered = `${tag}${suffix}`;
    if (options.print) {
      this._output(rendered);
    }
    return rendered;
  }

  /**
   * Prints a clean status indicator line.
   * @param {'info' | 'success' | 'warn' | 'error' | 'debug' | 'neutral'} variant
   * @param {string} message
   * @param {object} [options]
   * @returns {string}
   */
  status(variant, message, options = {}) {
    const useColors = this._useColors(options.colors);
    const style = VARIANT_STYLES[variant] || VARIANT_STYLES.info;
    const rendered = `${colorize(style.icon, style.fg + ANSI.bold, useColors)} ${message}`;
    if (options.print !== false) {
      this._output(rendered);
    }
    return rendered;
  }

  /**
   * Renders text inside a bordered box.
   * @param {string} content
   * @param {object} [options]
   * @returns {string}
   */
  box(content, options = {}) {
    const {
      title = '',
      padding = 1,
      borderStyle = 'unicode',
      colors = undefined,
      print = true,
    } = options;

    const useColors = this._useColors(colors);
    const b = BORDERS[borderStyle] || BORDERS.unicode;
    const rawLines = String(content ?? '').split('\n');
    const padX = ' '.repeat(Math.max(0, padding));
    const maxLineWidth = Math.max(
      stripAnsi(title).length + (title ? 2 : 0),
      ...rawLines.map((l) => stripAnsi(l).length)
    );
    const innerWidth = maxLineWidth + padding * 2;

    let topBorder;
    if (title) {
      const titleStr = ` ${title} `;
      const remaining = Math.max(0, innerWidth - stripAnsi(titleStr).length);
      const leftFill = Math.floor(remaining / 2);
      const rightFill = remaining - leftFill;
      topBorder =
        colorize(`${b.topLeft}${b.horiz.repeat(leftFill)}`, ANSI.cyan, useColors) +
        colorize(titleStr, ANSI.bold + ANSI.cyan, useColors) +
        colorize(`${b.horiz.repeat(rightFill)}${b.topRight}`, ANSI.cyan, useColors);
    } else {
      topBorder = colorize(`${b.topLeft}${b.horiz.repeat(innerWidth)}${b.topRight}`, ANSI.cyan, useColors);
    }

    const bottomBorder = colorize(`${b.botLeft}${b.horiz.repeat(innerWidth)}${b.botRight}`, ANSI.cyan, useColors);
    const vBar = colorize(b.vert, ANSI.cyan, useColors);

    const body = rawLines.map((line) => {
      const visible = stripAnsi(line).length;
      const rightSpace = ' '.repeat(Math.max(0, maxLineWidth - visible));
      return `${vBar}${padX}${line}${rightSpace}${padX}${vBar}`;
    });

    const rendered = [topBorder, ...body, bottomBorder].join('\n');
    if (print) this._output(rendered);
    return rendered;
  }

  /**
   * Prints a styled title banner.
   */
  banner(title, subtitle = '', options = {}) {
    const useColors = this._useColors(options.colors);
    const content = subtitle
      ? `${colorize(title, ANSI.bold, useColors)}\n${colorize(subtitle, ANSI.dim, useColors)}`
      : colorize(title, ANSI.bold, useColors);
    return this.box(content, { ...options, padding: options.padding ?? 2 });
  }

  /**
   * Prints a horizontal divider line with an optional centered label.
   */
  divider(label = '', options = {}) {
    const { width = 50, char = '─', colors = undefined, print = true } = options;
    const useColors = this._useColors(colors);
    let rendered;
    if (!label) {
      rendered = colorize(char.repeat(width), ANSI.gray, useColors);
    } else {
      const text = ` ${label} `;
      const rem = Math.max(2, width - text.length);
      const left = Math.floor(rem / 2);
      const right = rem - left;
      rendered =
        colorize(char.repeat(left), ANSI.gray, useColors) +
        colorize(text, ANSI.bold + ANSI.cyan, useColors) +
        colorize(char.repeat(right), ANSI.gray, useColors);
    }
    if (print) this._output(rendered);
    return rendered;
  }

  /**
   * Creates an interactive terminal spinner with clean TTY and non-TTY support.
   * @param {string} initialText
   * @param {object} [options]
   */
  createSpinner(initialText = 'Loading...', options = {}) {
    const frames = Array.isArray(options.frames) && options.frames.length > 0
      ? options.frames
      : DEFAULT_SPINNER_FRAMES;
    const intervalMs = typeof options.interval === 'number' && options.interval > 0 ? options.interval : 80;
    const useColors = this._useColors(options.colors);
    const stream = options.stream || (isNode() ? process.stdout : null);
    const interactive = Boolean(options.interactive ?? (stream && (stream.isTTY || isTTY())));

    let text = String(initialText);
    let timer = null;
    let frameIndex = 0;
    let spinning = false;
    let startedAt = 0;

    const writeLine = (line, newline = false) => {
      if (stream && typeof stream.write === 'function') {
        stream.write(interactive ? `\r\x1b[2K${line}${newline ? '\n' : ''}` : `${line}${newline ? '\n' : ''}`);
      } else {
        this._output(line);
      }
    };

    const renderFrame = () => {
      const frame = colorize(frames[frameIndex % frames.length], ANSI.cyan, useColors);
      frameIndex++;
      writeLine(`${frame} ${text}`, false);
    };

    const stopTimer = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      spinning = false;
    };

    const finish = (icon, colorCode, finalText) => {
      const elapsed = startedAt ? ` ${colorize(`(${formatDuration(now() - startedAt)})`, ANSI.dim, useColors)}` : '';
      stopTimer();
      const msg = finalText !== undefined ? String(finalText) : text;
      writeLine(`${colorize(icon, colorCode, useColors)} ${msg}${elapsed}`, true);
      return spinner;
    };

    const spinner = {
      get isSpinning() {
        return spinning;
      },
      get text() {
        return text;
      },
      start(newText) {
        if (newText !== undefined) text = String(newText);
        if (spinning) return spinner;
        spinning = true;
        startedAt = now();
        if (interactive) {
          renderFrame();
          timer = setInterval(renderFrame, intervalMs);
          if (timer && typeof timer.unref === 'function') timer.unref();
        } else {
          writeLine(`${colorize(frames[0], ANSI.cyan, useColors)} ${text}`, true);
        }
        return spinner;
      },
      update(newText) {
        text = String(newText);
        if (spinning && interactive) renderFrame();
        return spinner;
      },
      succeed(finalText) {
        return finish('✔', ANSI.green + ANSI.bold, finalText);
      },
      fail(finalText) {
        return finish('✖', ANSI.red + ANSI.bold, finalText);
      },
      warn(finalText) {
        return finish('⚠', ANSI.yellow + ANSI.bold, finalText);
      },
      info(finalText) {
        return finish('ℹ', ANSI.cyan + ANSI.bold, finalText);
      },
      stop() {
        stopTimer();
        if (interactive && stream && typeof stream.write === 'function') {
          stream.write('\r\x1b[2K');
        }
        return spinner;
      },
    };

    return spinner;
  }

  /**
   * Creates an interactive progress bar with percentage and ETA calculation.
   * @param {object} [options]
   */
  createProgressBar(options = {}) {
    const total = typeof options.total === 'number' && options.total > 0 ? options.total : 100;
    const width = typeof options.width === 'number' && options.width > 0 ? Math.floor(options.width) : 30;
    const completeChar = options.completeChar || '█';
    const incompleteChar = options.incompleteChar || '░';
    const showPercent = options.showPercent !== false;
    const showEta = options.showEta !== false;
    const useColors = this._useColors(options.colors);
    const stream = options.stream || (isNode() ? process.stdout : null);
    const interactive = Boolean(options.interactive ?? (stream && (stream.isTTY || isTTY())));

    let current = 0;
    let label = String(options.label || '');
    let startedAt = 0;
    let active = false;

    const formatBar = () => {
      const ratio = Math.min(1, Math.max(0, current / total));
      const filled = Math.round(ratio * width);
      const empty = width - filled;
      const bar =
        colorize(completeChar.repeat(filled), ANSI.green, useColors) +
        colorize(incompleteChar.repeat(empty), ANSI.gray, useColors);

      const parts = [];
      if (label) parts.push(label);
      parts.push(`[${bar}]`);
      if (showPercent) parts.push(`${Math.round(ratio * 100)}%`);
      parts.push(`(${current}/${total})`);

      if (showEta && startedAt && current > 0 && current < total) {
        const elapsed = now() - startedAt;
        const rate = current / elapsed;
        const remainingMs = rate > 0 ? (total - current) / rate : 0;
        parts.push(colorize(`ETA ${formatDuration(remainingMs)}`, ANSI.dim, useColors));
      }

      return parts.join(' ');
    };

    const writeBar = (newline = false) => {
      const rendered = formatBar();
      if (stream && typeof stream.write === 'function') {
        stream.write(interactive ? `\r\x1b[2K${rendered}${newline ? '\n' : ''}` : `${rendered}\n`);
      } else {
        this._output(rendered);
      }
      return rendered;
    };

    const bar = {
      get current() {
        return current;
      },
      get total() {
        return total;
      },
      render() {
        return formatBar();
      },
      start(initial = 0) {
        current = Math.min(total, Math.max(0, initial));
        startedAt = now();
        active = true;
        writeBar(false);
        return bar;
      },
      update(value, newLabel) {
        if (!active) startedAt = now();
        active = true;
        current = Math.min(total, Math.max(0, value));
        if (newLabel !== undefined) label = String(newLabel);
        writeBar(current >= total);
        if (current >= total) active = false;
        return bar;
      },
      increment(step = 1, newLabel) {
        return bar.update(current + step, newLabel);
      },
      complete(finalLabel) {
        if (finalLabel !== undefined) label = String(finalLabel);
        current = total;
        active = false;
        writeBar(true);
        return bar;
      },
      stop() {
        active = false;
        return bar;
      },
    };

    return bar;
  }

  /**
   * Animated typewriter output (enhanced & cancellable v2 evolution of v1 typeWriter).
   * Supports both (message, delay, style) and (message, options).
   * @param {string} message
   * @param {number | object} [delayOrOptions=50]
   * @param {string | object} [legacyStyle]
   * @returns {{ stop: () => void, promise: Promise<string> }}
   */
  typeWriter(message, delayOrOptions = 50, legacyStyle = null) {
    const text = String(message ?? '');
    const opts = typeof delayOrOptions === 'object' && delayOrOptions !== null
      ? delayOrOptions
      : { delay: delayOrOptions, style: legacyStyle };

    const delay = typeof opts.delay === 'number' && opts.delay >= 0 ? opts.delay : 50;
    const style = opts.style || null;
    const useColors = this._useColors(opts.colors);
    const stream = opts.stream || (isNode() ? process.stdout : null);

    let index = 0;
    let timer = null;
    let stopped = false;

    let resolvePromise;
    const promise = new Promise((resolve) => {
      resolvePromise = resolve;
    });

    const stop = () => {
      if (stopped) return;
      stopped = true;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      resolvePromise(text.slice(0, index));
    };

    if (text.length === 0) {
      resolvePromise('');
      return { stop, promise };
    }

    timer = setInterval(() => {
      if (stopped) return;
      index++;
      const slice = text.slice(0, index);
      if (isBrowser() && !opts.stream) {
        const css = style ? styleToCss(style) : '';
        if (css) {
          this._logger ? this._logger.config.getConsole().log(`%c${slice}`, css) : console.log(`%c${slice}`, css);
        } else {
          this._output(slice);
        }
      } else if (stream && typeof stream.write === 'function') {
        const char = text[index - 1];
        const styledChar = style && useColors ? colorize(char, styleToAnsi(style), true) : char;
        stream.write(styledChar);
        if (index >= text.length) stream.write('\n');
      } else {
        this._output(slice);
      }

      if (index >= text.length) {
        stop();
      }
    }, delay);

    if (timer && typeof timer.unref === 'function') timer.unref();

    return { stop, promise };
  }

  // ---------------------------------------------------------------------------
  // Safe Interactive Dialogs (fixes v1 infinite recursion & Node safety)
  // ---------------------------------------------------------------------------

  prompt(message, defaultValue = '') {
    if (this._dialogs.prompt) {
      return this._dialogs.prompt(message, defaultValue);
    }
    if (isBrowser() && typeof globalThis.prompt === 'function') {
      return globalThis.prompt(message, defaultValue);
    }
    this._logger?.warn(`prompt("${message}") is not supported in this environment; returning default value.`);
    return defaultValue || null;
  }

  confirm(message) {
    if (this._dialogs.confirm) {
      return Boolean(this._dialogs.confirm(message));
    }
    if (isBrowser() && typeof globalThis.confirm === 'function') {
      return globalThis.confirm(message);
    }
    this._logger?.warn(`confirm("${message}") is not supported in this environment; returning false.`);
    return false;
  }

  alert(message) {
    if (this._dialogs.alert) {
      this._dialogs.alert(message);
      return;
    }
    if (isBrowser() && typeof globalThis.alert === 'function') {
      globalThis.alert(message);
      return;
    }
    this._logger?.info(`[ALERT] ${message}`);
  }
}
