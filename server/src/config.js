const DEV_SESSION_SECRET = 'dev-only-secret-not-for-production';

// Reads the settings from environment variables and fills in safe development defaults.
export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  let sessionSecret = env.SESSION_SECRET;

  if (!sessionSecret) {
    if (nodeEnv === 'production') {
      throw new Error('SESSION_SECRET is required in production.');
    }
    console.warn('SESSION_SECRET is not set. Using the development default.');
    sessionSecret = DEV_SESSION_SECRET;
  }

  return {
    nodeEnv,
    port: Number(env.PORT) || 3001,
    sessionSecret,
  };
}
