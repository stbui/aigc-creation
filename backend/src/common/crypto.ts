import { createHash } from 'node:crypto';

/** sha256 hex：任意字符串 / Buffer → 十六进制摘要。 */
export function sha256Hex(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex');
}

/**
 * AES-256-GCM 加密的固定参数与密文前缀。
 * PaymentCipher 与 SecretCipher 共用同一套，保证两种密文可用同一工具解密。
 */
export const CIPHER_PREFIX = 'enc:v1:';
export const CIPHER_NONCE_BYTES = 12;
export const CIPHER_TAG_BYTES = 16;
export const CIPHER_KEY_BYTES = 32;
