import type { FastifyInstance } from "fastify";
import { DEVICE_CONFIG } from "../config/devices";
import { SNMPService } from "../services/snmp.service";
import { SolarService } from "../services/solar.service";
import type { DeviceStatus } from "../types/device.types";

export async function deviceRoutes(fastify: FastifyInstance) {
  const snmpService = new SNMPService();
  const solarService = new SolarService();

  // Get single device status
  fastify.get("/device/:name", async (request, reply) => {
    const { name } = request.params as { name: string };

    if (!DEVICE_CONFIG[name]) {
      return reply.code(404).send({
        error: "Device not found",
        available: Object.keys(DEVICE_CONFIG),
      });
    }

    const config = DEVICE_CONFIG[name];

    try {
      let status: DeviceStatus;

      if (config.type === "ups") {
        status = await snmpService.getUPSStatus(
          name,
          config.ip,
          config.community
        );
      } else if (config.type === "unifi") {
        status = await snmpService.getUniFiStatus(
          name,
          config.ip,
          config.community
        );
      } else if (config.type === "solar") {
        status = await solarService.getSolarStatus(
          name,
          config.ip,
          config.port,
          config.payload
        );
      } else {
        return reply.code(400).send({
          error: "Unknown device type",
        });
      }

      return reply.send(status);
    } catch (error) {
      return reply.code(500).send({
        error: "Failed to query device",
        device: name,
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  });

  // Get all devices
  fastify.get("/devices", async (request, reply) => {
    const results = await Promise.allSettled(
      Object.entries(DEVICE_CONFIG).map(async ([name, config]) => {
        if (config.type === "ups") {
          return await snmpService.getUPSStatus(
            name,
            config.ip,
            config.community
          );
        } else if (config.type === "unifi") {
          return await snmpService.getUniFiStatus(
            name,
            config.ip,
            config.community
          );
        } else if (config.type === "solar") {
          return await solarService.getSolarStatus(
            name,
            config.ip,
            config.port,
            config.payload
          );
        }
        throw new Error("Unknown device type");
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

  // Legacy UPS routes (backwards compatible)
  fastify.get("/ups/:name", async (request, reply) => {
    const { name } = request.params as { name: string };
    const response = await fastify.inject({
      method: "GET",
      url: `/device/${name}`,
    });
    return reply.code(response.statusCode).send(response.json());
  });

  fastify.get("/ups", async (request, reply) => {
    const response = await fastify.inject({
      method: "GET",
      url: "/devices",
    });
    return reply.code(response.statusCode).send(response.json());
  });

  // Health check
  fastify.get("/health", async (request, reply) => {
    return reply.send({ status: "ok", timestamp: new Date().toISOString() });
  });
}