import { createClient } from "redis";

// Give up after a few attempts so an unreachable Redis can't block server startup
// (the top-level await below would otherwise wait forever while node-redis retries).
const client = createClient({
    url: process.env.REDIS_URL,
    socket: {
        connectTimeout: 5000,
        reconnectStrategy: (retries) =>
            retries >= 3 ? new Error("Redis unreachable, giving up") : Math.min(500 * (retries + 1), 2000),
    },
});

client.on("error", (err) => console.log("Redis error", err));

try {
    await client.connect();
    console.log("Redis connected");
    // await client.set("test", "Redis running in backend!");
    // console.log(await client.get("test"));
    // await client.del("test");
} catch (error) {
    console.warn("Redis connection failed. Running backend without Redis cache:", error.message);
}

export default client;