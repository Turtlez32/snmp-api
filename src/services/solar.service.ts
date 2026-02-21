import WebSocket from "ws";
import type { SolarStatus } from "../types/device.types";

interface SolarResponse {
  result_code: number;
  result_msg: string;
  result_data: {
    service: string;
    count: number;
    list: Array<{
      dev_name: string;
      dev_model: string;
      dev_type: number;
      dev_procotol: number;
      today_energy: string;
      today_energy_unit: string;
      total_energy: string;
      total_energy_unit: string;
      dev_state: string;
      dev_state_unit: string;
      curr_power: string;
      curr_power_unit: string;
      reactive_power: string;
      reactive_power_unit: string;
    }>;
    connect_count: number;
    off_count: number;
  };
}

export class SolarService {
  async getSolarStatus(
    deviceName: string,
    ip: string,
    port: number,
    payload?: any
  ): Promise<SolarStatus> {
    return new Promise((resolve, reject) => {
      const wsUrl = `ws://${ip}:${port}/ws/home/overview`;
      const ws = new WebSocket(wsUrl);
      const timeout = setTimeout(() => {
        ws.close();
        reject(new Error("WebSocket connection timeout"));
      }, 10000);

      ws.on("open", () => {
        // Send payload if provided, otherwise send empty object
        ws.send(JSON.stringify(payload || {}));
      });

      ws.on("message", (data: Buffer) => {
        clearTimeout(timeout);
        try {
          const response: SolarResponse = JSON.parse(data.toString());

          if (response.result_code !== 1) {
            ws.close();
            reject(
              new Error(
                response.result_msg || "Failed to get solar data"
              )
            );
            return;
          }

          if (
            !response.result_data?.list ||
            response.result_data.list.length === 0
          ) {
            ws.close();
            reject(new Error("No solar inverter data available"));
            return;
          }

          const inverter = response.result_data.list[0];
          const status = this.formatSolarResponse(
            deviceName,
            ip,
            inverter as NonNullable<typeof inverter>
          );

          ws.close();
          resolve(status);
        } catch (error) {
          ws.close();
          reject(
            new Error(
              `Failed to parse solar data: ${
                error instanceof Error ? error.message : "Unknown error"
              }`
            )
          );
        }
      });

      ws.on("error", (error) => {
        clearTimeout(timeout);
        reject(new Error(`WebSocket error: ${error.message}`));
      });

      ws.on("close", () => {
        clearTimeout(timeout);
      });
    });
  }

  private formatDeviceState(state: string): string {
    const stateMap: Record<string, string> = {
      "0": "offline",
      "1": "online",
      "2": "fault",
      "3": "standby",
    };
    return stateMap[state] || "unknown";
  }

  private formatSolarResponse(
    deviceName: string,
    ip: string,
    data: SolarResponse["result_data"]["list"][0]
  ): SolarStatus {
    return {
      device: deviceName,
      type: "solar",
      ip,
      name: data.dev_name,
      model: data.dev_model,
      state: this.formatDeviceState(data.dev_state),
      todayEnergy: parseFloat(data.today_energy) || 0,
      todayEnergyUnit: data.today_energy_unit,
      totalEnergy: parseFloat(data.total_energy) || 0,
      totalEnergyUnit: data.total_energy_unit,
      currentPower: parseFloat(data.curr_power) || 0,
      currentPowerUnit: data.curr_power_unit,
      reactivePower: parseFloat(data.reactive_power) || 0,
      reactivePowerUnit: data.reactive_power_unit,
      timestamp: new Date().toISOString(),
    };
  }
}