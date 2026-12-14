import { OPS } from './ops.js';
import { NAMES } from './names.js';
import { hasUi, needsServer, type Manifest } from './manifest.js';
import { validateSteps } from './declarative.js';

/**
 * Static checks before a plugin version may become active: size limits, forbidden APIs, external URLs
 * (only hosts the manifest declares *and* an admin allowed), operations vs. declared scopes, entry points vs.
 * code, declarative steps. They are guard rails and good feedback for the AI (the messages go back to it
 * for a repair round) – the real protection is the runtime: sandboxed iframe + CSP, scope-checking bridge,
 * permission-restricted child process. A pattern scan cannot stop a determined attacker, and does not try to.
 */

export const SIZE_LIMITS = { manifest: 8_000, ui: 200_000, server: 100_000, steps: 40_000, total: 320_000 };

export interface PluginFiles {
  manifest: Manifest;
  ui_html: string;
  server_js: string;
  steps: unknown;
}
export interface CheckIssue {
  level: 'error' | 'warn';
  code: string;
  message: string;
}
export interface CheckResult {
  ok: boolean;
  issues: CheckIssue[];
  stats: { ui_bytes: number; server_bytes: number; external_hosts: string[]; ops: string[]; scopes_used: string[] };
}
export interface CheckOptions {
  /** Hosts an admin allowed (policy.allowed_hosts). */
  allowedHosts: string[];
  serverLogic: 'script' | 'declarative' | 'off';
  /** Is the child-process sandbox usable on this server? */
  sandboxOk: boolean;
}

interface Rule {
  re: RegExp;
  code: string;
  message: string;
}

/** Things neither the UI nor server code may use (browser/Node features that reach outside the plugin). */
const COMMON: Rule[] = [
  { re: /\beval\s*\(/, code: 'eval', message: 'eval() is not permitted.' },
  { re: /\bnew\s+Function\b|(?<![.\w])Function\s*\(/, code: 'function-ctor', message: 'Function(...) / new Function is not permitted.' },
  { re: /\b__proto__\b|\bconstructor\s*\.\s*constructor\b|\bconstructor\s*\[/, code: 'proto', message: '__proto__ and constructor.constructor are not permitted.' },
  { re: /\bWebAssembly\b/, code: 'wasm', message: 'WebAssembly is not permitted.' },
  { re: /\bimportScripts\b/, code: 'import-scripts', message: 'importScripts is not permitted.' },
  { re: /\bXMLHttpRequest\b/, code: 'xhr', message: 'XMLHttpRequest is not permitted – data is only available via the gohigh functions.' },
  { re: /\bfetch\s*\(/, code: 'fetch', message: 'fetch() is not permitted – data is only available via the gohigh functions.' },
  { re: /\bWebSocket\b|\bEventSource\b/, code: 'socket', message: 'WebSocket and EventSource are not permitted.' },
  { re: /\bimport\s*\(/, code: 'dynamic-import', message: 'import() is not permitted.' },
];
const UI_ONLY: Rule[] = [
  { re: /\bdocument\s*\.\s*cookie\b/, code: 'cookie', message: 'document.cookie is not permitted.' },
  { re: /\b(?:localStorage|sessionStorage|indexedDB)\b/, code: 'browser-storage', message: 'localStorage/sessionStorage/indexedDB are not permitted – use gohigh.storage.' },
  { re: /\bnavigator\s*\.\s*(?:sendBeacon|serviceWorker|geolocation|mediaDevices|clipboard)\b|\bgetUserMedia\b/, code: 'navigator', message: 'navigator.sendBeacon/serviceWorker/geolocation/mediaDevices/clipboard are not permitted.' },
  { re: /\b(?:webkit)?RTCPeerConnection\b|\bRTCDataChannel\b/, code: 'webrtc', message: 'WebRTC is not permitted.' },
  { re: /\b(?:Shared)?Worker\s*\(|\bcaches\s*\./, code: 'worker', message: 'Workers and the Cache API are not permitted.' },
  { re: /\bwindow\s*\.\s*open\b|(?<![.\w])open\s*\(\s*['"`]/, code: 'window-open', message: 'window.open is not permitted – use gohigh.navigate("contacts/…").' },
  { re: /\b(?:window|document|self|top|parent)\s*\.\s*location\b|(?<!\b(?:const|let|var)\s+)(?<![.\w])location\s*(?:\.\s*(?:href|assign|replace|reload|open)\b|=(?!=))/, code: 'location', message: 'location.* is not permitted – use gohigh.navigate("contacts/…").' },
  { re: /\b(?:window|self|globalThis)\s*\.\s*(?:top|parent|opener|frameElement)\b|(?<![.\w])(?:opener|frameElement)\b/, code: 'frame-escape', message: 'Access to top/parent/opener is not permitted.' },
  { re: /\bpostMessage\b|addEventListener\s*\(\s*['"`]message['"`]/, code: 'post-message', message: 'postMessage is not permitted – the gohigh functions handle the connection to HyperLevel.' },
  { re: /\bdocument\s*\.\s*(?:write|writeln|domain)\b/, code: 'document-write', message: 'document.write/domains are not permitted.' },
  { re: /\bAtomics\b|\bSharedArrayBuffer\b/, code: 'shared-memory', message: 'Atomics/SharedArrayBuffers are not permitted.' },
  { re: /javascript\s*:/i, code: 'js-url', message: 'javascript:-Addresses are not permitted.' },
  { re: /\bcreateElement\s*\(\s*['"`](?:iframe|frame|object|embed|script|link|meta|base)['"`]/i, code: 'create-element', message: 'iframe/object/embed/script/link/meta/base cannot be created.' },
];
const SERVER_ONLY: Rule[] = [
  { re: /\brequire\s*\(/, code: 'require', message: 'require() is not available in the sandbox.' },
  { re: /^\s*(?:import|export)\b/m, code: 'esm', message: 'No import/export: the script runs as a simple script.' },
  { re: /\bprocess\b|\bBuffer\b|\bglobalThis\s*\.\s*(?:process|require)\b/, code: 'node', message: 'process and Buffer are not available in the sandbox.' },
  { re: /\b(?:setTimeout|setInterval|setImmediate|queueMicrotask)\b/, code: 'timers', message: 'There are no timers in the sandbox – use `await` to wait for `gohigh` calls.' },
  { re: /\b(?:ArrayBuffer|Uint8Array|Int8Array|Uint16Array|Int16Array|Uint32Array|Int32Array|Float32Array|Float64Array|DataView|SharedArrayBuffer|Atomics)\b/, code: 'buffers', message: 'Binary data (ArrayBuffer, typed arrays) is not available in the sandbox.' },
];
/** Tags the UI fragment may not contain (it is only a body fragment; the frame supplies everything else). */
const FORBIDDEN_TAGS = ['iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'base', 'meta', 'link', 'html', 'head', 'body', 'title'];
/** Attributes that navigate, embed or phone home. */
const FORBIDDEN_ATTRS = /\s(?:srcdoc|formaction|http-equiv|ping)\s*=/i;

const stripHtmlComments = (s: string) => s.replace(/<!--[\s\S]*?-->/g, ' ');
/** Removes line and block comments of JavaScript (keeps `://` inside URLs). */
const stripJsComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1');

const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const STYLE_RE = /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi;

/** Inline scripts of a UI fragment (what the self-test runs) and the markup without them. */
export function splitUi(html: string): { scripts: string[]; markup: string } {
  const scripts: string[] = [];
  const markup = html.replace(SCRIPT_RE, (_m, _a, body: string) => (scripts.push(body), ' '));
  return { scripts, markup };
}

const URL_RE = /(?:https?:)?\/\/[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(?::\d+)?[^\s"'<>)\\`]*/gi;
/** Namespace URIs are identifiers, not connections. */
const NAMESPACE_HOSTS = new Set(['www.w3.org']);

function hostsIn(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(URL_RE)) {
    let host = '';
    try {
      host = new URL(m[0].startsWith('//') ? `https:${m[0]}` : m[0]).hostname.toLowerCase();
    } catch {
      host = '';
    }
    if (host && !NAMESPACE_HOSTS.has(host)) out.add(host);
  }
  return [...out];
}

const opsUsed = (code: string) => {
  const used = new Set<string>();
  for (const m of code.matchAll(/\bgohigh\s*\.\s*([a-z]+)\s*\.\s*([A-Za-z]+)\s*\(/g)) used.add(`${m[1]}.${m[2]}`);
  for (const m of code.matchAll(/\bgohigh\s*\.\s*call\s*\(\s*['"`]([\w.]+)['"`]/g)) used.add(m[1]);
  return used;
};
const NAMESPACES = new Set(Object.keys(OPS).map((o) => o.split('.')[0]));

export function staticChecks(files: PluginFiles, opts: CheckOptions): CheckResult {
  const issues: CheckIssue[] = [];
  const err = (code: string, message: string) => issues.push({ level: 'error', code, message });
  const warn = (code: string, message: string) => issues.push({ level: 'warn', code, message });
  const m = files.manifest;
  const ui = files.ui_html ?? '';
  const server = files.server_js ?? '';
  const stepsJson = files.steps === undefined || files.steps === null ? '' : JSON.stringify(files.steps);

  // --- sizes ----------------------------------------------------------------------------------
  const manifestSize = JSON.stringify(m).length;
  if (manifestSize > SIZE_LIMITS.manifest) err('size-manifest', `The manifest is too large (${manifestSize} ${SIZE_LIMITS.manifest} characters).`);
  if (ui.length > SIZE_LIMITS.ui) err('size-ui', `The file size is too large (${Math.round(ui.length / 1000)} of ${SIZE_LIMITS.ui / 1000} KB).`);
  if (server.length > SIZE_LIMITS.server) err('size-server', `The server code is too large (${Math.round(server.length / 1000)} of ${SIZE_LIMITS.server / 1000} KB).`);
  if (stepsJson.length > SIZE_LIMITS.steps) err('size-steps', `The steps are too big (${Math.round(stepsJson.length / 1000)} from ${SIZE_LIMITS.steps / 1000} KB).`);
  if (manifestSize + ui.length + server.length + stepsJson.length > SIZE_LIMITS.total) err('size-total', `The plugin is too large overall (maximum ${SIZE_LIMITS.total / 1000} KB).`);

  // --- entry points vs. code --------------------------------------------------------------------
  if (hasUi(m) && ui.trim().length < 20) err('ui-missing', 'The manifest has an interface (page, panels or widgets), but ui_html is empty.');
  if (!hasUi(m) && ui.trim()) warn('ui-unused', 'ui_html is set, but the manifest contains neither page, panels nor widgets.');
  const mode = m.server?.mode;
  if (needsServer(m)) {
    if (opts.serverLogic === 'off') err('server-off', 'According to the policy, server logic is disabled – actions and jobs are not possible.');
    if (mode === 'script') {
      if (opts.serverLogic === 'declarative') err('server-script-off', 'The directive only allows declarative steps (server.mode "declarative"); it does not allow scripts.');
      else if (!opts.sandboxOk) err('sandbox', 'The script sandbox is not available on this server (Node permissions model) – please use server.mode "declarative".');
      if (server.trim().length < 20) err('server-missing', 'server.mode is "script", but server_js is empty.');
      for (const a of m.entries.actions ?? []) if (!new RegExp(`gohigh\\s*\\.\\s*action\\s*\\(\\s*['"\`]${a.id}['"\`]`).test(server)) err('action-missing', `The action “${a.id}” is listed in the manifest, but server_js does not call gohigh.action('${a.id}', …) .`);
      for (const j of m.entries.jobs ?? []) if (!new RegExp(`gohigh\\s*\\.\\s*job\\s*\\(\\s*['"\`]${j.id}['"\`]`).test(server)) err('job-missing', `The job “${j.id}” is listed in the manifest, but server_js does not call gohigh.job('${j.id}', …).`);
    } else if (mode === 'declarative') {
      const v = validateSteps(files.steps, m);
      for (const e of v.errors) err('steps', e);
    }
  } else if (server.trim() || stepsJson.length > 2) warn('server-unused', 'Server code or steps have been set up, but the manifest does not contain any actions or jobs.');
  if (mode === 'declarative' && server.trim()) warn('server-ignored', 'server_js is not executed when server.mode is set to "declarative".');

  // --- forbidden APIs ---------------------------------------------------------------------------
  const { scripts, markup } = splitUi(stripHtmlComments(ui));
  const uiCode = stripJsComments(scripts.join('\n;\n'));
  const attrCode = markup.replace(STYLE_RE, ' ');
  const serverCode = stripJsComments(server);
  const flag = (where: string, rules: Rule[], text: string) => {
    for (const r of rules) if (r.re.test(text)) err(`${where}-${r.code}`, `${where === 'ui' ? 'Surface' : 'Server-Code'}: ${r.message}`);
  };
  flag('ui', [...COMMON, ...UI_ONLY], uiCode);
  // Inline event handlers (onclick="…") are code, too.
  const handlers = [...attrCode.matchAll(/\son[a-z]+\s*=\s*("([^"]*)"|'([^']*)')/gi)].map((x) => x[2] ?? x[3] ?? '').join('\n;\n');
  if (handlers) flag('ui', [...COMMON, ...UI_ONLY], stripJsComments(handlers));
  flag('server', [...COMMON, ...SERVER_ONLY], serverCode);
  for (const tag of FORBIDDEN_TAGS) if (new RegExp(`<\\s*${tag}\\b`, 'i').test(markup)) err('ui-tag', `Content: <${tag}> is not permitted (only a body fragment without iframe/object/embed/base/meta/link).`);
  if (/<\s*script\b[^>]*\btype\s*=\s*["']?module/i.test(markup + ui)) err('ui-module', 'User interface: <script type="module"> is not permitted.');
  if (/(?:href|src|action|formaction|xlink:href)\s*=\s*["']?\s*(?:javascript|vbscript)\s*:/i.test(attrCode)) err('ui-js-url', 'Interface: JavaScript: - Addresses are not permitted.');
  if (FORBIDDEN_ATTRS.test(attrCode)) err('ui-attr', 'Interface: srcdoc, formaction, http-equiv and ping are not permitted.');
  if (/\sform\b[^>]*\saction\s*=/i.test(attrCode) || /<\s*form\b[^>]*\saction\s*=/i.test(attrCode)) err('ui-form-action', 'User interface: <form action> is not permitted – pass input to gohigh using JavaScript.');
  if (/@import\b|expression\s*\(/i.test([...ui.matchAll(STYLE_RE)].map((x) => x[1]).join('\n') + attrCode)) err('ui-css-import', 'User interface: @import and expression() are not permitted in CSS.');

  // --- external URLs ----------------------------------------------------------------------------
  const found = [...new Set([...hostsIn(stripHtmlComments(ui).replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, (s) => stripJsComments(s))), ...hostsIn(serverCode)])];
  const declared = m.externalHosts ?? [];
  for (const h of found) {
    if (!declared.includes(h)) err('url-undeclared', `External address ${h} – Hosts must be listed under \`externalHosts\` in the manifest (and must be approved by an administrator).`);
  }
  for (const h of declared) if (!opts.allowedHosts.includes(h)) err('url-not-allowed', `The host ${h} is not authorised – an admin can authorise it under ${NAMES.werkstatt} → Policies.`);
  if (server && hostsIn(serverCode).length) err('url-server', 'Server code has no network access – addresses are not permitted within it.');
  if (/<a\b[^>]*\shref\s*=\s*["'](?!#|https?:|\/\/)/i.test(attrCode)) warn('ui-relative-link', 'Please use gohigh.navigate("contacts/…") instead of href for links to internal pages.');

  // --- operations vs. scopes ----------------------------------------------------------------------
  const used = new Set<string>([...opsUsed(uiCode), ...opsUsed(stripJsComments(handlers)), ...opsUsed(serverCode)]);
  const scopesUsed = new Set<string>();
  for (const op of used) {
    const def = OPS[op];
    if (!def) {
      if (NAMESPACES.has(op.split('.')[0])) err('op-unknown', `Unknown function ${op} – only the functions listed in the reference are available.`);
      continue;
    }
    if (def.scope) {
      scopesUsed.add(def.scope);
      if (!m.scopes.includes(def.scope)) err('scope-missing', `${op}() requires the “${def.scope}” permission in the manifest (scopes).`);
    }
  }
  for (const s of m.scopes) if (!scopesUsed.has(s)) warn('scope-unused', `The authorisation ‘${s}’ is not used in the code – please only ask for what is necessary.`);

  return {
    ok: !issues.some((i) => i.level === 'error'),
    issues,
    stats: { ui_bytes: ui.length, server_bytes: server.length, external_hosts: found, ops: [...used].sort(), scopes_used: [...scopesUsed].sort() },
  };
}

/** The messages of failed checks as one text block (for the AI's repair round and the build log). */
export const issuesText = (r: CheckResult) => r.issues.filter((i) => i.level === 'error').map((i) => `- ${i.message}`).join('\n');
