export interface DashboardMetric {
  id: string;
  label: string;
  value: string;
  unit?: string;
  detail: string;
}

export interface Room {
  id: string;
  name: string;
  icon: string;
  temperature: number;
  humidity: number;
  status: "normal" | "warning" | "critical";
}

export interface Device {
  id: string;
  name: string;
  roomName: string;
  category: string;
  icon: string;
  state: "on" | "off";
}

export const dashboardMetrics: DashboardMetric[] = [
  {
    id: "average-temperature",
    label: "Temperatura interior",
    value: "23.5",
    unit: "°",
    detail: "Promedio del hogar",
  },
  {
    id: "average-humidity",
    label: "Humedad interior",
    value: "48",
    unit: "%",
    detail: "Nivel confortable",
  },
  {
    id: "electric-consumption",
    label: "Consumo eléctrico",
    value: "1.28",
    unit: "kW",
    detail: "Potencia instantánea",
  },
  {
    id: "active-devices",
    label: "Dispositivos activos",
    value: "8",
    unit: "/ 12",
    detail: "Dispositivos conectados",
  },
];

export const rooms: Room[] = [
  {
    id: "living-room",
    name: "Living",
    icon: "🛋️",
    temperature: 23.8,
    humidity: 46,
    status: "normal",
  },
  {
    id: "kitchen",
    name: "Cocina",
    icon: "🍳",
    temperature: 24.2,
    humidity: 51,
    status: "normal",
  },
  {
    id: "main-bedroom",
    name: "Dormitorio principal",
    icon: "🛏️",
    temperature: 22.9,
    humidity: 47,
    status: "normal",
  },
  {
    id: "bathroom",
    name: "Baño",
    icon: "🚿",
    temperature: 23.1,
    humidity: 58,
    status: "normal",
  },
];

export const devices: Device[] = [
  {
    id: "living-light",
    name: "Iluminación living",
    roomName: "Living",
    category: "Iluminación",
    icon: "💡",
    state: "on",
  },
  {
    id: "living-ac",
    name: "Aire acondicionado",
    roomName: "Living",
    category: "Climatización",
    icon: "❄️",
    state: "on",
  },
  {
    id: "kitchen-light",
    name: "Iluminación cocina",
    roomName: "Cocina",
    category: "Iluminación",
    icon: "💡",
    state: "off",
  },
  {
    id: "bedroom-plug",
    name: "Enchufe inteligente",
    roomName: "Dormitorio",
    category: "Energía",
    icon: "🔌",
    state: "on",
  },
];
