export const IS_PROD = window.location.hostname.endsWith('climatic.simonpotel.com');

export const BACKEND_CONFIG = IS_PROD
    ? { host: 'bckclimatic.simonpotel.com', port: 443, secure: true }
    : { host: 'localhost', port: 3041, secure: false };
