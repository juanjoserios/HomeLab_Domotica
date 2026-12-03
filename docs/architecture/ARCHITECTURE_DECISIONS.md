# HomeLab — Architecture Decision Records

**Versión de referencia:** Frontend 1.1.0

**Estado:** Decisiones arquitectónicas registradas

---

## Introducción

Este documento registra las principales decisiones arquitectónicas tomadas durante el desarrollo de HomeLab.

Cada decisión describe el contexto, la solución elegida, sus fundamentos y sus consecuencias.

Las decisiones pueden evolucionar cuando aparezcan nuevos requisitos, pero sus modificaciones deberán estar justificadas técnicamente.

Los registros históricos de la primera versión se conservan en:

`docs/archive/v1/architecture/`

Este documento contiene las decisiones vigentes y las incorporaciones realizadas durante Frontend v1.1.

---

# ADR-001 — React y TypeScript para el frontend

**Estado:** Aceptada.

## Contexto

HomeLab necesita una interfaz web modular, mantenible y preparada para evolucionar hacia una plataforma más amplia.

## Decisión

Utilizar React con TypeScript y Vite.

## Motivos

- Componentización de la interfaz.
- Tipado estático.
- Ecosistema amplio.
- Desarrollo incremental.
- Integración con herramientas modernas.

## Consecuencias

- La interfaz se construye mediante componentes React.
- Los contratos y modelos se expresan mediante TypeScript.
- Vite gestiona el desarrollo y la compilación.

---

# ADR-002 — Arquitectura modular por capas

**Estado:** Aceptada.

## Contexto

La plataforma deberá integrar interfaces, reglas de negocio, servicios, almacenamiento y dispositivos físicos.

Una arquitectura fuertemente acoplada dificultaría la evolución y sustitución de componentes.

## Decisión

Organizar el frontend en las siguientes capas:

- Domain.
- Application.
- Infrastructure.
- Features.
- App.
- Shared.

## Motivos

- Separar responsabilidades.
- Reducir dependencias innecesarias.
- Facilitar las pruebas.
- Permitir sustituir implementaciones.
- Preparar la integración con backend e IoT.

## Consecuencias

Los componentes visuales no deben implementar reglas de negocio ni depender directamente de protocolos o mecanismos físicos de comunicación.

---

# ADR-003 — Contratos mediante puertos y adaptadores

**Estado:** Aceptada.

## Contexto

La aplicación necesita consumir mediciones y ejecutar operaciones sobre dispositivos sin depender de implementaciones técnicas concretas.

## Decisión

Definir contratos en Application e implementaciones intercambiables en Infrastructure.

Contratos actuales:

- `TelemetrySource`.
- `DeviceControl`.
- `DeviceRepository`.

Implementaciones actuales:

- `SimulatedTelemetryAdapter`.
- `SimulatedDeviceControlAdapter`.
- `InMemoryDeviceRepository`.

## Motivos

- Desacoplamiento.
- Sustitución de fuentes de datos.
- Independencia de la interfaz.
- Facilidad de testing.
- Preparación para integraciones externas.

## Consecuencias

Las nuevas implementaciones deberán respetar los contratos existentes o introducir nuevos contratos cuando corresponda.

---

# ADR-004 — Proveedor compartido de telemetría

**Estado:** Aceptada.

## Contexto

Varios componentes necesitan acceder a las mismas mediciones.

Crear una fuente independiente por componente produciría temporizadores y estados duplicados.

## Decisión

Utilizar una única instancia compartida del adaptador y distribuir sus mediciones mediante React Context y `TelemetryProvider`.

## Motivos

- Fuente coherente de datos.
- Menos recursos duplicados.
- Suscripciones independientes.
- Centralización del ciclo de vida.

## Consecuencias

Los componentes acceden a las mediciones mediante `useTelemetry`.

El proveedor administra la suscripción y su cancelación.

---

# ADR-005 — Simulación antes de integración física

**Estado:** Aceptada.

## Contexto

El desarrollo inicial no dispone todavía de backend ni de dispositivos físicos integrados.

Esperar toda la infraestructura retrasaría la construcción y validación de la interfaz.

## Decisión

Utilizar adaptadores simulados para desarrollar y validar el frontend.

Esta decisión se aplica tanto a telemetría como al control de dispositivos.

## Motivos

- Desarrollo independiente del hardware.
- Validación temprana de contratos.
- Pruebas aisladas.
- Construcción anticipada de la interfaz.
- Reducción de dependencias externas durante el desarrollo.

## Consecuencias

Los datos simulados no representan mediciones físicas reales.

Las confirmaciones del adaptador de control tampoco representan verificaciones físicas de los actuadores.

Las implementaciones simuladas deberán poder reemplazarse sin modificar las reglas de negocio ni acoplar la interfaz a la infraestructura.

---

# ADR-006 — Separación entre cliente web y dispositivos físicos

**Estado:** Aceptada.

## Contexto

Los sensores y actuadores físicos requieren protocolos, validación, control de acceso y gestión de comunicaciones.

No resulta conveniente que el navegador se comunique directamente con cada dispositivo como arquitectura principal.

## Decisión

Utilizar el backend como intermediario entre los dispositivos físicos y los clientes.

MQTT es una alternativa prevista para la comunicación IoT.

## Motivos

- Centralizar la validación.
- Controlar el acceso.
- Desacoplar los dispositivos de los clientes.
- Facilitar persistencia y procesamiento.
- Permitir múltiples clientes.

## Consecuencias

La integración física deberá contemplar un backend responsable de recibir, procesar y distribuir las comunicaciones.

Esta decisión define la dirección arquitectónica prevista, no una implementación existente en v1.1.

---

# ADR-007 — Separación entre dominio y presentación

**Estado:** Aceptada.

## Contexto

Los modelos del negocio no deben depender de la biblioteca utilizada para representar la interfaz.

## Decisión

Mantener los modelos de dominio independientes de React.

Los metadatos de presentación, como iconos y etiquetas, permanecen en las funcionalidades visuales.

## Motivos

- Reutilización.
- Independencia tecnológica.
- Facilidad de pruebas.
- Preparación para clientes web y móviles.
- Evitar que los modelos de negocio incorporen detalles visuales.

## Consecuencias

Los modelos y reglas de negocio deben permanecer fuera de los componentes visuales.

Los componentes reciben datos y operaciones mediante propiedades y contextos.

---

# ADR-008 — Evolución incremental por versiones

**Estado:** Aceptada.

## Contexto

HomeLab tiene objetivos que abarcan frontend, backend, dispositivos físicos y aplicaciones móviles.

Implementar todos los componentes simultáneamente aumentaría la complejidad y dificultaría la validación.

## Decisión

Desarrollar el sistema progresivamente mediante versiones funcionales.

## Motivos

- Reducir riesgos.
- Validar cada etapa.
- Mantener entregables verificables.
- Evitar complejidad prematura.
- Preservar la arquitectura existente.

## Consecuencias

Cada versión deberá documentar sus capacidades reales, limitaciones y objetivos futuros.

---

# ADR-009 — Modelo de dominio independiente para dispositivos

**Estado:** Aceptada en v1.1.

## Contexto

La primera versión utilizaba un modelo simplificado de dispositivos dentro de los datos del dashboard.

Ese modelo no era suficiente para representar capacidades, estados de conexión y órdenes de control.

## Decisión

Crear modelos específicos en `src/domain/devices/`:

- `Device`.
- `DeviceCapability`.
- `DeviceCommand`.

## Motivos

- Representar los dispositivos mediante conceptos de negocio.
- Diferenciar conexión y encendido.
- Identificar capacidades disponibles.
- Tipar las órdenes.
- Evitar que el dominio dependa de la presentación.

## Consecuencias

El modelo de dispositivo se convierte en la referencia principal para las operaciones de control.

Los iconos y etiquetas visuales permanecen separados del dominio.

La categoría de un dispositivo no implica automáticamente que todas sus capacidades estén implementadas.

---

# ADR-010 — Capacidades explícitas por dispositivo

**Estado:** Aceptada en v1.1.

## Contexto

Los dispositivos domésticos tienen funcionalidades diferentes.

Una lámpara, un enchufe y un equipo de climatización no necesariamente admiten las mismas operaciones.

## Decisión

Representar las funcionalidades mediante capacidades tipadas.

Capacidades definidas:

- `POWER_SWITCH`.
- `BRIGHTNESS`.

## Motivos

- Evitar asumir funcionalidades inexistentes.
- Validar órdenes según las capacidades disponibles.
- Permitir incorporar nuevas capacidades.
- Separar categorías de dispositivos y funcionalidades.

## Consecuencias

El caso de uso de encendido y apagado verifica la existencia de `POWER_SWITCH`.

La capacidad `BRIGHTNESS` está definida en el dominio, pero su control funcional queda pendiente de una etapa posterior.

---

# ADR-011 — Contrato independiente para el control de dispositivos

**Estado:** Aceptada en v1.1.

## Contexto

El dashboard necesita enviar órdenes sin conocer el mecanismo técnico de ejecución.

## Decisión

Definir `DeviceControl` en Application.

La infraestructura proporciona actualmente `SimulatedDeviceControlAdapter`.

## Motivos

- Separar intención y ejecución.
- Evitar acoplamiento con protocolos.
- Permitir reemplazar la simulación.
- Facilitar pruebas mediante dobles de prueba.
- Preparar la integración futura con backend y dispositivos físicos.

## Consecuencias

El caso de uso depende del contrato `DeviceControl`, no de una clase concreta de infraestructura.

La implementación actual confirma automáticamente las órdenes y no realiza comunicación física.

---

# ADR-012 — Separación entre ejecución y persistencia del estado

**Estado:** Aceptada en v1.1.

## Contexto

Enviar una orden no implica necesariamente que el dispositivo haya ejecutado la acción.

Actualizar anticipadamente el estado visual podría presentar información incorrecta.

## Decisión

Actualizar el estado del dispositivo únicamente cuando el caso de uso recibe un comando con estado `CONFIRMED`.

La actualización se persiste mediante `DeviceRepository`.

## Motivos

- Evitar estados visuales no confirmados.
- Separar comandos y estado conocido.
- Preparar la futura integración asíncrona.
- Mantener reglas independientes de la interfaz.

## Consecuencias

Los estados no confirmados no modifican el dispositivo almacenado.

La confirmación de v1.1 es simulada y no representa una confirmación física independiente.

La integración futura deberá contemplar respuestas y eventos reales de los dispositivos.

---

# ADR-013 — Repositorio intercambiable de dispositivos

**Estado:** Aceptada en v1.1.

## Contexto

La aplicación necesita consultar y actualizar dispositivos sin depender de un mecanismo de almacenamiento específico.

## Decisión

Definir `DeviceRepository` como contrato de Application e implementar `InMemoryDeviceRepository` en Infrastructure.

El contrato contempla:

- `findAll()`.
- `findById(deviceId)`.
- `save(device)`.

## Motivos

- Centralizar el acceso al estado.
- Mantener las operaciones independientes del almacenamiento.
- Facilitar pruebas.
- Preparar una implementación con base de datos.

## Consecuencias

La implementación actual utiliza un `Map` en memoria.

Devuelve copias independientes de los dispositivos al consultar y guardar información.

No existe persistencia duradera entre recargas de la aplicación.

---

# ADR-014 — Estado compartido mediante DeviceProvider

**Estado:** Aceptada en v1.1.

## Contexto

Varios componentes necesitan consultar los dispositivos y reflejar sus actualizaciones.

Crear repositorios independientes por componente produciría estados inconsistentes.

## Decisión

Utilizar `DeviceProvider`, `DeviceContext` y `useDevices` para distribuir el estado y las operaciones.

El proveedor comparte una instancia del repositorio y otra del adaptador de control dentro de su ciclo de vida.

## Motivos

- Estado compartido.
- Centralización de dependencias.
- Actualizaciones coherentes.
- Separación entre presentación e infraestructura.
- Facilidad de integración con nuevas funcionalidades.

## Consecuencias

Los componentes acceden a los dispositivos mediante `useDevices`.

`DeviceCard` no conoce el repositorio ni el adaptador.

`DashboardPage` consume el estado compartido y representa los dispositivos registrados.

---

# ADR-015 — Componentes visuales independientes del dominio

**Estado:** Aceptada en v1.1.

## Contexto

La presentación necesita iconos, categorías visibles, nombres de ambientes y controles específicos.

Estos elementos no forman parte de las reglas de negocio.

## Decisión

Separar los datos visuales en las funcionalidades de presentación.

El dashboard utiliza metadatos de `dashboard.data.ts` y el componente reutilizable `DeviceCard`.

## Motivos

- Mantener limpio el dominio.
- Facilitar modificaciones de interfaz.
- Reutilizar tarjetas.
- Permitir diferentes representaciones de un mismo dispositivo.

## Consecuencias

El componente recibe el dispositivo y la función de control mediante propiedades.

La interacción visual se mantiene separada de la ejecución de las órdenes.

---

# ADR-016 — Testing automatizado por capas

**Estado:** Aceptada en v1.1.

## Contexto

La aplicación necesita verificar las reglas de negocio, los adaptadores y la integración de React sin depender de hardware o servicios externos.

## Decisión

Incorporar:

- Vitest.
- React Testing Library.
- DOM Testing Library.
- Jest DOM.
- jsdom.

Las pruebas se ubican junto a las implementaciones correspondientes.

## Motivos

- Detección temprana de errores.
- Validación de contratos.
- Prevención de regresiones.
- Pruebas de componentes React.
- Independencia de servicios externos.
- Mayor mantenibilidad.

## Consecuencias

La versión 1.1 cuenta con 49 pruebas automatizadas aprobadas.

El proyecto incorpora tres controles antes de cerrar etapas:

- `npm test`.
- `npm run build`.
- `npm run lint`.

La cantidad de pruebas no representa por sí misma un porcentaje de cobertura de código.

---

# ADR-017 — Configuración de dependencias en el punto de composición

**Estado:** Aceptada en v1.1.

## Contexto

Los casos de uso necesitan servicios técnicos, como repositorios y adaptadores, pero no deben instanciarlos directamente.

## Decisión

Construir e inyectar las dependencias desde los proveedores y puntos de composición de la aplicación.

## Motivos

- Separar construcción y ejecución.
- Reducir acoplamiento.
- Facilitar pruebas.
- Permitir sustituir implementaciones.
- Mantener explícitas las dependencias.

## Consecuencias

`DeviceProvider` construye las instancias necesarias y las entrega al caso de uso.

Los identificadores y marcas temporales utilizados por `setDevicePowerState` también se proporcionan mediante funciones inyectadas.

---

# ADR-018 — Evolución hacia backend e infraestructura IoT

**Estado:** Aceptada como dirección futura.

## Contexto

HomeLab deberá evolucionar desde una aplicación frontend simulada hacia una plataforma capaz de gestionar dispositivos físicos y múltiples clientes.

## Decisión

Mantener el frontend desacoplado de los protocolos físicos y utilizar un backend como intermediario de las comunicaciones.

Las tecnologías y mecanismos concretos se evaluarán en las etapas correspondientes.

## Motivos

- Centralizar la seguridad.
- Gestionar identidades y permisos.
- Persistir información.
- Procesar eventos.
- Administrar comunicaciones.
- Soportar múltiples clientes.
- Separar el ciclo de vida físico de los dispositivos del navegador.

## Consecuencias

Las futuras versiones podrán incorporar:

- API REST.
- PostgreSQL u otro sistema de persistencia seleccionado.
- WebSockets.
- MQTT.
- ESP32 y STM32.
- Procesamiento de eventos.
- Confirmaciones físicas y telemetría real.

Estos elementos son objetivos futuros y no funcionalidades implementadas en Frontend v1.1.

---

## Mantenimiento de las decisiones

Las decisiones arquitectónicas deben actualizarse cuando cambien los requisitos o las responsabilidades de los componentes.

Toda modificación relevante deberá incluir:

1. Contexto del problema.
2. Decisión adoptada.
3. Justificación técnica.
4. Consecuencias.
5. Alternativas consideradas cuando corresponda.

Las decisiones históricas no deben eliminarse simplemente porque evolucionó la implementación. Su contexto se conserva para comprender la evolución del proyecto.

---

**Documento de referencia:** HomeLab Frontend v1.1.0.
