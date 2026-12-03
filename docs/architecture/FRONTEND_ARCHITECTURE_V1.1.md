
# HomeLab — Arquitectura Frontend v1.1

**Versión:** 1.1.0

**Estado:** Implementada

**Tipo de aplicación:** SPA (Single Page Application)

**Tecnologías principales:** React, TypeScript y Vite

---

## 1. Introducción

HomeLab es una plataforma de gestión y monitoreo inteligente del hogar. Su objetivo es centralizar la información de sensores y dispositivos domésticos, permitiendo visualizar mediciones y controlar equipos desde una interfaz unificada.

La versión Frontend 1.1 representa una evolución de la arquitectura inicial.

Además del dashboard y la telemetría simulada, incorpora:

- Modelo de dominio para dispositivos.
- Capacidades y comandos tipados.
- Casos de uso para el control de equipos.
- Contratos de control y repositorio.
- Adaptador simulado de control.
- Repositorio de dispositivos en memoria.
- Integración del control con React.
- Componentes interactivos para encendido y apagado.
- Pruebas unitarias y de integración.

El objetivo arquitectónico es mantener la aplicación preparada para evolucionar hacia un backend, persistencia real e infraestructura IoT.

## 2. Principios arquitectónicos

HomeLab utiliza los siguientes principios:

- Separación de responsabilidades.
- Dominio independiente de los frameworks.
- Bajo acoplamiento.
- Alta cohesión.
- Dependencias dirigidas hacia contratos.
- Infraestructura intercambiable.
- Composición explícita de dependencias.
- Pruebas automatizadas.
- Evolución incremental.

La interfaz no debe implementar directamente reglas de negocio ni conocer los mecanismos internos de comunicación con los dispositivos.

## 3. Organización del proyecto

La estructura principal es:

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

Los archivos de pruebas se mantienen junto a los componentes o módulos que verifican.

## 4. Capas arquitectónicas

### 4.1 Domain

Ubicación: `src/domain/`

Representa los conceptos centrales del negocio.

No depende de React, Vite, bases de datos ni protocolos de comunicación.

#### Telemetry

`Measurement.ts` define el modelo de medición.

Incluye:

- Identificador.
- Hogar.
- Dispositivo.
- Capacidad.
- Ambiente asociado.
- Tipo de medición.
- Valor y unidad.
- Fecha de captura y recepción.
- Fuente.
- Calidad.

Los tipos de medición incluyen temperatura, humedad, potencia, iluminancia, movimiento, calidad del aire y presencia.

Las fuentes contempladas son `SIMULATED` y `PHYSICAL`.

La calidad puede ser `VALID`, `SUSPECT` o `INVALID`.

#### Devices

`Device.ts` representa un dispositivo doméstico.

Incluye identidad, hogar, ambiente, nombre, categoría, conexión y capacidades.

`DeviceCapability.ts` define las funcionalidades que admite un equipo.

Capacidades implementadas:

- `POWER_SWITCH`: encendido y apagado.
- `BRIGHTNESS`: regulación de intensidad.

`DeviceCommand.ts` representa las órdenes de control.

Tipos implementados:

- `SET_POWER_STATE`.
- `SET_BRIGHTNESS`.

Estados contemplados:

- `PENDING`.
- `SENT`.
- `CONFIRMED`.
- `FAILED`.
- `TIMED_OUT`.

Esta separación permite distinguir entre las capacidades de un equipo, su estado conocido y las órdenes que recibe.

### 4.2 Application

Ubicación: `src/application/`

Coordina las operaciones de negocio y define los contratos que necesita el sistema.

#### Ports

`TelemetrySource.ts` define el contrato para recibir mediciones.

`DeviceControl.ts` define la ejecución de órdenes de dispositivos.

`DeviceRepository.ts` define las operaciones para recuperar y guardar dispositivos.

El repositorio contempla:

- `findAll()`.
- `findById(deviceId)`.
- `save(device)`.

#### Use Cases

`calculateDashboardMetrics.ts` calcula las métricas generales del hogar.

Separa el filtrado de mediciones válidas del cálculo de:

- Temperatura promedio.
- Humedad promedio.
- Potencia eléctrica expresada en kW.

Cuando no existen mediciones correspondientes devuelve `null` para esa métrica.

`setDevicePowerState.ts` coordina una operación de encendido o apagado.

Responsabilidades:

1. Recuperar el dispositivo desde el repositorio.
2. Comprobar que exista.
3. Comprobar que esté conectado.
4. Verificar que tenga capacidad `POWER_SWITCH`.
5. Construir el comando.
6. Ejecutarlo mediante `DeviceControl`.
7. Actualizar el estado del dispositivo únicamente ante una respuesta `CONFIRMED`.

Los identificadores de comandos y las marcas temporales se reciben mediante dependencias inyectadas.

### 4.3 Infrastructure

Ubicación: `src/infrastructure/`

Contiene las implementaciones técnicas de los contratos definidos por Application.

#### SimulatedTelemetryAdapter

Implementa `TelemetrySource`.

Características:

- Nueve mediciones iniciales.
- Cuatro ambientes.
- Temperatura y humedad por ambiente.
- Potencia eléctrica general.
- Actualización cada cinco segundos.
- Variaciones controladas respecto de los valores iniciales.
- Suscripciones independientes.
- Temporizador compartido.
- Detención del generador cuando no quedan suscriptores.

#### SimulatedDeviceControlAdapter

Implementa `DeviceControl`.

Simula la ejecución y confirmación de los comandos.

Devuelve una copia del comando con estado `CONFIRMED` y fecha de finalización.

No realiza comunicaciones físicas ni verifica un actuador real.

#### InMemoryDeviceRepository

Implementa `DeviceRepository`.

Mantiene los dispositivos en una estructura `Map` durante la ejecución de la aplicación.

Permite:

- Consultar todos los dispositivos.
- Consultar por identificador.
- Incorporar dispositivos.
- Actualizar estados.

Devuelve copias independientes de los dispositivos y sus capacidades para evitar modificaciones accidentales del estado interno.

#### initialDevices

Contiene los cuatro dispositivos iniciales utilizados por la simulación:

- Iluminación del living.
- Aire acondicionado.
- Iluminación de cocina.
- Enchufe inteligente del dormitorio.

### 4.4 Features

Ubicación: `src/features/`

Contiene las funcionalidades y componentes de presentación.

#### Dashboard

`DashboardPage.tsx` integra:

- Resumen general.
- Temperatura y humedad por ambiente.
- Consumo eléctrico.
- Dispositivos registrados.
- Estados y controles interactivos.

Las métricas se calculan mediante los casos de uso de Application.

Los ambientes y metadatos visuales se encuentran en `dashboard.data.ts`.

#### Devices

`DeviceCard.tsx` presenta un dispositivo individual.

Responsabilidades:

- Mostrar identidad y ubicación.
- Mostrar estado de encendido.
- Mostrar conexión.
- Exponer controles disponibles.
- Solicitar cambios de estado.
- Bloquear temporalmente el botón mientras se procesa una orden.

No conoce el repositorio ni el adaptador de infraestructura.

### 4.5 App

Ubicación: `src/app/`

Es el punto de composición de la aplicación.

`App.tsx` incorpora los proveedores compartidos:

- `TelemetryProvider`.
- `DeviceProvider`.

`TelemetryContext` y `DeviceContext` definen los datos y operaciones disponibles para los componentes descendientes.

Los hooks `useTelemetry` y `useDevices` encapsulan el acceso a esos contextos y verifican que se utilicen dentro del proveedor correspondiente.

### 4.6 Shared

Ubicación: `src/shared/`

Contiene recursos reutilizables, principalmente estilos globales y variables de diseño.

## 5. Composición de dependencias

La aplicación compone los proveedores desde `App.tsx`.

El árbol principal es:

```text
App
└── TelemetryProvider
    └── DeviceProvider
        └── DashboardPage
            └── DeviceCard
```

Cada proveedor comparte una instancia de su respectiva infraestructura dentro de su ciclo de vida.

Los componentes de presentación consumen operaciones mediante hooks, sin instanciar repositorios ni adaptadores.

## 6. Subsistema de telemetría

El flujo de telemetría es:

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
           |
           v
        Metrics
```

El proveedor mantiene las mediciones en el estado de React.

Cuando recibe una medición, busca si ya existe una con el mismo identificador. Si existe, la reemplaza; de lo contrario, la incorpora.

El cálculo de métricas utiliza las mediciones válidas.

### Supuestos y limitaciones actuales de las métricas

- Los promedios de temperatura y humedad operan directamente sobre valores numéricos y presuponen unidades homogéneas.
- La métrica de potencia selecciona la primera medición `POWER` disponible.
- El cálculo de potencia presupone que el valor está expresado en vatios (W) y lo convierte a kilovatios (kW).
- No se aplica actualmente una política de antigüedad máxima para descartar mediciones obsoletas.

Estos supuestos corresponden al simulador actual y deberán revisarse al incorporar fuentes de telemetría heterogéneas.

## 7. Subsistema de control de dispositivos

El flujo de control es:

```text
DashboardPage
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
      +-------------------+
      |                   |
      v                   v
DeviceRepository     DeviceControl
      |                   |
      v                   v
 Device actual      Adaptador simulado
      |                   |
      +-------------------+
              |
              v
      Respuesta del comando
              |
              v
       ¿CONFIRMED?
              |
              v
       Repository.save()
              |
              v
     DeviceProvider
              |
              v
        React Context
              |
              v
       Dashboard actualizado
```

El caso de uso no modifica el dispositivo antes de recibir confirmación.

Solamente cuando el comando devuelve `CONFIRMED` se actualiza la capacidad correspondiente y se guarda el nuevo dispositivo.

Los estados `SENT`, `FAILED`, `TIMED_OUT` y otros estados no confirmados no producen una actualización del estado persistido.

## 8. Estado y persistencia

En Frontend 1.1 existen dos almacenes locales en memoria:

- Mediciones actuales, mantenidas por `TelemetryProvider`.
- Dispositivos y sus estados, mantenidos por `InMemoryDeviceRepository` y distribuidos por `DeviceProvider`.

La aplicación no cuenta todavía con persistencia duradera.

Al recargar la página, los dispositivos vuelven a los valores de `initialDevices` y se reinicia la simulación de telemetría.

No existe actualmente una base de datos ni una API backend.

## 9. Testing

La aplicación utiliza:

- Vitest.
- React Testing Library.
- DOM Testing Library.
- Jest DOM.
- jsdom.

Los tests se organizan junto a los módulos correspondientes.

La configuración compartida de Jest DOM se carga mediante `src/test/setup.ts`.

Los tests de React declaran el entorno jsdom cuando lo necesitan.

Las pruebas cubren cálculos, suscripciones, comandos, repositorios, proveedores React y componentes visuales.

La documentación detallada se encuentra en `docs/testing/FRONTEND_TESTING_V1.1.md`.

## 10. Decisiones y límites

La arquitectura se encuentra preparada para incorporar nuevas implementaciones de telemetría, control y persistencia mediante los puertos existentes o nuevos contratos.

Sin embargo, la versión 1.1 no incluye:

- Backend.
- Base de datos.
- Persistencia después de recargar.
- Autenticación.
- Autorización.
- MQTT.
- WebSockets.
- Hardware físico conectado.
- Confirmaciones físicas de actuadores.

La confirmación del adaptador actual es exclusivamente simulada.

Los estados de los ambientes (`normal`, `warning` y `critical`) son actualmente datos estáticos de presentación y no se calculan a partir de reglas o umbrales de sensores.

## 11. Evolución prevista

### V1.1 — Frontend con telemetría y control simulado

Versión implementada.

### V2 — Backend y persistencia

Objetivos previstos:

- API.
- Persistencia de dispositivos y mediciones.
- Gestión de usuarios y hogares.
- Comunicación en tiempo real.
- Adaptadores de infraestructura para servicios externos.

### V3 — Cliente móvil

Objetivos previstos:

- React Native y Expo.
- Consumo de la API.
- Reutilización de modelos y lógica independiente de la interfaz.

### V4 — Infraestructura IoT

Objetivos previstos:

- ESP32 y STM32.
- Sensores y actuadores físicos.
- MQTT.
- Validación y procesamiento de telemetría.
- Confirmaciones reales de órdenes.

Estas etapas son objetivos futuros y no forman parte de las capacidades entregadas en v1.1.
