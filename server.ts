import Fastify from "fastify";
import { deviceRoutes } from "./src/routes/device.routes";
import cors from "@fastify/cors";

const fastify = Fastify({ logger: true });

await fastify.register(cors as any, {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    // Allow localhost/127.0.0.1 on any port, plus your specific IPs
    if (
      !origin ||
      /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.\d+\.\d+)(:\d+)?$/.test(origin)
    ) {
      callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true
  });

// Register routes
fastify.register(deviceRoutes);

// Start server
const start = async () => {
  try {
    const port = Number(process.env.PORT) || 3000;
    const host = process.env.HOST || "0.0.0.0";

    await fastify.listen({ port, host });
    console.log(`Server listening on http://${host}:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();