export function validateEnv(config: Record<string, unknown>) {
  const required = ['MONGODB_URI', 'JWT_SECRET'] as const;

  for (const key of required) {
    if (!config[key] || String(config[key]).trim() === '') {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  return config;
}
