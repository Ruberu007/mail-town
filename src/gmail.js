import { classify, cleanText, maskCodes } from '../shared/classify.js';

const API = 'https://gmail.googleapis.com/gmail/v1/users/me';
const LIMIT = 100;
const META = 'format=metadata&' + ['From', 'Subject', 'List-Unsubscribe'].map(h => 'metadataHeaders=' + h).join('&');

export function parseFrom(value = '') {
  const hit = value.match(/^\s*(.*?)\s*<([^<>]+)>\s*$/);
  if (!hit) return { name: '', email: value.trim() };
  return { name: cleanText(hit[1].replace(/^"(.*)"$/, '$1').replace(/\\(.)/g, '$1')), email: hit[2].trim() };
}

export function unsubscribeLink(value = '') {
  for (const [, link] of value.matchAll(/<([^<>]+)>/g)) {
    try { if (new URL(link).protocol === 'https:') return link; } catch { /* not a link */ }
  }
  return null;
}

export function toMail(message, account, config) {
  const headers = {};
  for (const { name, value } of message.payload?.headers ?? []) headers[name.toLowerCase()] = value;
  const labels = message.labelIds ?? [];
  const mail = {
    id: message.id,
    threadId: message.threadId,
    from: parseFrom(headers.from),
    subject: cleanText(headers.subject) || '(no subject)',
    snippet: cleanText(message.snippet),
    date: Number(message.internalDate) || 0,
    labels,
    unsubscribe: labels.includes('SPAM') ? null : unsubscribeLink(headers['list-unsubscribe']),
    gmailUrl: `https://mail.google.com/mail/?authuser=${encodeURIComponent(account)}#all/${message.threadId}`,
  };
  return hideSecrets(Object.assign(mail, classify(mail, config)));
}

export function hideSecrets(mail) {
  return mail.secret ? { ...mail, subject: maskCodes(mail.subject), snippet: maskCodes(mail.snippet) } : mail;
}

export class GmailError extends Error {
  constructor(message, code) { super(message); this.code = code; }
}

export class GmailClient {
  constructor({ getToken, fetch = globalThis.fetch, config = {}, wait = ms => new Promise(r => setTimeout(r, ms)) }) {
    Object.assign(this, { getToken, fetch, config, wait });
  }

  async call(path, { method = 'GET', body, tries = 5 } = {}) {
    for (let attempt = 0; ; attempt++) {
      const token = await this.getToken();
      let res;
      try {
        res = await this.fetch(API + path, {
          method,
          headers: { authorization: `Bearer ${token}`, ...(body && { 'content-type': 'application/json' }) },
          body: body && JSON.stringify(body),
          signal: AbortSignal.timeout(20_000),
        });
      } catch { throw new GmailError('Could not reach Gmail. Check your internet connection and try again.', 'OFFLINE'); }
      if (res.ok) return res.status === 204 ? null : res.text().then(t => (t ? JSON.parse(t) : null));
      const detail = await res.text();
      const busy = res.status === 429 || res.status >= 500 || (res.status === 403 && /rateLimitExceeded/i.test(detail));
      if (busy && attempt < tries - 1) { await this.wait(Math.min(30_000, 500 * 2 ** attempt)); continue; }
      if (res.status === 404) throw new GmailError('That letter is no longer in Gmail.', 'NOT_FOUND');
      if (res.status === 401) throw new GmailError('Your Gmail sign-in has ended. Connect again.', 'SIGNED_OUT');
      if (/accessNotConfigured|SERVICE_DISABLED/.test(detail)) throw new GmailError('The Gmail API is not switched on in your Google Cloud project yet. See step 1 of the README.', 'API_OFF');
      if (res.status === 403 && /insufficient/i.test(detail)) throw new GmailError('Mail Town can only read right now. Turn on archiving first.', 'READ_ONLY');
      throw new GmailError(`Gmail refused the request (${res.status}). Try again in a minute.`, 'GMAIL');
    }
  }

  async account() { return (await this.call('/profile')).emailAddress; }

  async read(ids, account) {
    const out = new Array(ids.length);
    let next = 0;
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (next < ids.length) {
        const i = next++;
        try { out[i] = toMail(await this.call(`/messages/${ids[i]}?${META}`), account, this.config); }
        catch (e) { if (e.code !== 'NOT_FOUND') throw e; }
      }
    }));
    return out.filter(Boolean);
  }

  async listDaily(days) {
    const account = await this.account();
    const q = new URLSearchParams({ q: `in:inbox newer_than:${days}d`, maxResults: LIMIT });
    const page = await this.call('/messages?' + q);
    return { account, more: Boolean(page.nextPageToken), mails: await this.read((page.messages ?? []).map(m => m.id), account) };
  }

  // Sorting a big inbox can use up Google's per-minute allowance, so these wait it out.
  async findIds({ from, after, before }) {
    const q = ['in:inbox -is:starred', from && `from:"${from}"`, after && `after:${Math.floor(after / 1000)}`, before && `before:${Math.floor(before / 1000)}`].filter(Boolean).join(' ');
    const ids = [];
    let pageToken;
    do {
      const page = await this.call('/messages?' + new URLSearchParams({ q, maxResults: 500, ...(pageToken && { pageToken }) }), { tries: 9 });
      ids.push(...(page.messages ?? []).map(m => m.id));
      pageToken = page.nextPageToken;
    } while (pageToken);
    return ids;
  }
  async letter(id) {
    try { return toMail(await this.call(`/messages/${id}?${META}`, { tries: 9 }), '', this.config); }
    catch (e) { if (e.code === 'NOT_FOUND') return null; throw e; }
  }

  async receiptsThisMonth(now = new Date()) {
    const after = Math.floor(new Date(now.getFullYear(), now.getMonth(), 1) / 1000);
    const ids = [];
    let pageToken;
    do {
      const q = new URLSearchParams({ q: `from:noreply@uber.com after:${after}`, maxResults: LIMIT, ...(pageToken && { pageToken }) });
      const page = await this.call('/messages?' + q);
      ids.push(...(page.messages ?? []).map(m => m.id));
      pageToken = page.nextPageToken;
    } while (pageToken && ids.length < 500);
    return (await this.read(ids, '')).filter(m => m.role === 'driver');
  }

  async reveal(id) {
    const m = await this.call(`/messages/${id}?format=metadata&metadataHeaders=Subject`);
    return `${cleanText(m.payload?.headers?.[0]?.value)}\n${cleanText(m.snippet)}`.trim();
  }

  // The only two writes in the app. Neither can delete anything.
  async archive(ids) { await this.call('/messages/batchModify', { method: 'POST', body: { ids, removeLabelIds: ['INBOX'] } }); }
  async restore(ids) { await this.call('/messages/batchModify', { method: 'POST', body: { ids, addLabelIds: ['INBOX'] } }); }
}
