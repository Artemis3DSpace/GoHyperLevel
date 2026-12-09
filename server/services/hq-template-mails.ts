/**
 * Emails for the Software & SaaS HQ template (server/services/hq-template.ts).
 * Artemis Fusion edition: English (UK tone), plain text with merge fields.
 * Workflows and templates share the same copy. `{{location.name}}` is the sub-account company name.
 */

export interface HqMail {
  name: string;
  subject: string;
  body: string;
}

const sign = '\n\nKind regards\n{{location.name}}';

export const HQ_MAILS = {
  waitlistWelcome: {
    name: 'Waitlist 1 – Welcome',
    subject: 'You are on the waitlist 🎉',
    body: `Hello {{contact.first_name|}},

thanks for confirming your sign-up – you are now on the waitlist for HyperLevel Cloud.

What to expect:
- We invite people in waves so support stays solid for everyone.
- You will get roughly one email a week from us, no more.
- HyperLevel is open source (AGPL). You can always self-host for free.

One favour: reply briefly and tell me which tool you use today and what frustrates you most. I read every reply myself.${sign}`,
  },
  waitlistWhy: {
    name: 'Waitlist 2 – Why we are building this',
    subject: 'Why we are building HyperLevel',
    body: `Hello {{contact.first_name|}},

many small firms pay for CRM, newsletters, bookings, invoices and helpdesk as five different subscriptions – and none of them share data.

HyperLevel puts that into one surface, hosted in the EU or on your own server. We run our own company on it – every email you get from us comes from HyperLevel.

Where we still fall short, we say so honestly. The roadmap is public, and waitlist requests land on our desk first.${sign}`,
  },
  waitlistInvite: {
    name: 'Waitlist 3 – Invitation',
    subject: 'Your HyperLevel Cloud access is ready',
    body: `Hello {{contact.first_name|}},

it is time: you can try HyperLevel Cloud free for 14 days. No card, no automatic contract – you decide after the trial.

Plans (per month):
- Solo: €49.99
- Team & Company: €99.99
- Agency: €199
Self-hosting stays free.

If you have questions, just reply to this email.${sign}`,
  },
  trialDay0: {
    name: "Trial day 0 – Let's go",
    subject: 'Welcome – get started in 10 minutes',
    body: `Hello {{contact.first_name|}},

glad you are trying HyperLevel! Three things are enough to start:
1. Enter company details and logo (Settings → Company).
2. Import your contacts – CSV or straight from HighLevel/HubSpot (Migration).
3. Create a pipeline or use our template.

In the Academy a guided tour walks you through each step in the app.${sign}`,
  },
  trialDay1: {
    name: 'Trial day 1 – First automation',
    subject: 'Your first automation (about 5 minutes)',
    body: `Hello {{contact.first_name|}},

today a small step with a big effect: let HyperLevel welcome new enquiries automatically.

Automations → New workflow → trigger “Form submitted” → action “Send email”. Done.

Tip: dry-run it before you activate – nothing goes to real customers by accident.${sign}`,
  },
  trialDay3: {
    name: 'Trial day 3 – Migration',
    subject: 'Coming from HighLevel or HubSpot?',
    body: `Hello {{contact.first_name|}},

migration is often the hardest part. That is why there is a Migration area: it pulls contacts, pipelines, appointments and more from HighLevel, HubSpot and other tools – with preview and undo.

If something looks off, write to us. We will help with the move, including screen share.${sign}`,
  },
  trialDay7: {
    name: 'Trial day 7 – Halfway',
    subject: 'Halfway: how is it going?',
    body: `Hello {{contact.first_name|}},

one week in. Honestly: does HyperLevel fit your firm – or is something missing?

Reply with one sentence, critical is fine. If you like, we can do a 15-minute call and set up whatever is still stuck.${sign}`,
  },
  trialDay12: {
    name: 'Trial day 12 – Final stretch',
    subject: 'Two days of trial left',
    body: `Hello {{contact.first_name|}},

your trial ends in two days. Nothing happens automatically afterwards – you decide:
- Continue on Cloud: Solo €49.99, Team & Company €99.99 or Agency €199 per month.
- Self-host: free, and you take your data with you.
- Or pause: you can export your data any time before then.

Questions? Just reply.${sign}`,
  },
  trialOffer: {
    name: 'Trial ending – offer',
    subject: 'Your trial ends soon – our offer',
    body: `Hello {{contact.first_name|}},

in three days your trial ends. If you move to a Cloud plan now, we will set up your pipeline and first automation with you in a 30-minute call – no extra charge.

No pressure: if HyperLevel is not a fit, tell us – that helps more than any review.${sign}`,
  },
  churnSorry: {
    name: 'Cancellation – thanks and one question',
    subject: 'Sorry to see you go – one quick question',
    body: `Hello {{contact.first_name|}},

we received your cancellation. Thank you for trying HyperLevel.

May I ask what led to it? One line is enough – we read every reply and actually change things because of them.

You can export your data under Settings until the contract ends. And if you want to self-host: that stays free.${sign}`,
  },
  winback: {
    name: 'Win-back – what has changed',
    subject: 'What has changed since you left',
    body: `Hello {{contact.first_name|}},

a few weeks ago you left HyperLevel. Since then we have improved quite a bit – including thanks to feedback like yours.

If you want another look: reply to this email and we will unlock 14 free days. If not, that is completely fine – we will not write again.${sign}`,
  },
  supportReceived: {
    name: 'Support – request received',
    subject: 'We have received your request',
    body: `Hello {{contact.first_name|}},

thanks for your message – it is in as a ticket. On working days we usually reply within 8 business hours, faster for urgent issues.

Many answers are also in the help centre (Cloud vs self-hosting, pricing, migration, privacy).${sign}`,
  },
  featureThanks: {
    name: 'Feature request – thanks',
    subject: 'Thanks for your request',
    body: `Hello {{contact.first_name|}},

thanks for the suggestion! It is now on our roadmap list. Every week we look at what most people need – and we will get in touch if something moves on your request.

Honestly: not every request gets built. But every one gets read.${sign}`,
  },
} satisfies Record<string, HqMail>;

export type HqMailKey = keyof typeof HQ_MAILS;
