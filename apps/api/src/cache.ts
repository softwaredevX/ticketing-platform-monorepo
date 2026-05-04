import { createClient, type RedisClientType } from "redis";

const redisUrl = process.env.REDIS_URL;
const cacheEnabled = process.env.CACHE_ENABLED !== "false" && Boolean(redisUrl);

let client: RedisClientType | null = null;
let connecting: Promise<RedisClientType | null> | null = null;

async function getClient() {
  if (!cacheEnabled) {
    return null;
  }

  if (client?.isOpen) {
    return client;
  }

  if (!connecting) {
    connecting = (async () => {
      const redis = createClient({ url: redisUrl });

      redis.on("error", (error) => {
        console.warn("Redis cache unavailable:", error.message);
      });

      try {
        await redis.connect();
        client = redis as RedisClientType;
        return client;
      } catch (error) {
        console.warn(
          "Redis cache disabled:",
          error instanceof Error ? error.message : error,
        );
        return null;
      } finally {
        connecting = null;
      }
    })();
  }

  return connecting;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const redis = await getClient();
  if (!redis) {
    return null;
  }

  const value = await redis.get(key);
  return value ? (JSON.parse(value) as T) : null;
}

export async function cacheSet<T>(key: string, value: T, ttlSeconds = 30) {
  const redis = await getClient();
  if (!redis) {
    return;
  }

  await redis.set(key, JSON.stringify(value), { EX: ttlSeconds });
}

export async function cacheDelete(...keys: string[]) {
  const redis = await getClient();
  if (!redis || keys.length === 0) {
    return;
  }

  await redis.del(keys);
}

export async function cacheDeletePattern(pattern: string) {
  const redis = await getClient();
  if (!redis) {
    return;
  }

  for await (const key of redis.scanIterator({ MATCH: pattern, COUNT: 100 })) {
    const keys = Array.isArray(key) ? key : [key];
    if (keys.length > 0) {
      await redis.del(keys);
    }
  }
}

export const cacheKeys = {
  eventsList: "events:list",
  event: (id: string) => `events:${id}`,
  eventAnalytics: (id: string) => `analytics:events:${id}`,
  summaryAnalytics: "analytics:summary",
};
