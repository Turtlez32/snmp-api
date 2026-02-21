import type { DeviceConfig } from "../types/device.types";

export interface SolarConfig {
    type: "solar";
  ip: string;
  port: number;
  payload?: any;
}

export const DEVICE_CONFIG: Record<
  string,
  DeviceConfig | SolarConfig
> = {
  networkups: {
    type: "ups",
    ip: "10.0.41.116",
    community: "public",
  },
  serverups: {
    type: "ups",
    ip: "10.0.46.248",
    community: "public",
  },
  udmpro: {
    type: "unifi",
    ip: "10.0.40.1",
    community: "public",
  },
  solar: {
    type: "solar",
    ip: "10.0.40.225",
    port: 8082,
    payload: {
        lang: "en_us",
        service: "runtime",
    },
  },
};

export const UPS_OIDS = {
  batteryStatus: "1.3.6.1.2.1.33.1.2.1.0",
  batteryCapacity: "1.3.6.1.2.1.33.1.2.4.0",
  batteryVoltage: "1.3.6.1.2.1.33.1.2.5.0",
  secondsOnBattery: "1.3.6.1.2.1.33.1.2.2.0",
  outputLoad: "1.3.6.1.2.1.33.1.4.4.1.5.1",
  outputVoltage: "1.3.6.1.2.1.33.1.4.4.1.2.1",
  outputCurrent: "1.3.6.1.2.1.33.1.4.4.1.3.1",
  upsModel: "1.3.6.1.2.1.33.1.1.2.0",
};

export const UNIFI_OIDS = {
  sysName: "1.3.6.1.2.1.1.5.0",
  sysDescr: "1.3.6.1.2.1.1.1.0",
  sysUpTime: "1.3.6.1.2.1.1.3.0",
  sysLocation: "1.3.6.1.2.1.1.6.0",
  cpuLoad1min: "1.3.6.1.4.1.2021.10.1.3.1",
  cpuLoad5min: "1.3.6.1.4.1.2021.10.1.3.2",
  cpuLoad15min: "1.3.6.1.4.1.2021.10.1.3.3",
  memTotalReal: "1.3.6.1.4.1.2021.4.5.0",
  memAvailReal: "1.3.6.1.4.1.2021.4.6.0",
  memTotalFree: "1.3.6.1.4.1.2021.4.11.0",
  ifNumber: "1.3.6.1.2.1.2.1.0",
  ifDescr1: "1.3.6.1.2.1.2.2.1.2.1",
  ifInOctets1: "1.3.6.1.2.1.2.2.1.10.1",
  ifOutOctets1: "1.3.6.1.2.1.2.2.1.16.1",
  ifOperStatus1: "1.3.6.1.2.1.2.2.1.8.1",
  temperature: "1.3.6.1.4.1.4413.1.1.43.1.8.1.5.1.0",
};