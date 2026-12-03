import type { Device } from "../../domain/devices/Device";

export const initialDevices: Device[] = [
  {
    id: "living-light",
    homeId: "home-1",
    spaceId: "living-room",
    name: "Iluminación living",
    category: "LIGHT",
    connectionStatus: "ONLINE",
    capabilities: [
      {
        type: "POWER_SWITCH",
        state: "ON",
      },
      {
        type: "BRIGHTNESS",
        value: 75,
        minValue: 0,
        maxValue: 100,
      },
    ],
  },
  {
    id: "living-ac",
    homeId: "home-1",
    spaceId: "living-room",
    name: "Aire acondicionado",
    category: "AIR_CONDITIONER",
    connectionStatus: "ONLINE",
    capabilities: [
      {
        type: "POWER_SWITCH",
        state: "ON",
      },
    ],
  },
  {
    id: "kitchen-light",
    homeId: "home-1",
    spaceId: "kitchen",
    name: "Iluminación cocina",
    category: "LIGHT",
    connectionStatus: "ONLINE",
    capabilities: [
      {
        type: "POWER_SWITCH",
        state: "OFF",
      },
      {
        type: "BRIGHTNESS",
        value: 0,
        minValue: 0,
        maxValue: 100,
      },
    ],
  },
  {
    id: "bedroom-plug",
    homeId: "home-1",
    spaceId: "main-bedroom",
    name: "Enchufe inteligente",
    category: "SMART_PLUG",
    connectionStatus: "ONLINE",
    capabilities: [
      {
        type: "POWER_SWITCH",
        state: "ON",
      },
    ],
  },
];
