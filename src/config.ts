import { readFile } from 'fs/promises';
import { resolve } from 'path';


export type TransportConfigStdio = {
  type?: 'stdio'
  command: string;
  args?: string[];
  env?: string[]
}

export type TransportConfigSSE = {
  type: 'sse'
  url: string
  headers?: Record<string, string>
}

export type TransportConfig = TransportConfigSSE | TransportConfigStdio
export interface ServerConfig {
  name: string;
  transport: TransportConfig;
}

export interface Config {
  servers: ServerConfig[];
}

/**
 * Expands environment variable references in the format ${VAR} within strings.
 * Recursively processes objects and arrays.
 */
export function expandEnvVars<T>(value: T): T {
  if (typeof value === 'string') {
    return value.replace(/\$\{([^}]+)\}/g, (match, varName) => {
      return process.env[varName] || '';
    }) as T;
  }

  if (Array.isArray(value)) {
    return value.map(item => expandEnvVars(item)) as T;
  }

  if (value !== null && typeof value === 'object') {
    const expanded: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      expanded[key] = expandEnvVars(val);
    }
    return expanded as T;
  }

  return value;
}

export const loadConfig = async (): Promise<Config> => {
  try {
    const configPath = resolve(process.cwd(), 'config.json');
    const fileContents = await readFile(configPath, 'utf-8');
    const rawConfig = JSON.parse(fileContents);
    // Expand environment variables in the config
    return expandEnvVars(rawConfig);
  } catch (error) {
    console.error('Error loading config.json:', error);
    // Return empty config if file doesn't exist
    return { servers: [] };
  }
}; 