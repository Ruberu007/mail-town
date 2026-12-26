/** A pretend Google for tests: two mailboxes, sign-in, refresh and revoke. */
export function fakeGoogle() {
  const g = { calls: [], revoked: [], dead: new Set(), scope: 'https://www.googleapis.com/auth/gmail.readonly', next: 'one@gmail.com', moved: [] };
  const msg = (id, who) => ({ id, threadId: id, labelIds: ['INBOX', 'CATEGORY_PERSONAL'], internalDate: String(Date.now() - 1000), snippet: 'hi', payload: { headers: [{ name: 'From', value: `Friend of ${who} <pal@${who.split('@')[0]}.test>` }, { name: 'To', value: who }, { name: 'Subject', value: 'For ' + who }] } });
  g.fetch = async (url, i = {}) => {
    const u = new URL(url); g.calls.push(u.hostname + u.pathname);
    if (u.pathname === '/token') { const b = new URLSearchParams(i.body); g.last = b; const who = b.get('code') ? g.next : b.get('refresh_token').slice(2); if (g.dead.has(who)) return Response.json({ error: 'invalid_grant' }, { status: 400 }); return Response.json({ access_token: 'a:' + who, ...(b.get('code') && { refresh_token: 'r:' + who }), expires_in: 3600, scope: g.scope }); }
    if (u.pathname === '/revoke') { g.revoked.push(new URLSearchParams(i.body).get('token')); return Response.json({}); }
    const who = i.headers.authorization.slice(9), path = u.pathname.split('/users/me')[1];
    if (path === '/profile') return Response.json({ emailAddress: who });
    if (path === '/messages/batchModify') { g.moved.push([who, JSON.parse(i.body)]); return new Response(null, { status: 204 }); }
    if (path === '/messages') return Response.json(/in:inbox/.test(u.searchParams.get('q')) ? { messages: [{ id: 'm1' }] } : {});
    return Response.json(msg(path.split('/').pop(), who));
  };
  return g;
}
export const KEY_FILE = { installed: { client_id: 'abc.apps.googleusercontent.com', client_secret: 'shh-secret' } };
