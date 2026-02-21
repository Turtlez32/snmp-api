import * as snmp from "net-snmp";
import { UPS_OIDS, UNIFI_OIDS } from "../config/devices";
import type { UPSStatus, UniFiStatus } from "../types/device.types";

export class SNMPService {
  private queryDevice(
    ip: string,
    community: string,
    oids: string[]
  ): Promise<Record<string, any>> {
    return new Promise((resolve, reject) => {
      const session = snmp.createSession(ip, community, {
        timeout: 5000,
        retries: 1,
        version: snmp.Version2c,
      });

      session.get(oids, (error, varbinds) => {
        session.close();

        if (error) {
          reject(error);
          return;
        }

        const results: Record<string, any> = {};
      if (varbinds) {
        varbinds.forEach((vb, index) => {
          if (snmp.isVarbindError(vb)) {
            results[index] = null;
          } else {
            results[index] = vb.value;
          }
        });
      }

        resolve(results);
      });
    });
  }

  async getUPSStatus(
    deviceName: string,
    ip: string,
    community: string
  ): Promise<UPSStatus> {
    const oidList = Object.values(UPS_OIDS);
    const data = await this.queryDevice(ip, community, oidList);
    return this.formatUPSResponse(deviceName, ip, data);
  }

  async getUniFiStatus(
    deviceName: string,
    ip: string,
    community: string
  ): Promise<UniFiStatus> {
    const oidList = Object.values(UNIFI_OIDS);
    const data = await this.queryDevice(ip, community, oidList);
    return this.formatUniFiResponse(deviceName, ip, data);
  }

  private formatBatteryStatus(status: number): string {
    const statusMap: Record<number, string> = {
      1: "unknown",
      2: "normal",
      3: "low",
      4: "depleted",
    };
    return statusMap[status] || "unknown";
  }

  private formatUptime(timeticks: number): string {
    const seconds = Math.floor(timeticks / 100);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }

  private formatIfStatus(status: number): string {
    const statusMap: Record<number, string> = {
      1: "up",
      2: "down",
      3: "testing",
      4: "unknown",
      5: "dormant",
      6: "notPresent",
      7: "lowerLayerDown",
    };
    return statusMap[status] || "unknown";
  }

  private formatUPSResponse(
    deviceName: string,
    ip: string,
    data: Record<string, any>
  ): UPSStatus {
    return {
      device: deviceName,
      type: "ups",
      ip,
      batteryStatus: this.formatBatteryStatus(data[0]),
      batteryCapacity: data[1] || 0,
      batteryVoltage: (data[2] || 0) / 10,
      secondsOnBattery: data[3] || 0,
      outputLoad: data[4] || 0,
      outputVoltage: data[5] || 0,
      outputCurrent: (data[6] || 0) / 10,
      model: data[7]?.toString() || "unknown",
      timestamp: new Date().toISOString(),
    };
  }

  private formatUniFiResponse(
    deviceName: string,
    ip: string,
    data: Record<string, any>
  ): UniFiStatus {
    const memTotal = data[7] || 1;
    const memAvail = data[8] || 0;
    const memUsed = memTotal - memAvail;

    return {
      device: deviceName,
      type: "unifi",
      ip,
      name: data[0]?.toString() || "unknown",
      model: data[1]?.toString() || "unknown",
      uptime: this.formatUptime(data[2] || 0),
      uptimeSeconds: Math.floor((data[2] || 0) / 100),
      location: data[3]?.toString() || "unknown",
      cpu: {
        load1min: data[4] || 0,
        load5min: data[5] || 0,
        load15min: data[6] || 0,
      },
      memory: {
        total: memTotal,
        available: memAvail,
        used: memUsed,
        usedPercent: Math.round((memUsed / memTotal) * 100),
      },
      interface: {
        description: data[11]?.toString() || "unknown",
        status: this.formatIfStatus(data[14]),
        inOctets: data[12] || 0,
        outOctets: data[13] || 0,
      },
      temperature: data[15] || undefined,
      timestamp: new Date().toISOString(),
    };
  }
}