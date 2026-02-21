export interface DeviceConfig {
    type: "ups" | "unifi";
    ip: string;
    community: string;
  }
  
  export interface UPSStatus {
    device: string;
    type: "ups";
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
  
  export interface UniFiStatus {
    device: string;
    type: "unifi";
    ip: string;
    name: string;
    model: string;
    uptime: string;
    uptimeSeconds: number;
    location: string;
    cpu: {
      load1min: number;
      load5min: number;
      load15min: number;
    };
    memory: {
      total: number;
      available: number;
      used: number;
      usedPercent: number;
    };
    interface: {
      description: string;
      status: string;
      inOctets: number;
      outOctets: number;
    };
    temperature?: number;
    timestamp: string;
  }

  export interface SolarStatus {
    device: string;
    type: "solar";
    ip: string;
    name: string;
    model: string;
    state: string;
    todayEnergy: number;
    todayEnergyUnit: string;
    totalEnergy: number;
    totalEnergyUnit: string;
    currentPower: number;
    currentPowerUnit: string;
    reactivePower: number;
    reactivePowerUnit: string;
    timestamp: string;
  }
  
  export type DeviceStatus = UPSStatus | UniFiStatus | SolarStatus;