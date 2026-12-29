const WebSocket = require('ws');
const wss = new WebSocket.Server({ host: '0.0.0.0', port: process.env.PORT || 8080 });
const clients = new Map();

wss.on('connection', (ws) => {
    const id = Math.random().toString(36).substring(2, 8).toUpperCase();
    clients.set(id, { ws, pin: null });
    ws.send(JSON.stringify({ type: 'id', id: id }));
    console.log(`Device connected: ${id}`);

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);

            if (data.type === 'set-pin') {
                const client = clients.get(data.id);
                if (client) client.pin = String(data.pin);
                return;
            }

            if (data.type === 'offer' && data.target && clients.has(data.target)) {
                const target = clients.get(data.target);
                if (target.pin && String(data.pin) !== target.pin) {
                    ws.send(JSON.stringify({ type: 'auth-failed', message: 'Invalid PIN' }));
                    return;
                }
                data.sender = id;
                if (target.ws.readyState === WebSocket.OPEN) {
                    target.ws.send(JSON.stringify(data));
                }
            } else if (data.target && clients.has(data.target)) {
                const target = clients.get(data.target);
                data.sender = id;
                if (target.ws.readyState === WebSocket.OPEN) {
                    target.ws.send(JSON.stringify(data));
                }
            }
        } catch (e) { console.error(e); }
    });

    ws.on('close', () => {
        clients.delete(id);
        console.log(`Device disconnected: ${id}`);
    });
});

console.log(`Signaling server running on port ${process.env.PORT || 8080}`);