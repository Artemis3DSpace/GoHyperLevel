import { asyncMap } from '../core/async.js';
import type { App, Module } from '../core/app.js';
import { bad, notFound, str } from '../core/http.js';
import { render } from '../core/template.js';
import { now } from '../core/util.js';

/**
 * Eigene Texte für System-Mails – docs/saas.md#system-mails. The agency rewrites subject and text of the mails the system sends to
 * people (invitation, sign-in link, SaaS welcome with "set your password", new account). Each sender passes its built-in text and
 * the values; `app.services.systemMail(key, fallback, vars)` returns the agency's version (merge fields like `{{brand.name}}`,
 * `{{link}}`) or the built-in one. The link must stay in the text, so a custom text can never lock people out.
 */

export const SYSTEM_MAILS: Record<string, { label: string; vars: string[]; subject: string; body: string }> = {
  invite: {
    label: 'Invitation (registration link)',
    vars: ['brand.name', 'link', 'days'],
    subject: 'Invitation to {{brand.name}}',
    body: 'Hello,\n\nYou have been invited to {{brand.name}}. Use this link to register (valid for {{days}} days, can be used once):\n{{link}}\n\nBest regards,\n{{brand.name}}',
  },
  magic_login: {
    label: 'Registration link via email',
    vars: ['brand.name', 'link', 'user.name'],
    subject: 'Your registration link for {{brand.name}}',
    body: 'Hello {{user.name}},\n\nHere is your registration link for {{brand.name}}. It is valid for 15 minutes and can only be used once:\n{{link}}\n\nDidn’t request a link? Then simply ignore this email.\n\n{{brand.name}}',
  },
  saas_welcome: {
    label: 'SaaS: Welcome & set password',
    vars: ['brand.name', 'link', 'user.name', 'user.email', 'location.name', 'plan.name', 'days', 'app_url', 'brand.support_email'],
    subject: 'Welcome to {{brand.name}} – set your password',
    body: 'Hello {{user.name}},\n\nYour account “{{location.name}}” with {{brand.name}} is now ready (plan “{{plan.name}}”).\n\nSet your password here – the link is valid for {{days}} days:\n{{link}}\n\nAfter that, log in at {{app_url}} using {{user.email}}.\n\nKind regards,\n{{brand.name}}',
  },
  saas_new_account: {
    label: 'SaaS: additional account for existing person',
    vars: ['brand.name', 'link', 'user.name', 'location.name', 'plan.name'],
    subject: 'Your new account with {{brand.name}}',
    body: 'Hello {{user.name}},\n\nYour new account “{{location.name}}” with {{brand.name}} is ready (plan “{{plan.name}}”). You can find it under {{link}} once you have logged in.\n\nKind regards,\n{{brand.name}}',
  },
};

export const systemMailsModule: Module = {
  name: 'system-mails',
  migrations: [['001-init', `CREATE TABLE system_mail_texts (key TEXT PRIMARY KEY, subject TEXT NOT NULL, body TEXT NOT NULL, updated_at TEXT NOT NULL);`]],
  register(app: App) {
    const { db, router } = app;
    const custom = async (key: string) => (await db.get<{ subject: string; body: string; updated_at: string }>('SELECT subject, body, updated_at FROM system_mail_texts WHERE key = ?', key));

    /** The agency's text for a system mail, or the sender's built-in one. Values are plain text (the senders escape for HTML). */
    app.services.systemMail = async (key: string, fallback: { subject: string; text: string }, vars: Record<string, unknown>) => {
      const c = (await custom(key));
      if (!c) return fallback;
      try {
        const subject = render(c.subject, vars).replace(/[\r\n]+/g, ' ').trim();
        const text = render(c.body, vars);
        // Without the link the mail would be useless – then the built-in text goes out.
        return subject && vars.link && text.includes(String(vars.link)) ? { subject, text } : fallback;
      } catch {
        return fallback;
      }
    };

    router.get('/api/agency/system-mails', 'admin', async () =>
      (await asyncMap(Object.entries(SYSTEM_MAILS), async ([key, d]) => {
        const c = (await custom(key));
        return { key, label: d.label, vars: d.vars, default_subject: d.subject, default_body: d.body, subject: c?.subject ?? '', body: c?.body ?? '', custom: !!c, updated_at: c?.updated_at ?? null };
      })),
    );
    router.put('/api/agency/system-mails/:key', 'admin', async (ctx) => {
      const d = SYSTEM_MAILS[ctx.params.key];
      if (!d) throw notFound('Unbekannte System-Mail');
      const subject = str(ctx.body?.subject, 'Betreff', { required: true, max: 200 });
      const body = str(ctx.body?.body, 'Text', { required: true, max: 5000 });
      if (!/\{\{\s*link\s*\}\}/.test(body)) throw bad('Der Text muss {{link}} enthalten – sonst kann sich niemand anmelden');
      await db.run('INSERT INTO system_mail_texts (key, subject, body, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET subject = excluded.subject, body = excluded.body, updated_at = excluded.updated_at', ctx.params.key, subject, body, now());
      return { ok: true };
    });
    router.delete('/api/agency/system-mails/:key', 'admin', async (ctx) => {
      await db.run('DELETE FROM system_mail_texts WHERE key = ?', ctx.params.key);
      return { ok: true };
    });
  },
};
