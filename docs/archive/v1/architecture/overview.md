
# Arquitectura general — HomeLab

## 1. Propósito

HomeLab utiliza una arquitectura modular por capas, organizada por funcionalidades y con separación explícita de responsabilidades.

El objetivo es construir una plataforma que pueda evolucionar desde una aplicación web con datos simulados hacia un sistema distribuido con backend, persistencia, comunicación en tiempo real y dispositivos IoT físicos.

La arquitectura busca evitar que las decisiones de infraestructura condicionen el dominio o la interfaz.

## 2. Principios arquitectónicos

Los principios que guían el diseño son:

- Separación de responsabilidades.
- Bajo acoplamiento entre componentes.
- Alta cohesión dentro de cada módulo.
- Dependencias dirigidas hacia contratos estables.
- Dominio independiente de frameworks.
- Infraestructura intercambiable.
- Composición explícita de dependencias.
- Evolución incremental.

## 3. Organización por capas

### 3.1 Domain

Ubicación: `src/domain/`

Representa los conceptos centrales del negocio.

Contiene modelos, tipos, entidades, reglas e invariantes del dominio.

No debe depender de React, Vite, bases de datos, protocolos IoT ni detalles de infraestructura.

Implementación actual:

- `telemetry/Measurement.ts`

### 3.2 Application

Ubicación: `src/application/`

Define contratos y coordina las operaciones de la aplicación.

Esta capa establece qué servicios necesita el sistema sin determinar cómo se implementan técnicamente.

Implementación actual:

- `ports/TelemetrySource.ts`

El contrato de telemetría permite recibir mediciones sin conocer si su origen es un simulador, una API o un sistema físico.

### 3.3 Infrastructure

Ubicación: `src/infrastructure/`

Contiene implementaciones técnicas de los contratos definidos por la aplicación.

Implementación actual:

- `telemetry/SimulatedTelemetryAdapter.ts`

El adaptador simula mediciones ambientales y de consumo energético.

En futuras versiones podrán incorporarse adaptadores para servicios REST, WebSockets y otras fuentes de información.

### 3.4 Features

Ubicación: `src/features/`

Agrupa funcionalidades visibles y sus componentes.

Implementación actual:

- `dashboard/DashboardPage.tsx`
- `dashboard/dashboard.data.ts`
- `dashboard/dashboard.css`

El dashboard consume datos a través de la capa de aplicación y no accede directamente a la infraestructura.

### 3.5 App

Ubicación: `src/app/`

Es el punto de composición de la aplicación.

Responsabilidades:

- Inicializar componentes globales.
- Construir e integrar dependencias compartidas.
- Proporcionar servicios a los componentes.
- Definir la composición principal de la interfaz.

Implementación actual:

- `App.tsx`
- `providers/TelemetryContext.ts`
- `providers/TelemetryProvider.tsx`
- `providers/useTelemetry.ts`

### 3.6 Shared

Ubicación: `src/shared/`

Contiene recursos reutilizables que no pertenecen a una funcionalidad específica.

Implementación actual:

- `styles/global.css`
- `styles/tokens.css`

## 4. Flujo de dependencias

La arquitectura distingue entre contratos e implementaciones.

El adaptador de infraestructura implementa el contrato de aplicación:

`SimulatedTelemetryAdapter → TelemetrySource`

La composición de dependencias ocurre en la capa App:

`App → TelemetryProvider → SimulatedTelemetryAdapter`

La interfaz consume el contexto mediante el hook:

`DashboardPage → useTelemetry → TelemetryContext`

El flujo de dependencias evita que los componentes visuales conozcan los mecanismos internos de generación o transporte de mediciones.

## 5. Composición de dependencias

El proveedor de telemetría actúa como punto de integración entre la infraestructura y React.

La instancia del adaptador se comparte dentro de la aplicación.

Esto evita:

- Crear un simulador independiente por componente.
- Duplicar temporizadores.
- Generar fuentes inconsistentes.
- Acoplar las tarjetas del dashboard a una implementación concreta.

Los componentes reciben los datos mediante el contexto y no administran el ciclo de vida del adaptador.

## 6. Evolución arquitectónica prevista

### V1 — Frontend

- React y TypeScript.
- Datos simulados.
- Adaptadores locales.
- Dashboard.
- Estado compartido mediante proveedores.

### V2 — Backend

- API REST.
- Persistencia.
- Autenticación y autorización.
- Servicios de aplicación.
- Adaptadores de comunicación.
- WebSockets para actualizaciones en tiempo real.

### V3 — Cliente móvil

- React Native y Expo.
- Consumo de la misma API.
- Reutilización de contratos y lógica independiente de la interfaz.

### V4 — IoT

- Dispositivos ESP32 y STM32.
- Sensores y actuadores.
- MQTT como posible transporte entre dispositivos y backend.
- Procesamiento y validación de mediciones.
- Distribución de eventos hacia los clientes.

## 7. Límites actuales

La arquitectura describe tanto las decisiones implementadas como la dirección prevista.

Actualmente no existen:

- Backend.
- Base de datos.
- Autenticación.
- Persistencia de telemetría.
- Dispositivos físicos conectados.
- Comunicación MQTT.
- Aplicación móvil.

Estas capacidades se incorporarán progresivamente y deberán respetar los contratos y límites arquitectónicos establecidos.
