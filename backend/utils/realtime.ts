import { Request, Response } from 'express';

export interface RealtimeStateEvent {
  type: 'state_updated';
  source: string;
  method: string;
  timestamp: string;
}

const sseClients = new Set<Response>();

export const registerSseClient = (req: Request, res: Response): void => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  if (typeof res.flushHeaders === 'function') {
    res.flushHeaders();
  }

  sseClients.add(res);

  // Initial connected event
  res.write(
    `data: ${JSON.stringify({
      type: 'connected',
      timestamp: new Date().toISOString(),
    })}\n\n`
  );

  // Heartbeat every 25 seconds to keep proxies/load balancers alive
  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat ${Date.now()}\n\n`);
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
};

export const broadcastStateChange = (source: string, method = 'POST'): void => {
  if (sseClients.size === 0) return;

  const payload: RealtimeStateEvent = {
    type: 'state_updated',
    source,
    method,
    timestamp: new Date().toISOString(),
  };

  const chunk = `data: ${JSON.stringify(payload)}\n\n`;
  for (const client of Array.from(sseClients)) {
    try {
      client.write(chunk);
    } catch {
      sseClients.delete(client);
    }
  }
};
