import Redis from 'ioredis';

const client = new Redis(process.env.VALKEY_URL || 'redis://localhost:6379', {
  lazyConnect: true,
});

client.on('error', (err) => console.error('Valkey error:', err.message));

export async function connectCache(): Promise<void> {
  await client.connect();
}

export async function get(key: string): Promise<string | null> {
  return client.get(key);
}

export async function set(key: string, value: string, ttlSeconds = 30): Promise<void> {
  await client.setex(key, ttlSeconds, value);
}

export async function del(key: string): Promise<void> {
  await client.del(key);
}

export async function ping(): Promise<boolean> {
  try {
    const result = await client.ping();
    return result === 'PONG';
  } catch {
    return false;
  }
}
