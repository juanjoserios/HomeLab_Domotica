import type { DeviceCategory } from "../../domain/devices/Device";

export interface Room {
  id: string;
  name: string;
  icon: string;
  status: "normal" | "warning" | "critical";
}

export interface DevicePresentation {
  icon: string;
  categoryLabel: string;
}

export const rooms: Room[] = [
  {
    id: "living-room",
    name: "Living",
    icon: "🛋️",
    status: "normal",
  },
  {
    id: "kitchen",
    name: "Cocina",
    icon: "🍳",
    status: "normal",
  },
  {
    id: "main-bedroom",
    name: "Dormitorio principal",
    icon: "🛏️",
    status: "normal",
  },
  {
    id: "bathroom",
    name: "Baño",
    icon: "🚿",
    status: "normal",
  },
];

export const devicePresentation: Record<DeviceCategory, DevicePresentation> = {
  LIGHT: {
    icon: "💡",
    categoryLabel: "Iluminación",
  },
  SMART_PLUG: {
    icon: "🔌",
    categoryLabel: "Energía",
  },
  AIR_CONDITIONER: {
    icon: "❄️",
    categoryLabel: "Climatización",
  },
  FAN: {
    icon: "🌀",
    categoryLabel: "Ventilación",
  },
  BLIND: {
    icon: "🪟",
    categoryLabel: "Persianas",
  },
  OTHER: {
    icon: "📟",
    categoryLabel: "Otros",
  },
};
