# HomeLab — Smart Home Management System

<p align="center">
  <strong>Plataforma modular de monitoreo y control inteligente del hogar</strong>
</p>

HomeLab es una plataforma de gestión y monitoreo inteligente del hogar cuyo objetivo es centralizar sensores, dispositivos y servicios domésticos en un único sistema.

El proyecto se desarrolla mediante una arquitectura modular por capas, con separación entre dominio, aplicación, infraestructura y presentación.

Su diseño permite evolucionar desde un frontend con infraestructura simulada hacia una plataforma distribuida con backend, persistencia, comunicación en tiempo real y dispositivos IoT físicos.

---

## Estado del proyecto

**Versión:** Frontend 1.1.0
**Estado:** Implementación frontend funcional con telemetría y control simulados.

### Funcionalidades implementadas

- Dashboard general de monitoreo.
- Visualización de ambientes domésticos.
- Cálculo dinámico de métricas.
- Simulación de telemetría ambiental y energética.
- Gestión compartida de mediciones.
- Modelo de dominio de dispositivos.
- Definición de capacidades y comandos.
- Control de encendido y apagado.
- Sincronización de estados confirmados.
- Repositorio de dispositivos en memoria.
- Componentes React reutilizables.
- Pruebas automatizadas unitarias y de integración.

### Dispositivos disponibles en la simulación

| Dispositivo | Funcionalidad |
|---|---|
| Iluminación del living | Encendido y apagado |
| Aire acondicionado | Encendido y apagado |
| Iluminación de cocina | Encendido y apagado |
| Enchufe inteligente del dormitorio | Encendido y apagado |

Las órdenes se ejecutan mediante un adaptador simulado. No existe todavía comunicación con actuadores físicos.

---

## Tecnologías

### Frontend

- React 19
- TypeScript 6
- Vite 8
- CSS

### Testing

- Vitest 5
- React Testing Library
- DOM Testing Library
- Jest DOM
- jsdom

### Calidad y herramientas

- ESLint
- Node.js
- npm
- Git
- GitHub

---

## Arquitectura

HomeLab utiliza una arquitectura modular por capas, organizada alrededor de responsabilidades independientes.

### Organización principal

```text
src/
├── app/
│   ├── providers/
│   │   ├── DeviceContext.ts
│   │   ├── DeviceProvider.tsx
│   │   ├── TelemetryContext.ts
│   │   ├── TelemetryProvider.tsx
│   │   ├── useDevices.ts
│   │   └── useTelemetry.ts
│   ├── App.tsx
│   └── app.css
│
├── application/
│   ├── ports/
│   │   ├── DeviceControl.ts
│   │   ├── DeviceRepository.ts
│   │   └── TelemetrySource.ts
│   └── use-cases/
│       ├── calculateDashboardMetrics.ts
│       └── setDevicePowerState.ts
│
├── domain/
│   ├── devices/
│   │   ├── Device.ts
│   │   ├── DeviceCapability.ts
│   │   └── DeviceCommand.ts
│   └── telemetry/
│       └── Measurement.ts
│
├── features/
│   ├── dashboard/
│   │   ├── DashboardPage.tsx
│   │   ├── dashboard.data.ts
│   │   └── dashboard.css
│   └── devices/
│       └── DeviceCard.tsx
│
├── infrastructure/
│   ├── devices/
│   │   ├── initialDevices.ts
│   │   ├── InMemoryDeviceRepository.ts
│   │   └── SimulatedDeviceControlAdapter.ts
│   └── telemetry/
│       └── SimulatedTelemetryAdapter.ts
│
├── shared/
│   └── styles/
│       ├── global.css
│       └── tokens.css
│
└── test/
    └── setup.ts
```

### Domain

Define los modelos y conceptos centrales del negocio.

Incluye:

- `Measurement`
- `Device`
- `DeviceCapability`
- `DeviceCommand`

No depende de React ni de implementaciones técnicas de infraestructura.

### Application

Define los contratos y coordina las operaciones del sistema.

Incluye:

- `TelemetrySource`
- `DeviceControl`
- `DeviceRepository`
- `calculateDashboardMetrics`
- `setDevicePowerState`

Los casos de uso aplican las reglas de negocio sin depender directamente de las implementaciones técnicas.

### Infrastructure

Contiene las implementaciones de los contratos.

Incluye:

- `SimulatedTelemetryAdapter`
- `SimulatedDeviceControlAdapter`
- `InMemoryDeviceRepository`

Las implementaciones simuladas permiten desarrollar y probar el frontend sin disponer todavía de infraestructura física.

### Features

Agrupa las funcionalidades de presentación.

Incluye:

- Dashboard.
- Visualización por ambientes.
- Tarjetas de dispositivos.
- Controles interactivos.

### App

Se encarga de la composición de la aplicación y de distribuir las dependencias compartidas mediante React Context y Providers.

---

## Subsistema de telemetría

El sistema recibe mediciones de sensores mediante el contrato `TelemetrySource`.

La implementación actual utiliza `SimulatedTelemetryAdapter`.

Características:

- Nueve mediciones iniciales.
- Temperatura y humedad de cuatro ambientes.
- Potencia eléctrica general.
- Actualizaciones cada cinco segundos.
- Variaciones controladas de los valores.
- Distribución compartida entre consumidores.

Las mediciones contienen información sobre origen, calidad, dispositivo, capacidad, ambiente y marcas temporales.

### Métricas generales

El dashboard calcula dinámicamente:

- Temperatura promedio del hogar.
- Humedad promedio.
- Potencia eléctrica instantánea en kW.

Las mediciones con calidad `SUSPECT` o `INVALID` no participan en los cálculos.

---

## Subsistema de control de dispositivos

La versión 1.1 incorpora un sistema de control desacoplado de la infraestructura.

### Modelo de dispositivos

Los dispositivos se representan mediante:

- `Device`: identidad y ubicación.
- `DeviceCapability`: funcionalidades disponibles.
- `DeviceCommand`: órdenes y estados de ejecución.

Capacidades definidas:

- `POWER_SWITCH`
- `BRIGHTNESS`

En esta versión está implementado el encendido y apagado mediante `POWER_SWITCH`.

### Flujo de control

```text
Dashboard
    |
    v
DeviceCard
    |
    v
useDevices
    |
    v
DeviceProvider
    |
    v
setDevicePowerState
    |
    +--------------------------+
    |                          |
    v                          v
DeviceRepository           DeviceControl
    |                          |
    v                          v
Consulta del equipo       Adaptador simulado
    |                          |
    +--------------------------+
               |
               v
         Confirmación
               |
               v
         Guardado del
         estado actualizado
               |
               v
       React Context
               |
               v
       Dashboard actualizado
```

El estado del dispositivo solamente se actualiza cuando el caso de uso recibe una respuesta `CONFIRMED`.

Esta implementación permite mantener separadas la intención de control, las reglas de negocio y la ejecución técnica.

---

## Testing y calidad

HomeLab incorpora una estrategia de pruebas automatizadas mediante Vitest y React Testing Library.

### Estado de testing de v1.1

**49 pruebas automatizadas aprobadas.**

| Área | Pruebas |
|---|---:|
| Cálculo de métricas | 8 |
| Adaptador de telemetría | 5 |
| TelemetryProvider | 5 |
| Caso de uso de control | 8 |
| Adaptador de control | 4 |
| Repositorio en memoria | 7 |
| DeviceProvider | 5 |
| DeviceCard | 7 |
| **Total** | **49** |

Estos valores representan pruebas ejecutadas correctamente, no un porcentaje de cobertura de código.

### Controles de calidad

Antes de cerrar una etapa de desarrollo se ejecutan:

```bash
npm test
```

```bash
npm run build
```

```bash
npm run lint
```

Los tres controles deben finalizar correctamente.

---

## Instalación y ejecución

### Requisitos

- Node.js 26.13.1 (versión validada).
- npm 11.20.0 (versión validada).

### 1. Clonar el repositorio

```bash
git clone https://github.com/juanjoserios/HomeLab_Domotica.git
```

### 2. Ingresar al proyecto

```bash
cd HomeLab_Domotica
```

### 3. Instalar dependencias

```bash
npm install
```

### 4. Iniciar el entorno de desarrollo

```bash
npm run dev
```

Vite proporciona la dirección local para abrir el dashboard en el navegador.

### 5. Ejecutar pruebas

```bash
npm test
```

### 6. Ejecutar pruebas en modo observación

```bash
npm run test:watch
```

### 7. Compilar para producción

```bash
npm run build
```

### 8. Ejecutar ESLint

```bash
npm run lint
```

### 9. Previsualizar la compilación

```bash
npm run preview
```

---

## Limitaciones conocidas de v1.1

La implementación actual utiliza infraestructura simulada.

Todavía no dispone de:

- Backend.
- Base de datos.
- Persistencia duradera.
- Autenticación y autorización.
- Comunicación MQTT.
- WebSockets.
- Dispositivos físicos conectados.
- Confirmaciones físicas de actuadores.
- Historial persistente de mediciones.
- Automatizaciones domésticas.
- Control funcional de intensidad de iluminación.
- Los estados de los ambientes son estáticos y no se calculan todavía a partir de umbrales de telemetría.
- No existe detección automática de mediciones obsoletas.
- El cálculo de potencia utiliza la primera medición POWER válida, asume vatios (W) y la convierte a kW. La simulación actual proporciona una medición agregada del hogar.

Los dispositivos y las mediciones iniciales se regeneran al recargar la aplicación.

Las confirmaciones de las órdenes son simuladas y no representan una verificación física del estado de los equipos.

---

## Hoja de ruta

### V1.1 — Frontend con control simulado

**Implementada.**

- Dashboard de monitoreo.
- Telemetría simulada.
- Métricas dinámicas.
- Modelo de dispositivos.
- Control de encendido y apagado.
- Adaptadores simulados.
- Repositorio en memoria.
- Testing automatizado.
- Documentación arquitectónica.

### V2 — Backend y persistencia

Objetivos previstos:

- Backend con Node.js y TypeScript.
- API REST.
- Persistencia de dispositivos y mediciones.
- PostgreSQL u otra solución seleccionada según los requisitos.
- Autenticación y autorización.
- Comunicación en tiempo real.
- Adaptadores de infraestructura.

### V3 — Aplicación móvil

Objetivos previstos:

- React Native y Expo.
- Aplicación móvil.
- Consumo de la API.
- Reutilización de modelos y lógica independiente de la interfaz.

### V4 — Infraestructura IoT

Objetivos previstos:

- ESP32 y STM32.
- Sensores y actuadores físicos.
- MQTT.
- Integración con backend.
- Automatizaciones.
- Confirmaciones y telemetría física.

Las etapas futuras representan objetivos de evolución y no funcionalidades incluidas en v1.1.

---

## Documentación técnica

La documentación se encuentra organizada dentro de `docs/`.

| Documento | Contenido |
|---|---|
| [Arquitectura Frontend v1.1](docs/architecture/FRONTEND_ARCHITECTURE_V1.1.md) | Organización, capas, dependencias y flujos |
| [Control de dispositivos v1.1](docs/architecture/DEVICE_CONTROL_V1.1.md) | Modelos, comandos, ejecución y sincronización |
| [Decisiones arquitectónicas](docs/architecture/ARCHITECTURE_DECISIONS.md) | Registro de decisiones técnicas |
| [Testing Frontend v1.1](docs/testing/FRONTEND_TESTING_V1.1.md) | Estrategia y suites de pruebas |
| [Changelog](docs/CHANGELOG.md) | Evolución del proyecto |

La documentación original de V1 se conserva en:

`docs/archive/v1/architecture/`

---

## Filosofía de desarrollo

HomeLab se desarrolla incrementalmente, priorizando:

- Separación de responsabilidades.
- Bajo acoplamiento.
- Modularidad.
- Contratos explícitos.
- Independencia del hardware durante el desarrollo inicial.
- Pruebas automatizadas.
- Seguridad y mantenibilidad.
- Evolución arquitectónica progresiva.

Las decisiones técnicas relevantes se registran para conservar el contexto y facilitar la continuidad del proyecto.

---

## Estado del proyecto

**HomeLab Smart Home — Frontend v1.1.0**

Frontend funcional con monitoreo y control de dispositivos mediante infraestructura simulada.

El proyecto continúa su evolución hacia una plataforma domótica completa, con backend, persistencia e integración IoT física.