import { HTTPClientTransport } from './http-transport.js';

describe('HTTPClientTransport', () => {
  const mockUrl = new URL('http://localhost:3000/sse');

  describe('constructor', () => {
    it('should create transport with URL and headers', () => {
      const headers = { Authorization: 'Bearer token123' };
      const transport = new HTTPClientTransport(mockUrl, headers);
      expect(transport).toBeDefined();
    });

    it('should create transport with empty headers if not provided', () => {
      const transport = new HTTPClientTransport(mockUrl);
      expect(transport).toBeDefined();
    });
  });

  describe('send', () => {
    it('should throw error if not connected', async () => {
      const transport = new HTTPClientTransport(mockUrl);
      const message = {
        jsonrpc: '2.0' as const,
        id: 1,
        method: 'test',
      };

      await expect(transport.send(message)).rejects.toThrow('Not connected');
    });
  });

  describe('close', () => {
    it('should call onclose callback', async () => {
      const transport = new HTTPClientTransport(mockUrl);
      let closeCalled = false;
      transport.onclose = () => {
        closeCalled = true;
      };

      // Mock internal state
      (transport as any)._eventSource = null;
      (transport as any)._abortController = null;

      await transport.close();

      expect(closeCalled).toBe(true);
    });
  });
});
