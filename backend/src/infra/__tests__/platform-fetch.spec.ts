import { throwForFetchError, PlatformFetchError } from '../platform-fetch';
import { NonRetryableError } from '../queue/rate-limit.error';

describe('throwForFetchError — Meta OAuth code 190', () => {
  const base: PlatformFetchError = {
    ok: false,
    status: 400,
    latencyMs: 10,
    kind: 'non-retryable',
    errorBody: null,
  };

  it('ném NonRetryableError với thông báo "kết nối lại kênh" khi Meta trả code 190', () => {
    const result: PlatformFetchError = {
      ...base,
      errorBody: { error: { code: 190, error_subcode: 460, message: 'Error validating access token' } },
    };

    expect.assertions(3);
    try {
      throwForFetchError(result, 'FB send message');
    } catch (err) {
      expect(err).toBeInstanceOf(NonRetryableError);
      expect((err as NonRetryableError).message).toContain('kết nối lại kênh');
      expect((err as NonRetryableError).httpStatus).toBe(400);
    }
  });

  it('giữ nguyên message gốc cho lỗi 400 khác (không phải code 190)', () => {
    const result: PlatformFetchError = {
      ...base,
      errorBody: { error: { code: 100, message: 'Invalid parameter' } },
    };

    expect(() => throwForFetchError(result, 'FB send message')).toThrow(/FB send message: 400 .*Invalid parameter/);
  });
});
