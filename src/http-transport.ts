import { Transport } from '@modelcontextprotocol/sdk/shared/transport.js';
import { JSONRPCMessage, JSONRPCMessageSchema } from '@modelcontextprotocol/sdk/types.js';
import { EventSource } from 'eventsource';

/**
 * Custom SSE client transport that supports custom headers.
 * Extends the standard SSEClientTransport functionality with header injection.
 */
export class HTTPClientTransport implements Transport {
  private _eventSource?: EventSource;
  private _endpoint?: URL;
  private _abortController?: AbortController;
  private _url: URL;
  private _headers: Record<string, string>;

  onclose?: () => void;
  onerror?: (error: Error) => void;
  onmessage?: (message: JSONRPCMessage) => void;

  constructor(url: URL, headers: Record<string, string> = {}) {
    this._url = url;
    this._headers = headers;
  }

  async start(): Promise<void> {
    if (this._eventSource) {
      throw new Error(
        'HTTPClientTransport already started! If using Client class, note that connect() calls start() automatically.'
      );
    }

    return new Promise((resolve, reject) => {
      // Use a custom fetch function to inject headers
      const customFetch = (input: string | URL, init?: RequestInit) => {
        return fetch(input, {
          ...init,
          headers: {
            ...(init?.headers as Record<string, string>),
            ...this._headers,
          },
        });
      };

      const eventSourceOptions = {
        fetch: customFetch,
      };

      this._eventSource = new EventSource(this._url.href, eventSourceOptions);
      this._abortController = new AbortController();

      this._eventSource.onerror = (event: Event) => {
        const error = new Error(`SSE error: ${JSON.stringify(event)}`);
        reject(error);
        this.onerror?.(error);
      };

      this._eventSource.onopen = () => {
        // The connection is open, but we need to wait for the endpoint to be received.
      };

      this._eventSource.addEventListener('endpoint', (event: MessageEvent) => {
        const messageEvent = event as MessageEvent;
        try {
          this._endpoint = new URL(messageEvent.data, this._url);
          if (this._endpoint.origin !== this._url.origin) {
            throw new Error(
              `Endpoint origin does not match connection origin: ${this._endpoint.origin}`
            );
          }
        } catch (error) {
          reject(error as Error);
          this.onerror?.(error as Error);
          void this.close();
          return;
        }
        resolve();
      });

      this._eventSource.onmessage = (event: MessageEvent) => {
        const messageEvent = event as MessageEvent;
        let message: JSONRPCMessage;
        try {
          message = JSONRPCMessageSchema.parse(JSON.parse(messageEvent.data));
        } catch (error) {
          this.onerror?.(error as Error);
          return;
        }
        this.onmessage?.(message);
      };
    });
  }

  async close(): Promise<void> {
    this._abortController?.abort();
    this._eventSource?.close();
    this.onclose?.();
  }

  async send(message: JSONRPCMessage): Promise<void> {
    if (!this._endpoint) {
      throw new Error('Not connected');
    }

    try {
      const response = await fetch(this._endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this._headers,
        },
        body: JSON.stringify(message),
        signal: this._abortController?.signal,
      });

      if (!response.ok) {
        const text = await response.text().catch(() => null);
        throw new Error(
          `Error POSTing to endpoint (HTTP ${response.status}): ${text}`
        );
      }
    } catch (error) {
      this.onerror?.(error as Error);
      throw error;
    }
  }
}
