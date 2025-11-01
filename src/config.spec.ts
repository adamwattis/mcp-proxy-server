import { expandEnvVars } from './config.js';

describe('expandEnvVars', () => {
  beforeEach(() => {
    // Set test environment variables
    process.env.TEST_VAR = 'test-value';
    process.env.API_KEY = 'secret-key-123';
    process.env.PORT = '8080';
  });

  afterEach(() => {
    delete process.env.TEST_VAR;
    delete process.env.API_KEY;
    delete process.env.PORT;
  });

  describe('string expansion', () => {
    it('should expand single env var in string', () => {
      const result = expandEnvVars('http://example.com:${PORT}');
      expect(result).toBe('http://example.com:8080');
    });

    it('should expand multiple env vars in string', () => {
      const result = expandEnvVars('${TEST_VAR}-${API_KEY}');
      expect(result).toBe('test-value-secret-key-123');
    });

    it('should handle missing env vars', () => {
      const result = expandEnvVars('${MISSING_VAR}');
      expect(result).toBe('');
    });

    it('should leave strings without env vars unchanged', () => {
      const result = expandEnvVars('normal-string');
      expect(result).toBe('normal-string');
    });

    it('should handle mixed content', () => {
      const result = expandEnvVars('prefix-${TEST_VAR}-suffix');
      expect(result).toBe('prefix-test-value-suffix');
    });
  });

  describe('object expansion', () => {
    it('should expand env vars in object string values', () => {
      const input = {
        url: 'http://example.com:${PORT}',
        key: '${API_KEY}',
        normal: 'unchanged'
      };
      const result = expandEnvVars(input);
      expect(result).toEqual({
        url: 'http://example.com:8080',
        key: 'secret-key-123',
        normal: 'unchanged'
      });
    });

    it('should expand env vars in nested objects', () => {
      const input = {
        transport: {
          url: 'http://${TEST_VAR}.com',
          headers: {
            'Authorization': 'Bearer ${API_KEY}'
          }
        }
      };
      const result = expandEnvVars(input);
      expect(result).toEqual({
        transport: {
          url: 'http://test-value.com',
          headers: {
            'Authorization': 'Bearer secret-key-123'
          }
        }
      });
    });

    it('should expand env vars in arrays', () => {
      const input = {
        args: ['--port', '${PORT}', '--key', '${API_KEY}']
      };
      const result = expandEnvVars(input);
      expect(result).toEqual({
        args: ['--port', '8080', '--key', 'secret-key-123']
      });
    });

    it('should handle null and undefined values', () => {
      const input = {
        nullValue: null,
        undefinedValue: undefined,
        stringValue: '${TEST_VAR}'
      };
      const result = expandEnvVars(input);
      expect(result).toEqual({
        nullValue: null,
        undefinedValue: undefined,
        stringValue: 'test-value'
      });
    });
  });

  describe('array expansion', () => {
    it('should expand env vars in array elements', () => {
      const input = ['${TEST_VAR}', 'normal', '${API_KEY}'];
      const result = expandEnvVars(input);
      expect(result).toEqual(['test-value', 'normal', 'secret-key-123']);
    });
  });
});
