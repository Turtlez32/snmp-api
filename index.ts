import Fastify from "fastify";
import * as snmp from "net-snmp";

const fastify = Fastify({ logger: true });

// UPS Configuration
const UPS_CONFIG = {
  networkups: {
    ip: "10.0.41.116",
    community: "public",
  },
  serverups: {
    ip: "10.0.46.248",
    community: "public",
  },
} as const;

type UPSName = keyof typeof UPS_CONFIG;

// OIDs for battery and load status
const UPS_OIDS = {
  batteryStatus: "1.3.6.1.2.1.33.1.2.1.0", // 1=unknown, 2=normal, 3=low, 4=depleted
  batteryCapacity: "1.3.6.1.2.1.33.1.2.4.0", // Percentage remaining
  batteryVoltage: "1.3.6.1.2.1.33.1.2.5.0", // 0.1 volt DC
  secondsOnBattery: "1.3.6.1.2.1.33.1.2.2.0", // Seconds
  outputLoad: "1.3.6.1.2.1.33.1.4.4.1.5.1", // Percentage of capacity
  outputVoltage: "1.3.6.1.2.1.33.1.4.4.1.2.1", // RMS volts
  outputCurrent: "1.3.6.1.2.1.33.1.4.4.1.3.1", // 0.1 RMS Amp
  upsModel: "1.3.6.1.2.1.33.1.1.2.0", // Model name
};

interface UPSStatus {
  ups: string;
  ip: string;
  batteryStatus: string;
  batteryCapacity: number;
  batteryVoltage: number;
  secondsOnBattery: number;
  outputLoad: number;
  outputVoltage: number;
  outputCurrent: number;
  model: string;
  timestamp: string;
}

// SNMP Query Function
function queryUPS(
  ip: string,
  community: string
): Promise<Record<string, any>> {
  return new Promise((resolve, reject) => {
    const session = snmp.createSession(ip, community, {
      timeout: 5000,
      retries: 1,
      version: snmp.Version2c,
    });

    const oidList = Object.values(UPS_OIDS);

    session.get(oidList, (error, varbinds) => {
      session.close();

      if (error) {
        reject(error);
        return;
      }

      const results: Record<string, any> = {};
      const keys = Object.keys(UPS_OIDS);

      if (!varbinds) {
        // varbinds is possibly undefined, handle it gracefully
        keys.forEach((key) => {
          results[key] = null;
        });
      } else {
        varbinds.forEach((vb, index) => {
          const key = keys[index];
          if (!key) return; // If index is out of bounds, skip
          if (snmp.isVarbindError(vb)) {
            results[key] = null;
          } else {
            results[key] = vb.value;
          }
        });
      }
      resolve(results);
    });
  });
}

// Format battery status
function formatBatteryStatus(status: number): string {
  const statusMap: Record<number, string> = {
    1: "unknown",
    2: "normal",
    3: "low",
    4: "depleted",
  };
  return statusMap[status] || "unknown";
}

// Format UPS response
function formatUPSResponse(
  upsName: string,
  ip: string,
  data: Record<string, any>
): UPSStatus {
  return {
    ups: upsName,
    ip,
    batteryStatus: formatBatteryStatus(data.batteryStatus),
    batteryCapacity: data.batteryCapacity || 0,
    batteryVoltage: (data.batteryVoltage || 0) / 10, // Convert to volts
    secondsOnBattery: data.secondsOnBattery || 0,
    outputLoad: data.outputLoad || 0,
    outputVoltage: data.outputVoltage || 0,
    outputCurrent: (data.outputCurrent || 0) / 10, // Convert to amps
    model: data.upsModel?.toString() || "unknown",
    timestamp: new Date().toISOString(),
  };
}

// Routes
fastify.get("/ups/:name", async (request, reply) => {
  const { name } = request.params as { name: string };

  if (!UPS_CONFIG[name as UPSName]) {
    return reply.code(404).send({
      error: "UPS not found",
      available: Object.keys(UPS_CONFIG),
    });
  }

  const config = UPS_CONFIG[name as UPSName];

  try {
    const data = await queryUPS(config.ip, config.community);
    const status = formatUPSResponse(name, config.ip, data);
    return reply.send(status);
  } catch (error) {
    return reply.code(500).send({
      error: "Failed to query UPS",
      ups: name,
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Get all UPS statuses
fastify.get("/ups", async (request, reply) => {
  const results = await Promise.allSettled(
    Object.entries(UPS_CONFIG).map(async ([name, config]) => {
      const data = await queryUPS(config.ip, config.community);
      return formatUPSResponse(name, config.ip, data);
    })
  );

  const statuses = results.map((result) => {
    if (result.status === "fulfilled") {
      return result.value;
    } else {
      return {
        error: result.reason.message,
      };
    }
  });

  return reply.send(statuses);
});

// Health check
fastify.get("/health", async (request, reply) => {
  return reply.send({ status: "ok", timestamp: new Date().toISOString() });
});

// Start server
const start = async () => {
  try {
    await fastify.listen({ port: 3000, host: "0.0.0.0" });
    console.log("Server listening on http://localhost:3000");
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();