export const IS_PROD = window.location.hostname.endsWith('orethia.com');

export const BACKEND_CONFIG = IS_PROD
    ? { host: 'server.orethia.com', port: 443, secure: true }
    : { host: 'localhost', port: 3041, secure: false };
