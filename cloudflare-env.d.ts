declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    DATA_ENCRYPTION_KEYS?: string;
    AUTH_PEPPER?: string;
  }
}
