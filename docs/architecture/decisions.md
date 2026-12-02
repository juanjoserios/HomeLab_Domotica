
# Decisiones arquitectónicas — HomeLab

Este documento registra las principales decisiones técnicas y arquitectónicas tomadas durante el desarrollo de HomeLab.

Las decisiones pueden evolucionar cuando aparezcan nuevos requisitos, pero sus modificaciones deben tener una justificación técnica.

## ADR-001 — React y TypeScript para el frontend

**Estado:** Aceptada.

### Contexto

HomeLab necesita una interfaz web modular, mantenible y preparada para evolucionar hacia una plataforma más amplia.

### Decisión

Utilizar React con TypeScript y Vite.

### Motivos

- Componentización de la interfaz.
- Tipado estático.
- Ecosistema amplio.
- Desarrollo incremental.
- Integración con herramientas modernas.

### Consecuencias

- La interfaz se construye mediante componentes React.
- Los contratos y modelos se expresan mediante TypeScript.
- Vite gestiona el entorno de desarrollo y la compilación.

---

## ADR-002 — Arquitectura modular por capas

**Estado:** Aceptada.

### Contexto

La plataforma deberá integrar interfaces, reglas de negocio, servicios, bases de datos y dispositivos físicos.

Una arquitectura fuertemente acoplada dificultaría la evolución y sustitución de componentes.

### Decisión

Organizar el frontend en capas:

- Domain.
- Application.
- Infrastructure.
- Features.
- App.
- Shared.

### Motivos

- Separar responsabilidades.
- Reducir dependencias innecesarias.
- Facilitar pruebas.
- Permitir sustituir implementaciones.
- Preparar la integración con backend e IoT.

### Consecuencias

Los componentes visuales no deben depender directamente de protocolos, sensores o implementaciones de infraestructura.

---

## ADR-003 — Contratos mediante puertos y adaptadores

**Estado:** Aceptada.

### Contexto

La aplicación necesita consumir mediciones provenientes de distintas fuentes a lo largo de su evolución.

No conviene que el dashboard dependa de una implementación concreta.

### Decisión

Definir contratos en Application e implementaciones intercambiables en Infrastructure.

El primer ejemplo es `TelemetrySource`, implementado por `SimulatedTelemetryAdapter`.

### Motivos

- Desacoplamiento.
- Sustitución de fuentes de datos.
- Independencia de la interfaz.
- Preparación para integración con servicios externos.

### Consecuencias

Las nuevas fuentes de telemetría deberán implementar el contrato correspondiente.

---

## ADR-004 — Proveedor compartido de telemetría

**Estado:** Aceptada.

### Contexto

Varios componentes pueden necesitar acceder a las mismas mediciones.

Crear una fuente independiente por componente produciría temporizadores y estados duplicados.

### Decisión

Utilizar una única instancia compartida del adaptador y distribuir sus mediciones mediante React Context y `TelemetryProvider`.

### Motivos

- Una fuente coherente de datos.
- Menos recursos duplicados.
- Suscripciones independientes.
- Centralización de la integración.

### Consecuencias

Los componentes acceden a las mediciones mediante `useTelemetry`.

El ciclo de vida del proveedor administra la suscripción a la fuente.

---

## ADR-005 — Simulación antes de integración física

**Estado:** Aceptada.

### Contexto

El desarrollo inicial no dispone todavía de un backend ni de dispositivos físicos integrados.

Esperar a disponer de toda la infraestructura retrasaría la construcción y validación de la interfaz.

### Decisión

Desarrollar V1 con un adaptador de telemetría simulada.

### Motivos

- Permitir desarrollo independiente del hardware.
- Validar los contratos.
- Probar la distribución de mediciones.
- Construir la interfaz anticipadamente.

### Consecuencias

Los datos simulados no representan mediciones físicas reales.

La simulación deberá poder reemplazarse sin modificar el dominio ni los componentes consumidores.

---

## ADR-006 — Separación entre cliente web y dispositivos físicos

**Estado:** Aceptada.

### Contexto

Los sensores y actuadores físicos requieren protocolos, validación, control de acceso y gestión de comunicaciones.

No resulta conveniente que el navegador se comunique directamente con cada dispositivo como arquitectura principal.

### Decisión

Utilizar el backend como intermediario entre los dispositivos físicos y los clientes.

MQTT es una alternativa prevista para la comunicación IoT.

### Motivos

- Centralizar la validación.
- Controlar el acceso.
- Desacoplar los dispositivos de los clientes.
- Facilitar persistencia y procesamiento.
- Permitir múltiples clientes.

### Consecuencias

La integración física deberá contemplar un backend responsable de recibir y procesar las comunicaciones.

Esta decisión define la dirección arquitectónica prevista, no una implementación existente.

---

## ADR-007 — Separación entre dominio y presentación

**Estado:** Aceptada.

### Contexto

Los modelos del negocio no deben depender de la biblioteca utilizada para representar la interfaz.

### Decisión

Mantener los modelos de dominio independientes de React.

### Motivos

- Reutilización.
- Independencia tecnológica.
- Facilidad de pruebas.
- Preparación para clientes web y móviles.

### Consecuencias

Los modelos y reglas de negocio deben permanecer fuera de los componentes visuales.

---

## ADR-008 — Evolución incremental por versiones

**Estado:** Aceptada.

### Contexto

HomeLab tiene objetivos que abarcan frontend, backend, dispositivos físicos y aplicaciones móviles.

Intentar implementar todos los componentes simultáneamente aumentaría la complejidad y dificultaría la validación.

### Decisión

Dividir el desarrollo en cuatro etapas:

- V1: frontend y arquitectura inicial.
- V2: backend y persistencia.
- V3: aplicación móvil.
- V4: integración IoT física.

### Motivos

- Reducir riesgos.
- Validar cada etapa.
- Mantener entregables funcionales.
- Evitar complejidad prematura.

### Consecuencias

Cada versión deberá mantener compatibilidad con los contratos y decisiones arquitectónicas que continúen vigentes.
