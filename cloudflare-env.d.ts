declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    DATA_ENCRYPTION_KEYS?: string;
    AUTH_PEPPER?: string;
    DEMO_ENABLED?: string;
    OWNER_ACTIVATION_HASH?: string;
    OWNER_ACTIVATION_EMAIL?: string;
    OWNER_ACTIVATION_EXPIRES_AT?: string;
    CHURCH_GATEWAY_SECRET?: string;
  }
}
