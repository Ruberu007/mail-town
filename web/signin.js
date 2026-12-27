// Google sends its answer here. Hand it to the town that asked, and leave no trace in the address or the history.
const answer = location.hash.slice(1) || location.search.slice(1), id = String(Math.random()), say = document.getElementById('say');
history.replaceState(null, '', location.pathname);
const town = new BroadcastChannel('mail-town-signin'); let tries = 0;
town.onmessage = ({ data }) => { if (data?.got !== id) return; clearInterval(knock); say.textContent = 'Done. You can close this window.'; close(); };
const send = () => { if (tries++ > 40) { clearInterval(knock); say.textContent = 'The Mail Town page that asked is no longer open. Close this window and start again there.'; return; } if (answer) town.postMessage({ id, answer }); };
const knock = setInterval(send, 250); send();
