
# HomeLab — Smart Home Management System

HomeLab es una plataforma privada de gestión y monitoreo inteligente del hogar. El proyecto busca integrar sensores, dispositivos y servicios domésticos en un único sistema, con una arquitectura modular, escalable y preparada para incorporar infraestructura IoT real.

Actualmente se encuentra en desarrollo la primera versión (V1), enfocada en construir la interfaz web y establecer las bases arquitectónicas del sistema.

## Objetivos del proyecto

- Centralizar el monitoreo de ambientes y dispositivos.
- Visualizar mediciones ambientales y de consumo energético.
- Incorporar progresivamente capacidades de control y automatización.
- Diseñar una arquitectura preparada para integrar dispositivos IoT físicos.
- Mantener separadas las reglas de negocio, la interfaz y la infraestructura.
- Permitir la evolución hacia una plataforma multiplataforma.

## Estado actual

**V1 — Frontend y arquitectura inicial**

Implementado:

- Dashboard general de monitoreo.
- Visualización de ambientes.
- Tarjetas de dispositivos con estados simulados.
- Modelo de dominio para mediciones.
- Contrato de telemetría independiente de la infraestructura.
- Adaptador de telemetría simulada.
- Suscripción compartida y actualizaciones cada cinco segundos.
- Contexto y proveedor React para distribuir mediciones.
- Estilos globales y sistema inicial de variables CSS.

Pendiente:

- Cálculo dinámico de métricas generales.
- Control interactivo de dispositivos.
- Historial de mediciones y gráficos.
- Gestión de usuarios y permisos.
- Backend y persistencia.
- Integración con dispositivos físicos.
- Automatizaciones y alertas.

## Tecnologías

### Frontend

- React 19
- TypeScript 6
- Vite 8
- CSS
- ESLint

### Herramientas

- Node.js
- npm
- Git

## Arquitectura

El proyecto utiliza una organización por funcionalidades y capas, con separación entre dominio, aplicación, infraestructura y presentación.

```text
src/
├── app/
│   ├── providers/
│   ├── App.tsx
│   └── app.css
├── application/
│   └── ports/
├── domain/
│   └── telemetry/
├── features/
│   └── dashboard/
├── infrastructure/
│   └── telemetry/
├── shared/
│   └── styles/
└── main.tsx
```

### Capas principales

| Capa | Responsabilidad |
|---|---|
| Domain | Modelos y conceptos centrales del negocio |
| Application | Contratos y coordinación de operaciones |
| Infrastructure | Implementaciones técnicas y adaptadores |
| Features | Funcionalidades y pantallas de la aplicación |
| App | Composición e inicialización de la aplicación |
| Shared | Recursos reutilizables |

La interfaz no depende directamente de sensores físicos ni de protocolos de comunicación. Consume contratos definidos por la aplicación, lo que permite sustituir implementaciones simuladas por integraciones reales sin acoplar la interfaz a la infraestructura.

## Telemetría

La primera implementación utiliza un adaptador simulado que implementa el contrato `TelemetrySource`.

El flujo actual es:

```text
SimulatedTelemetryAdapter
          |
          v
    TelemetrySource
          |
          v
   TelemetryProvider
          |
          v
     useTelemetry
          |
          v
    DashboardPage
```

Las mediciones incluyen:

- Identificación del hogar, dispositivo y capacidad.
- Ambiente al que corresponde la medición.
- Tipo, valor y unidad.
- Fecha de medición y recepción.
- Fuente de datos.
- Calidad de la medición.

El adaptador genera actualizaciones periódicas y permite múltiples suscriptores independientes.

## Instalación y ejecución

### Requisitos

- Node.js
- npm

### Instalar dependencias

```bash
npm install
```

### Iniciar entorno de desarrollo

```bash
npm run dev
```

Vite mostrará la dirección local de acceso.

### Compilar para producción

```bash
npm run build
```

### Ejecutar análisis estático

```bash
npm run lint
```

### Previsualizar compilación

```bash
npm run preview
```

## Hoja de ruta

### V1 — Aplicación web

- Dashboard.
- Monitoreo.
- Simulación de telemetría.
- Arquitectura frontend.
- Controles básicos de dispositivos.

### V2 — Backend

- Node.js y TypeScript.
- API REST.
- MongoDB y Mongoose.
- Autenticación y autorización.
- Persistencia de mediciones.
- Comunicación en tiempo real.

### V3 — Aplicación móvil

- React Native y Expo.
- Cliente móvil.
- Reutilización de modelos y lógica de negocio.
- Integración con la API.

### V4 — Infraestructura IoT

- ESP32 y STM32.
- Sensores y actuadores físicos.
- MQTT.
- Integración con el backend.
- Automatizaciones y procesamiento de eventos.

Las etapas representan objetivos de evolución, no funcionalidades actualmente implementadas.

## Filosofía de desarrollo

HomeLab se desarrolla de forma incremental, priorizando:

- Separación de responsabilidades.
- Bajo acoplamiento.
- Modularidad.
- Contratos explícitos.
- Escalabilidad progresiva.
- Seguridad y mantenibilidad.
- Evolución sin reemplazos innecesarios.

## Estado del proyecto

En desarrollo activo.

**Versión actual:** V1 — Arquitectura inicial y telemetría simulada.
