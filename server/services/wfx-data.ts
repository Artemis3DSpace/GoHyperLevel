import type { App } from '../core/app.js';
import { parseJson } from '../core/db.js';
import { lookup } from '../core/template.js';
import { normalizeEmail, normalizePhone } from '../core/util.js';
import { evaluate, ExprError } from './expr.js';
import { DATE_OPS, DATE_UNITS, FormatError, NUMBER_OPS, TEXT_OPS, dateOp, numberOp, parseNumber, textOp, tzOrDefault } from './formatters.js';
import { upsertContact } from './contacts.js';
import type { ActionOutcome } from './workflow-engine.js';
import { assign, describeTarget, preview, readPath, requireText, resolve, rowsOf, text, toText, tzOf, type ActionDef, type FieldDef } from './wfx-kit.js';

/**
 * Data steps: run variables, text/number/date formatting, math, copying and bulk-setting fields, lists, JSON,
 * value maps, random picks, the sandboxed "Code" step, and finding contacts and deals. Nothing here sends or calls
 * anything: results go to run variables (`{{var.name}}`) or contact fields.
 */

const TARGET: FieldDef = { key: 'save_to', label: 'Save result to', type: 'target', default: 'var.result', help: 'A variable (e.g. var.summe → {{var.summe}} in later steps) or a contact field.' };
const opts = (o: Record<string, string>): [string, string][] => Object.entries(o);

function fail(e: unknown): never {
  if (e instanceof FormatError || e instanceof ExprError) throw new Error(e.message);
  throw e;
}

/** A list from a value: lists stay, JSON text is read, other text is split at line breaks (or commas). */
export function toList(v: unknown): unknown[] {
  if (Array.isArray(v)) return v;
  if (v === null || v === undefined || v === '') return [];
  if (typeof v === 'object') return Object.entries(v as object).map(([key, value]) => ({ key, value }));
  const s = String(v).trim();
  if (/^\[/.test(s)) {
    try {
      const j = JSON.parse(s);
      if (Array.isArray(j)) return j;
    } catch {
      /* plain text */
    }
  }
  return (s.includes('\n') ? s.split(/\r?\n/) : s.split(',')).map((x) => x.trim()).filter(Boolean);
}

const contactRow = (c: any) => ({ id: c.id, first_name: c.first_name, last_name: c.last_name, name: [c.first_name, c.last_name].filter(Boolean).join(' '), email: c.email, phone: c.phone, company: c.company, tags: c.tags ?? [], custom: c.custom ?? {}, created_at: c.created_at });

export function dataActions(app: App): ActionDef[] {
  const db = app.db;
  const defs: ActionDef[] = [];
  const add = (d: ActionDef) => defs.push(d);

  // --- variables ----------------------------------------------------------------------------------
  add({
    meta: {
      type: 'set_variable',
      label: 'Variablen setzen',
      category: 'data',
      icon: 'braces',
      summary: 'Saves values for the remainder of this run ({{var.name}}).',
      doc: 'Variables apply only to this iteration of the contact and are retained across waiting periods. The value may contain placeholders (e.g. {{contact.custom.budget}}). Using ‘Number’ or ‘List/JSON’ converts the value. Subsequent steps read the variable as {{var.name}}; conditions read it as the ‘var.name’ field.',
      keywords: 'Save variable',
      pure: true,
      fields: [
        {
          key: 'rows',
          label: 'Variablen',
          type: 'rows',
          addLabel: '+ Variable',
          rows: [
            { key: 'name', label: 'Name', type: 'text', placeholder: 'summe' },
            { key: 'value', label: 'Wert', type: 'text', placeholder: '{{contact.custom.budget}}' },
            { key: 'type', label: 'Typ', type: 'select', options: [['text', 'Text'], ['number', 'Zahl'], ['bool', 'Ja/Nein'], ['json', 'List/JSON']], default: 'text' },
          ],
        },
      ],
      sample: { rows: [{ name: 'budget', value: '{{contact.custom.budget}}', type: 'number' }] },
    },
    run: (_run, step, vars) => {
      const rows = rowsOf<{ name: string; value: string; type?: string }>(step.rows, ['name']);
      if (!rows.length) throw new Error('No variable given');
      const out: ActionOutcome = { result: '' };
      for (const r of rows) {
        const name = String(r.name).trim().replace(/^var\./, '');
        let v: unknown = resolve(r.value, vars, { json: r.type === 'json' });
        if (r.type === 'number') {
          v = parseNumber(v);
          if (Number.isNaN(v as number)) throw new Error(`“${name}”: “${preview(r.value, 30)}” is not a number`);
        } else if (r.type === 'bool') v = typeof v === 'boolean' ? v : /^(1|true|ja|yes|an|on)$/i.test(toText(v).trim());
        else if (r.type === 'json' && typeof v === 'string') {
          try {
            v = JSON.parse(v);
          } catch {
            throw new Error(`“${name}”: not valid JSON`);
          }
        } else if (r.type !== 'json' && typeof v !== 'string' && v !== null && typeof v === 'object') v = toText(v);
        assign(out, `var.${name}`, v);
      }
      out.result = `Variables set: ${Object.keys(out.vars ?? {}).join(', ')}`;
      out.output = out.vars;
      return out;
    },
  });

  // --- formatter: text ----------------------------------------------------------------------------
  add({
    meta: {
      type: 'format_text',
      label: 'Format text',
      category: 'data',
      icon: 'text',
      summary: 'Uppercase/lowercase, replace, split, extract, truncate, standardise telephone numbers …',
      doc: 'Applies a text action to a value and saves the result. ‘Split’ returns a list (or – if a position is specified in the second field – a single item). ‘Extract’ takes a regular expression (group 1, if present); dangerous patterns with nested repetitions are rejected. Example: Input {{contact.phone}}, action ‘Standardise telephone number’ → +49…',
      keywords: 'formatter upper lower trim replace split extract regex',
      pure: true,
      fields: [
        { key: 'op', label: 'Action', type: 'select', options: opts(TEXT_OPS), default: 'trim', required: true },
        { key: 'input', label: 'Text', type: 'text', default: '{{contact.first_name}}', help: 'Placeholders allowed.' },
        { key: 'arg1', label: 'Value 1', type: 'text', help: 'Depending on the action: search text, pattern, separator, number, length, text to append …', showIf: { field: 'op', in: ['replace', 'regex_replace', 'split', 'extract', 'substring', 'left', 'right', 'truncate', 'pad_left', 'pad_right', 'prepend', 'append', 'default', 'phone', 'repeat'] } },
        { key: 'arg2', label: 'Value 2', type: 'text', help: 'Replace with / Position (split) / Group (extract) / Length (substring) / Pad with / Suffix', showIf: { field: 'op', in: ['replace', 'regex_replace', 'split', 'extract', 'substring', 'truncate', 'pad_left', 'pad_right'] } },
        TARGET,
      ],
      sample: { op: 'phone', input: '{{contact.phone}}', save_to: 'phone' },
    },
    run: (_run, step, vars) => {
      try {
        const v = textOp(String(step.op ?? 'trim'), resolve(step.input, vars), text(step.arg1, vars), text(step.arg2, vars));
        const out = assign({ result: '' }, step.save_to, Array.isArray(v) ? v : typeof v === 'number' ? v : v);
        out.result = `${describeTarget(step.save_to)} = ${preview(v)}`;
        out.output = v;
        return out;
      } catch (e) {
        return fail(e);
      }
    },
  });

  // --- formatter: number --------------------------------------------------------------------------
  add({
    meta: {
      type: 'format_number',
      label: 'Format number',
      category: 'data',
      icon: 'hash',
      summary: 'Round 1,234.56, either as a currency or a percentage; convert text to a number.',
      doc: 'Also reads numbers in the German format (‘1.234,56’) and returns them in the selected locale. For example, it outputs “1,234.56 €” as the currency (currency selectable). Commercial rounding, rounding up or down to the nearest decimal place.',
      keywords: 'rounding, euro currency, round, per cent',
      pure: true,
      fields: [
        { key: 'op', label: 'Action', type: 'select', options: opts(NUMBER_OPS), default: 'round', required: true },
        { key: 'input', label: 'Number', type: 'text', default: '{{contact.custom.betrag}}' },
        { key: 'digits', label: 'Decimal places', type: 'number', default: 2, showIf: { field: 'op', in: ['round', 'floor', 'ceil', 'format', 'percent', 'fixed'] } },
        { key: 'locale', label: 'Format', type: 'select', options: [['de-DE', '1.234,56 (German)'], ['en-US', '1,234.56 (US)'], ['de-CH', '1’234.56 (Swiss)'], ['fr-FR', '1 234,56 (French)']], default: 'de-DE', showIf: { field: 'op', in: ['format', 'currency', 'percent'] } },
        { key: 'currency', label: 'Currency', type: 'text', default: 'EUR', placeholder: 'EUR', showIf: { field: 'op', in: ['currency'] } },
        { key: 'min', label: 'Minimum', type: 'number', showIf: { field: 'op', in: ['clamp'] } },
        { key: 'max', label: 'Maximum', type: 'number', showIf: { field: 'op', in: ['clamp'] } },
        { key: 'width', label: 'Digits', type: 'number', default: 3, showIf: { field: 'op', in: ['pad'] } },
        TARGET,
      ],
      sample: { op: 'currency', input: '{{contact.custom.betrag}}', currency: 'EUR', save_to: 'var.betrag_text' },
    },
    run: (_run, step, vars) => {
      try {
        const o = { digits: step.digits === '' || step.digits === undefined ? undefined : Number(step.digits), locale: step.locale, currency: step.currency, min: step.min === '' ? undefined : Number(step.min), max: step.max === '' ? undefined : Number(step.max), width: step.width === '' ? undefined : Number(step.width) };
        const v = numberOp(String(step.op ?? 'round'), resolve(step.input, vars), o);
        const out = assign({ result: '' }, step.save_to, v);
        out.result = `${describeTarget(step.save_to)} = ${preview(v)}`;
        out.output = v;
        return out;
      } catch (e) {
        return fail(e);
      }
    },
  });

  // --- formatter: date ----------------------------------------------------------------------------
  add({
    meta: {
      type: 'format_date',
      label: 'Date / time',
      category: 'data',
      icon: 'schedule',
      summary: 'Addieren, abziehen, formatieren, Werktage, Zeitzonen, Differenz, Alter.',
      doc: 'Calculates dates and times in the sub-account’s time zone (or a selected one). Days, weeks, months, years and working days shift the time on the clock – ‘+1 day’ at 12:00 remains 12:00, even after the summer time change. Minutes and hours represent elapsed time. The end of the month is capped (31 Jan + 1 month = 28/29 Feb). Inputs: ISO, DD.MM.YYYY (including time), ‘now’, ‘today’. Formatting patterns: DD.MM.YYYY HH:mm, dddd, D. MMMM YYYY, or ‘date’, ‘datetime’, ‘time’, ‘long’, ‘iso’. Public holidays (for working days): one date YYYY-MM-DD per line.',
      keywords: 'date, time, time zone, business days, format, add, subtract',
      pure: true,
      fields: [
        { key: 'op', label: 'Action', type: 'select', options: opts(DATE_OPS), default: 'add', required: true },
        { key: 'input', label: 'Date', type: 'text', default: 'now', help: '‘now’, ‘today’, a date, or a placeholder such as {{contact.date_of_birth}}.' },
        { key: 'amount', label: 'Qty', type: 'number', default: 1, showIf: { field: 'op', in: ['add', 'subtract'] } },
        { key: 'unit', label: 'Unit', type: 'select', options: opts(DATE_UNITS), default: 'days', showIf: { field: 'op', in: ['add', 'subtract', 'diff'] } },
        { key: 'unit_b', label: 'Bezug', type: 'select', options: [['day', 'Tag'], ['hour', 'Hour'], ['week', 'Week (starting Monday)'], ['month', 'Month'], ['year', 'Year']], default: 'day', showIf: { field: 'op', in: ['start_of', 'end_of'] } },
        { key: 'pattern', label: 'Muster', type: 'text', default: 'DD.MM.YYYY HH:mm', help: 'z. B. DD.MM.YYYY, HH:mm, dddd, "long", "iso"', showIf: { field: 'op', in: ['format', 'convert_tz', 'weekday'] } },
        { key: 'other', label: 'Vergleichsdatum', type: 'text', default: 'now', showIf: { field: 'op', in: ['diff', 'age'] } },
        { key: 'time', label: 'Time (HH:mm)', type: 'time', showIf: { field: 'op', in: ['set_time'] } },
        { key: 'tz', label: 'Zeitzone', type: 'tz', help: 'Blank = sub-account time zone.' },
        { key: 'to_tz', label: 'In Zeitzone', type: 'tz', default: 'UTC', showIf: { field: 'op', in: ['convert_tz'] } },
        { key: 'holidays', label: 'Public holidays (YYYY-MM-DD per line)', type: 'textarea', showIf: { field: 'op', in: ['add', 'subtract', 'is_business_day', 'next_business_day'] } },
        TARGET,
      ],
      sample: { op: 'add', input: 'now', amount: 3, unit: 'business_days', save_to: 'var.faellig' },
    },
    run: async (run, step, vars, fc) => {
      try {
        const tz = tzOrDefault(step.tz || (await tzOf(app, run.location_id)));
        const op = String(step.op ?? 'add');
        const v = dateOp(op, resolve(step.input, vars) ?? 'now', {
          amount: Number(text(step.amount, vars)) || 0,
          unit: op === 'start_of' || op === 'end_of' ? String(step.unit_b ?? 'day') : String(step.unit ?? 'days'),
          pattern: text(step.pattern, vars),
          other: text(step.other, vars) || 'now',
          time: text(step.time, vars),
          tz,
          to_tz: step.to_tz,
          holidays: String(step.holidays ?? '').split(/[\s,;]+/).filter(Boolean),
        });
        const out = assign({ result: '' }, step.save_to, v);
        out.result = `${describeTarget(step.save_to)} = ${preview(v)}`;
        out.output = v;
        return out;
      } catch (e) {
        return fail(e);
      }
    },
  });

  // --- math ---------------------------------------------------------------------------------------
  const MATH_OPS: [string, string][] = [
    ['add', 'A + B'],
    ['subtract', 'A − B'],
    ['multiply', 'A × B'],
    ['divide', 'A ÷ B'],
    ['modulo', 'A mod B (Rest)'],
    ['power', 'A hoch B'],
    ['min', 'The smaller of A and B'],
    ['max', 'Larger than A and B'],
    ['average', 'Average of A and B'],
    ['percent_of', 'B per cent of A'],
    ['percent_change', 'Change from A to B as a percentage'],
    ['formula', 'Own formula (expression)'],
  ];
  add({
    meta: {
      type: 'math',
      label: 'Rechnen',
      category: 'data',
      icon: 'gauge',
      summary: 'Performing calculations on number fields: addition, subtraction, multiplication, division, percentages, custom formulae.',
      doc: 'A and B may be placeholders ({{contact.custom.menge}}); numbers in German format (“1,234.50”) are recognised, and empty values are treated as 0 (a counter that has never been set starts at 0). ‘Custom formula’ provides access to the expression editor, e.g. round(number(contact.custom.preis) * 1.19, 2). Division by 0 results in an error. The result is assigned to a variable or a contact field.',
      keywords: 'math rechnen calc berechnen summe prozent',
      pure: true,
      fields: [
        { key: 'operation', label: 'Rechenart', type: 'select', options: MATH_OPS, default: 'add', required: true },
        { key: 'a', label: 'A', type: 'text', default: '{{contact.custom.preis}}', showIf: { field: 'operation', in: MATH_OPS.map((o) => o[0]).filter((k) => k !== 'formula') } },
        { key: 'b', label: 'B', type: 'text', default: '1', showIf: { field: 'operation', in: MATH_OPS.map((o) => o[0]).filter((k) => k !== 'formula') } },
        { key: 'formula', label: 'Formel', type: 'code', placeholder: 'round(number(contact.custom.price) * 1.19, 2)', showIf: { field: 'operation', in: ['formula'] } },
        { key: 'digits', label: 'Round to decimal places (blank = do not round)', type: 'number' },
        TARGET,
      ],
      sample: { operation: 'multiply', a: '{{contact.custom.menge}}', b: '{{contact.custom.preis}}', digits: 2, save_to: 'var.summe' },
    },
    run: async (run, step, vars) => {
      const op = String(step.operation ?? 'add');
      let value: number;
      try {
        if (op === 'formula') {
          const r = evaluate(requireText(step.formula, 'Formula'), { contact: vars.contact, event: vars.event, var: vars.var, location: { name: vars.location?.name } }, { tz: (await tzOf(app, run.location_id)) });
          value = parseNumber(r.value);
        } else {
          // an empty value counts as 0 (a counter that was never set starts at 0)
          const n = (v: unknown) => (text(v, vars).trim() === '' ? 0 : parseNumber(text(v, vars)));
          const a = n(step.a);
          const b = n(step.b);
          if (Number.isNaN(a)) throw new Error(`A (“${preview(text(step.a, vars), 30)}”) is not a number`);
          if (Number.isNaN(b) && op !== 'average') throw new Error(`B (“${preview(text(step.b, vars), 30)}”) is not a number`);
          switch (op) {
            case 'add': value = a + b; break;
            case 'subtract': value = a - b; break;
            case 'multiply': value = a * b; break;
            case 'divide':
              if (b === 0) throw new Error('Division by zero');
              value = a / b;
              break;
            case 'modulo':
              if (b === 0) throw new Error('Division by zero');
              value = a % b;
              break;
            case 'power': value = a ** b; break;
            case 'min': value = Math.min(a, b); break;
            case 'max': value = Math.max(a, b); break;
            case 'average': value = (a + b) / 2; break;
            case 'percent_of': value = (a * b) / 100; break;
            case 'percent_change':
              if (a === 0) throw new Error('A change relative to 0 is not defined');
              value = ((b - a) / Math.abs(a)) * 100;
              break;
            default: throw new Error(`Unknown operation ${op}`);
          }
        }
      } catch (e) {
        return fail(e);
      }
      if (!Number.isFinite(value)) throw new Error('The result is not a number');
      const digits = step.digits === '' || step.digits === undefined || step.digits === null ? undefined : Number(step.digits);
      const result = digits === undefined || Number.isNaN(digits) ? value : (numberOp('round', value, { digits }) as number);
      const out = assign({ result: '' }, step.save_to, result);
      out.result = `${describeTarget(step.save_to)} = ${result}`;
      out.output = result;
      return out;
    },
  });

  // --- copy / bulk fields -------------------------------------------------------------------------
  add({
    meta: {
      type: 'copy_field',
      label: 'Copy field',
      category: 'data',
      icon: 'copy',
      summary: 'Copies a value into another field or variable – optionally converted.',
      doc: 'Source: a contact field (first_name, custom.telefon2), a value from the event (event.order.id) or a variable (var.name). Optionally convert (lower case, upper case, trim, telephone number, number) and only write if the target is still empty.',
      keywords: 'copy copy apply mapping',
      pure: true,
      fields: [
        { key: 'from', label: 'Source', type: 'text', placeholder: 'custom.phone2  ·  event.order.id  ·  var.name', required: true },
        { key: 'to', label: 'Target', type: 'target', default: 'custom.', required: true },
        { key: 'transform', label: 'Transform', type: 'select', options: [['', 'None'], ['trim', 'Remove spaces'], ['lower', 'lowercase'], ['upper', 'UPPERCASE'], ['title', 'Title case'], ['phone', 'Standardise phone number'], ['number', 'Convert to number']] },
        { key: 'only_if_empty', label: 'Only write if the target is empty', type: 'bool' },
      ],
      sample: { from: 'event.answers.Phone', to: 'phone', transform: 'phone' },
    },
    run: (_run, step, vars) => {
      const from = requireText(step.from, 'Source');
      let v = readPath(vars, from);
      if (v === undefined || v === null || v === '') return { result: `Source ${from} is empty – nothing copied` };
      const tr = String(step.transform ?? '');
      if (tr === 'number') {
        const n = parseNumber(v);
        if (Number.isNaN(n)) throw new Error(`“${preview(toText(v), 30)}” is not a number`);
        v = n;
      } else if (tr) v = textOp(tr === 'lower' ? 'lower' : tr === 'upper' ? 'upper' : tr, toText(v));
      const to = requireText(step.to, 'Target');
      if (step.only_if_empty) {
        const cur = readPath(vars, to.startsWith('var.') ? to : to);
        if (cur !== undefined && cur !== null && cur !== '') return { result: `${to} is already filled – not overwritten` };
      }
      const out = assign({ result: '' }, to, v);
      out.result = `${from} → ${to}: ${preview(v)}`;
      return out;
    },
  });

  add({
    meta: {
      type: 'set_fields',
      label: 'Mehrere Felder setzen',
      category: 'data',
      icon: 'edit',
      summary: 'Sets multiple contact fields (or variables) at once.',
      doc: 'One target and one value per line, with placeholders. Targets: standard fields (city, company, etc.), custom fields (custom.budget) or variables (var.name). If a field actually changes, the ‘Field changed’ event is triggered.',
      keywords: 'bulk felder setzen update',
      pure: true,
      fields: [
        {
          key: 'rows',
          label: 'Felder',
          type: 'rows',
          addLabel: '+ Feld',
          rows: [
            { key: 'field', label: 'Feld', type: 'target', default: 'custom.' },
            { key: 'value', label: 'Wert', type: 'text', placeholder: '{{event.answers.Stadt}}' },
          ],
        },
      ],
      sample: { rows: [{ field: 'city', value: '{{event.answers.Stadt}}' }, { field: 'custom.quelle', value: 'Messe 2026' }] },
    },
    run: (_run, step, vars) => {
      const rows = rowsOf<{ field: string; value: string }>(step.rows, ['field']);
      if (!rows.length) throw new Error('No fields given');
      const out: ActionOutcome = { result: '' };
      for (const r of rows) assign(out, String(r.field).trim(), resolve(r.value, vars, { json: false }));
      const names = [...Object.keys(out.fields ?? {}), ...Object.keys(out.vars ?? {}).map((k) => `var.${k}`)];
      out.result = `${names.length} Feld${names.length === 1 ? '' : 'er'} gesetzt: ${names.join(', ')}`;
      return out;
    },
  });

  add({
    meta: {
      type: 'clear_fields',
      label: 'Felder leeren',
      category: 'data',
      icon: 'trash',
      summary: 'Clears contact fields or variables.',
      doc: 'Custom fields are removed, standard fields are set to blank, and variables are deleted. The email and telephone fields cannot be left blank if the contact would otherwise be unreachable – in which case an error occurs.',
      keywords: 'clear delete empty reset',
      pure: true,
      fields: [{ key: 'rows', label: 'Felder', type: 'rows', addLabel: '+ Feld', rows: [{ key: 'field', label: 'Feld', type: 'target', default: 'custom.' }] }],
      sample: { rows: [{ field: 'custom.zwischenstand' }, { field: 'var.tmp' }] },
    },
    run: (_run, step, vars) => {
      const rows = rowsOf<{ field: string }>(step.rows, ['field']);
      if (!rows.length) throw new Error('No fields given');
      const out: ActionOutcome = { result: '' };
      for (const r of rows) {
        const f = String(r.field).trim();
        if (f.startsWith('var.')) out.vars = { ...(out.vars ?? {}), [f.slice(4)]: null };
        else {
          if ((f === 'email' || f === 'phone') && !(f === 'email' ? vars.contact?.phone : vars.contact?.email)) throw new Error('Email and phone must not both become empty');
          out.fields = { ...(out.fields ?? {}), [f]: null };
        }
      }
      out.result = `Geleert: ${rows.map((r) => r.field).join(', ')}`;
      return out;
    },
  });

  // --- lists --------------------------------------------------------------------------------------
  const ARRAY_OPS: [string, string][] = [
    ['split', 'Text teilen (Trenner)'],
    ['from_tags', 'Contact tags as a list'],
    ['json', 'JSON text in a list'],
    ['join', 'Merge list into text'],
    ['count', 'Anzahl'],
    ['first', 'Erstes Element'],
    ['last', 'Letztes Element'],
    ['at', 'Element an Position'],
    ['unique', 'Remove duplicates'],
    ['sort', 'Sortieren'],
    ['reverse', 'Umkehren'],
    ['slice', 'Excerpt (from, number)'],
    ['contains', 'Does this contain a value? (yes/no)'],
    ['filter_text', 'Only entries containing text'],
    ['sum', 'Summe'],
    ['pluck', 'Drag a field from objects'],
  ];
  add({
    meta: {
      type: 'array_op',
      label: 'Edit list',
      category: 'data',
      icon: 'list',
      summary: 'Building and transforming lists: splitting, joining, counting, sorting, filtering, totalling.',
      doc: 'The input can be a list ({{var.items}}), JSON text or text with one entry per line (or comma-separated). The result (list, text or number) is stored in a variable – e.g. as input for the loop.',
      keywords: 'array list split join count sort unique',
      pure: true,
      fields: [
        { key: 'op', label: 'Action', type: 'select', options: ARRAY_OPS, default: 'split', required: true },
        { key: 'input', label: 'List / Text', type: 'text', placeholder: '{{var.items}}', showIf: { field: 'op', in: ARRAY_OPS.map((o) => o[0]).filter((k) => k !== 'from_tags') } },
        { key: 'arg', label: 'Value', type: 'text', help: 'Separator, Position, Search text, Field name … depending on the action', showIf: { field: 'op', in: ['split', 'join', 'at', 'slice', 'contains', 'filter_text', 'pluck'] } },
        { key: 'arg2', label: 'Count', type: 'text', showIf: { field: 'op', in: ['slice'] } },
        { key: 'save_to', label: 'Save result to', type: 'target', default: 'var.liste' },
      ],
      sample: { op: 'split', input: '{{contact.custom.interessen}}', arg: ',', save_to: 'var.interessen' },
    },
    run: (_run, step, vars) => {
      const op = String(step.op ?? 'split');
      const arg = text(step.arg, vars);
      const input = op === 'from_tags' ? vars.contact?.tags : resolve(step.input, vars, { json: true });
      const list = op === 'split' ? (arg ? toText(input).split(arg) : [toText(input)]) : toList(input);
      let v: unknown;
      switch (op) {
        case 'split': v = list.map((x) => String(x).trim()).filter((x) => x !== ''); break;
        case 'from_tags': v = [...list]; break;
        case 'json': v = toList(input); break;
        case 'join': v = list.map(toText).join(arg === '' ? ', ' : arg); break;
        case 'count': v = list.length; break;
        case 'first': v = list[0] ?? ''; break;
        case 'last': v = list[list.length - 1] ?? ''; break;
        case 'at': v = list[Number(arg) < 0 ? list.length + Number(arg) : Number(arg)] ?? ''; break;
        case 'unique': v = [...new Map(list.map((x) => [JSON.stringify(x), x])).values()]; break;
        case 'sort': v = [...list].sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : toText(a).localeCompare(toText(b), 'de', { numeric: true }))); break;
        case 'reverse': v = [...list].reverse(); break;
        case 'slice': v = list.slice(Number(arg) || 0, (Number(arg) || 0) + (Number(text(step.arg2, vars)) || list.length)); break;
        case 'contains': v = list.some((x) => toText(x).toLowerCase() === arg.toLowerCase()) ? 'ja' : 'nein'; break;
        case 'filter_text': v = list.filter((x) => toText(x).toLowerCase().includes(arg.toLowerCase())); break;
        case 'sum': v = list.map((x) => parseNumber(x)).filter((n) => !Number.isNaN(n)).reduce((a, b) => a + b, 0); break;
        case 'pluck': v = list.map((x) => lookup(x, arg)).filter((x) => x !== undefined && x !== null); break;
        default: throw new Error(`Unknown action ${op}`);
      }
      const out = assign({ result: '' }, step.save_to, v, 'var.liste');
      out.result = `${describeTarget(step.save_to, 'var.liste')} = ${Array.isArray(v) ? `List with ${v.length} items` : preview(v)}`;
      out.output = v;
      return out;
    },
  });

  add({
    meta: {
      type: 'json_extract',
      label: 'Read JSON',
      category: 'data',
      icon: 'braces',
      summary: 'Parses values from JSON (e.g. an API response) into variables or fields.',
      doc: 'Source: JSON text or an object derived from the data, e.g. {{var.response}} or {{event.payload}}. Paths containing full stops, list items as numbers: data.items.0.id. Each line assigns a value to a variable or a contact field; if a path is missing, the target remains unchanged.',
      keywords: 'json path api response parse antwort',
      pure: true,
      fields: [
        { key: 'input', label: 'JSON / Object', type: 'text', default: '{{var.response}}', required: true },
        { key: 'rows', label: 'Values', type: 'rows', addLabel: '+ Value', rows: [{ key: 'path', label: 'Path', type: 'text', placeholder: 'data.items.0.id' }, { key: 'to', label: 'Save to', type: 'target', default: 'var.' }] },
      ],
      sample: { input: '{{var.response}}', rows: [{ path: 'data.id', to: 'custom.crm_id' }] },
    },
    run: (_run, step, vars) => {
      let data = resolve(step.input, vars, { json: true });
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch {
          throw new Error('The source is not valid JSON');
        }
      }
      const rows = rowsOf<{ path: string; to: string }>(step.rows, ['path']);
      if (!rows.length) throw new Error('No paths given');
      const out: ActionOutcome = { result: '' };
      const missing: string[] = [];
      for (const r of rows) {
        const v = lookup(data, String(r.path).trim());
        if (v === undefined || v === null) missing.push(r.path);
        else assign(out, r.to, v);
      }
      const set = [...Object.keys(out.fields ?? {}), ...Object.keys(out.vars ?? {}).map((k) => `var.${k}`)];
      out.result = `${set.length} value${set.length === 1 ? '' : 's'} applied${missing.length ? ` · not found: ${missing.join(', ')}` : ''}`;
      return out;
    },
  });

  add({
    meta: {
      type: 'value_map',
      label: 'Wert zuordnen',
      category: 'data',
      icon: 'sort',
      summary: 'Maps a value via a table (e.g. town → region).',
      doc: 'The first line whose ‘If’ condition matches the input value returns the ‘Then’ value; otherwise, the fallback value is returned. The comparison is case-insensitive. Useful for campaign codes, countries and price tiers.',
      keywords: 'map lookup table mapping switch',
      pure: true,
      fields: [
        { key: 'input', label: 'Wert', type: 'text', default: '{{contact.city}}', required: true },
        { key: 'rows', label: 'Table', type: 'rows', addLabel: '+ Row', rows: [{ key: 'from', label: 'If', type: 'text' }, { key: 'to', label: 'Then', type: 'text' }] },
        { key: 'default', label: 'Ersatzwert', type: 'text', help: 'If none apply (blank = no change to the input).' },
        TARGET,
      ],
      sample: { input: '{{contact.city}}', rows: [{ from: 'Cologne', to: 'West' }, { from: 'Berlin', to: 'Ost' }], default: 'Other', save_to: 'custom.region' },
    },
    run: (_run, step, vars) => {
      const v = text(step.input, vars);
      const rows = rowsOf<{ from: string; to: string }>(step.rows, ['from']);
      const hit = rows.find((r) => text(r.from, vars).trim().toLowerCase() === v.trim().toLowerCase());
      const res = hit ? text(hit.to, vars) : step.default !== undefined && step.default !== '' ? text(step.default, vars) : v;
      const out = assign({ result: '' }, step.save_to, res);
      out.result = `${preview(v, 30)} → ${preview(res, 30)}${hit ? '' : ' (no results)'}`;
      return out;
    },
  });

  add({
    meta: {
      type: 'random_pick',
      label: 'Zufall',
      category: 'data',
      icon: 'shapes',
      summary: 'Select a random entry, a random number or a unique ID.',
      doc: 'List: one value per line; one is selected. Number: between a minimum and a maximum. ID: a random, unique identifier (e.g. for voucher codes with a prefix).',
      keywords: 'randomly generate an ID code',
      pure: true,
      fields: [
        { key: 'mode', label: 'Art', type: 'select', options: [['list', 'Entry from list'], ['number', 'Zufallszahl'], ['code', 'Random code']], default: 'list' },
        { key: 'options', label: 'Entries (one per line)', type: 'textarea', showIf: { field: 'mode', in: ['list'] } },
        { key: 'min', label: 'Minimum', type: 'number', default: 1, showIf: { field: 'mode', in: ['number'] } },
        { key: 'max', label: 'Maximum', type: 'number', default: 100, showIf: { field: 'mode', in: ['number'] } },
        { key: 'prefix', label: 'Prefix', type: 'text', default: 'GH-', showIf: { field: 'mode', in: ['code'] } },
        { key: 'length', label: 'Length', type: 'number', default: 8, showIf: { field: 'mode', in: ['code'] } },
        TARGET,
      ],
      sample: { mode: 'code', prefix: 'WILLKOMMEN-', length: 6, save_to: 'var.gutschein' },
    },
    run: (_run, step, vars) => {
      const rnd: () => number = app.services.wfxRandom ?? Math.random;
      const mode = String(step.mode ?? 'list');
      let v: unknown;
      if (mode === 'number') {
        const lo = Math.ceil(Number(step.min ?? 1));
        const hi = Math.floor(Number(step.max ?? 100));
        v = hi <= lo ? lo : lo + Math.floor(rnd() * (hi - lo + 1));
      } else if (mode === 'code') {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const n = Math.min(40, Math.max(4, Number(step.length) || 8));
        v = text(step.prefix, vars) + Array.from({ length: n }, () => chars[Math.floor(rnd() * chars.length)]).join('');
      } else {
        const list = String(step.options ?? '').split(/\r?\n/).map((x) => text(x, vars).trim()).filter(Boolean);
        if (!list.length) throw new Error('No entries given');
        v = list[Math.floor(rnd() * list.length)];
      }
      const out = assign({ result: '' }, step.save_to, v);
      out.result = `${describeTarget(step.save_to)} = ${preview(v)}`;
      return out;
    },
  });

  // --- code ---------------------------------------------------------------------------------------
  add({
    meta: {
      type: 'code',
      label: 'Code (Expression)',
      category: 'data',
      icon: 'code',
      summary: 'Simple calculations in a secure mini-language – without JavaScript and without access to the server.',
      doc: 'An expression or short programme: calculations, comparisons, text functions, lists (map, filter, sum …), date functions, a ? b : c, let/if/for/while, return. Available: contact, event, var, location. Use `var.name = …` to change variables; the return value goes into ‘Save result to’. Limitations: 8,000 characters, 20,000 calculation steps, 150 ms, no network, no files, no eval. Example: contact.custom.budget > 1000 ? "vip" : "standard".',
      keywords: 'code javascript script ausdruck expression formel',
      pure: true,
      fields: [
        { key: 'code', label: 'Code', type: 'code', placeholder: 'let net = number(contact.custom.preis);\nreturn round(net * 1.19, 2);', required: true },
        TARGET,
      ],
      sample: { code: 'contact.custom.budget > 1000 ? "vip" : "standard"', save_to: 'var.segment' },
    },
    run: async (run, step, vars) => {
      const source = requireText(step.code, 'Code');
      let r;
      try {
        r = evaluate(source, { contact: vars.contact, event: vars.event, var: vars.var, location: { name: vars.location?.name, timezone: vars.location?.timezone } }, { tz: (await tzOf(app, run.location_id)) });
      } catch (e) {
        return fail(e);
      }
      const out: ActionOutcome = { result: '', vars: { ...r.vars } };
      if (r.value !== null || step.save_to) assign(out, step.save_to, r.value);
      out.result = `${describeTarget(step.save_to)} = ${preview(r.value)} (${r.steps} steps)`;
      out.output = { value: r.value, vars: r.vars };
      return out;
    },
  });

  // --- find ---------------------------------------------------------------------------------------
  const lookupContact = async (loc: string, by: string, value: string, key: string): Promise<any | undefined> => {
    const v = value.trim();
    if (!v) return undefined;
    let row: any;
    if (by === 'email') row = (await db.get('SELECT * FROM contacts WHERE location_id = ? AND email = ? ORDER BY created_at LIMIT 1', loc, normalizeEmail(v)));
    else if (by === 'phone') row = (await db.get('SELECT * FROM contacts WHERE location_id = ? AND phone = ? ORDER BY created_at LIMIT 1', loc, normalizePhone(v)));
    else if (by === 'name') row = (await db.get(`SELECT * FROM contacts WHERE location_id = ? AND lower(trim(first_name || ' ' || last_name)) = ? ORDER BY created_at LIMIT 1`, loc, v.toLowerCase().replace(/\s+/g, ' ')));
    else if (by === 'company') row = (await db.get('SELECT * FROM contacts WHERE location_id = ? AND lower(company) = ? ORDER BY created_at LIMIT 1', loc, v.toLowerCase()));
    else if (by === 'custom') {
      if (!/^[\w-]{1,60}$/.test(key)) throw new Error('Invalid field key');
      row = (await db.get(`SELECT * FROM contacts WHERE location_id = ? AND json_extract(custom, ?) = ? ORDER BY created_at LIMIT 1`, loc, `$.${key}`, v));
    } else if (by === 'id') row = (await db.get('SELECT * FROM contacts WHERE location_id = ? AND id = ?', loc, v));
    else throw new Error(`Unknown search ${by}`);
    return row ? parseJson(row, ['tags', 'custom']) : undefined;
  };
  const FIND_BY: [string, string][] = [['email', 'Email'], ['phone', 'Phone'], ['name', 'First name and surname'], ['company', 'Company'], ['custom', 'Custom field'], ['id', 'Contact ID']];
  const findFields = (extra: FieldDef[] = []): FieldDef[] => [
    { key: 'by', label: 'Search by', type: 'select', options: FIND_BY, default: 'email', required: true },
    { key: 'custom_key', label: 'Custom field key', type: 'text', placeholder: 'customer_number', showIf: { field: 'by', in: ['custom'] } },
    { key: 'value', label: 'Value', type: 'text', default: '{{event.answers.Email}}', required: true, help: 'Placeholders allowed, e.g. {{event.payload.email}}.' },
    ...extra,
  ];

  add({
    meta: {
      type: 'find_contact',
      label: 'Find contact',
      category: 'crm',
      icon: 'contact',
      summary: 'Searches for a contact (email, telephone, name, custom field) and records the result.',
      doc: 'Sets {{var.contact_found}} (yes/no) and {{var.found_contact.*}} (id, first_name, email, tags, custom …). Selecting ‘Continue with this contact’ runs the following steps for the contact found (useful for company events or webhooks). If none is found, the process can end or continue.',
      keywords: 'search find lookup contact',
      pure: true,
      fields: findFields([
        { key: 'switch_contact', label: 'Continue with the contact found', type: 'bool' },
        { key: 'on_missing', label: 'If none are found', type: 'select', options: [['continue', 'Continue (contact_found = no)'], ['end', 'Cancel process']], default: 'continue' },
      ]),
      provides: ['var.contact_found', 'var.found_contact'],
      sample: { by: 'email', value: '{{event.payload.email}}', switch_contact: true },
    },
    run: async (run, step, vars) => {
      const c = (await lookupContact(run.location_id, String(step.by ?? 'email'), text(step.value, vars), text(step.custom_key, vars)));
      if (!c) {
        if (step.on_missing === 'end') return { result: 'No contact found – process terminated', end: true, vars: { contact_found: false, found_contact: null } };
        return { result: 'No contact found', vars: { contact_found: false, found_contact: null } };
      }
      const row = contactRow(c);
      return { result: `Found: ${row.name || row.email || row.id}`, vars: { contact_found: true, found_contact: row }, output: row, ...(step.switch_contact ? { contact_id: c.id } : {}) };
    },
  });

  add({
    meta: {
      type: 'find_or_create_contact',
      label: 'Find or create contact',
      category: 'crm',
      icon: 'contact',
      summary: 'Finds a contact or creates a new one using the specified fields.',
      doc: 'Similar to ‘Search for contact’, but if no matches are found, a new contact is created (with the source ‘Workflow’ and the tags). Contacts found can be updated using the fields. {{var.contact_created}} indicates whether a new contact has been created.',
      keywords: 'find or create upsert create contact',
      fields: findFields([
        {
          key: 'rows',
          label: 'Fields for a new contact',
          type: 'rows',
          addLabel: '+ Feld',
          rows: [{ key: 'field', label: 'Feld', type: 'contact_field' }, { key: 'value', label: 'Wert', type: 'text' }],
        },
        { key: 'tags', label: 'Tags for new contacts', type: 'tags' },
        { key: 'update_existing', label: 'Update found contacts with the fields', type: 'bool' },
        { key: 'switch_contact', label: 'Continue with this contact', type: 'bool', default: true },
      ]),
      provides: ['var.contact_found', 'var.contact_created', 'var.found_contact'],
      sample: { by: 'email', value: '{{event.payload.email}}', rows: [{ field: 'first_name', value: '{{event.payload.name}}' }], tags: ['webhook'] },
    },
    run: async (run, step, vars) => {
      const loc = run.location_id;
      const by = String(step.by ?? 'email');
      const value = text(step.value, vars);
      const found = (await lookupContact(loc, by, value, text(step.custom_key, vars)));
      const input: Record<string, any> = {};
      const custom: Record<string, string> = {};
      for (const r of rowsOf<{ field: string; value: string }>(step.rows, ['field'])) {
        const f = String(r.field).trim();
        const v = text(r.value, vars);
        if (f.startsWith('custom.')) custom[f.slice(7)] = v;
        else input[f] = v;
      }
      if (Object.keys(custom).length) input.custom = custom;
      if (by === 'email' && value && !input.email) input.email = value;
      if (by === 'phone' && value && !input.phone) input.phone = value;
      const tags = Array.isArray(step.tags) ? step.tags.map(String) : [];
      if (found) {
        let c = found;
        if (step.update_existing && Object.keys(input).length) c = (await upsertContact(app, loc, { ...input, id: found.id }, { source: 'Workflow' })).contact;
        const row = contactRow(c);
        return { result: `Found: ${row.name || row.email}`, vars: { contact_found: true, contact_created: false, found_contact: row }, output: row, ...(step.switch_contact !== false ? { contact_id: c.id } : {}) };
      }
      if (!input.email && !input.phone && !input.first_name && !input.last_name && !input.company) throw new Error('Details are missing to create it (email, phone or name)');
      const { contact } = (await upsertContact(app, loc, input, { source: 'Workflow', tags }));
      const row = contactRow(contact);
      return { result: `Created: ${row.name || row.email}`, vars: { contact_found: false, contact_created: true, found_contact: row }, output: row, ...(step.switch_contact !== false ? { contact_id: contact.id } : {}) };
    },
  });

  add({
    meta: {
      type: 'find_opportunity',
      label: 'Find deal',
      category: 'sales',
      icon: 'deal',
      summary: 'Searches for a deal associated with the contact (pipeline, status) and saves it as {{var.deal.*}}.',
      doc: 'Sets {{var.deal_found}} (yes/no) and {{var.deal.*}} (id, name, value, status, stage_id, pipeline_id, stage_name). Typically followed by a condition (“Deal value greater than …”) or “Amend deal”.',
      keywords: 'search for a deal opportunity',
      pure: true,
      fields: [
        { key: 'pipeline_id', label: 'Pipeline', type: 'pipeline', help: 'Blank = any.' },
        { key: 'status', label: 'Status', type: 'select', options: [['open', 'Open'], ['won', 'Gewonnen'], ['lost', 'Verloren'], ['abandoned', 'Aufgegeben'], ['any', 'Beliebig']], default: 'open' },
        { key: 'which', label: 'Welcher', type: 'select', options: [['newest', 'Neuester'], ['oldest', 'Oldest'], ['highest', 'Highest value']], default: 'newest' },
      ],
      provides: ['var.deal_found', 'var.deal'],
      sample: { status: 'open', which: 'newest' },
    },
    run: async (run, step) => {
      const where = ['contact_id = ?', 'location_id = ?'];
      const params: any[] = [run.contact_id, run.location_id];
      if (step.pipeline_id) (where.push('pipeline_id = ?'), params.push(step.pipeline_id));
      if (step.status && step.status !== 'any') (where.push('status = ?'), params.push(step.status));
      const order = step.which === 'oldest' ? 'created_at ASC' : step.which === 'highest' ? 'value DESC, created_at DESC' : 'created_at DESC';
      const o = (await db.get<any>(`SELECT * FROM opportunities WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT 1`, ...params));
      if (!o) return { result: 'No deal found', vars: { deal_found: false, deal: null } };
      const pipe = parseJson((await db.get<any>('SELECT * FROM pipelines WHERE id = ? AND location_id = ?', o.pipeline_id, run.location_id)), ['stages']);
      const stage = pipe?.stages?.find((s: any) => s.id === o.stage_id);
      const deal = { id: o.id, name: o.name, value: o.value, status: o.status, pipeline_id: o.pipeline_id, pipeline_name: pipe?.name ?? '', stage_id: o.stage_id, stage_name: stage?.name ?? '', created_at: o.created_at };
      return { result: `Deal “${o.name}” (${o.value} €, ${stage?.name ?? o.status})`, vars: { deal_found: true, deal }, output: deal };
    },
  });

  return defs;
}
