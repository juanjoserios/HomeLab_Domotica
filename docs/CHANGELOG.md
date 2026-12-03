# HomeLab — Changelog

Registro histórico de cambios, funcionalidades y evoluciones arquitectónicas del proyecto HomeLab.

El formato sigue una estructura basada en versiones, agrupando las modificaciones por funcionalidades, arquitectura, testing y documentación.

---

# [1.1.0] — Frontend con control de dispositivos

**Estado:** Implementado y validado.

Esta versión amplía la arquitectura inicial de HomeLab incorporando un sistema de control simulado de dispositivos, persistencia temporal en memoria, integración con React y una estrategia de testing automatizado.

## Nuevas funcionalidades

### Control de dispositivos

- Incorporación de un modelo de dominio específico para dispositivos.
- Definición de categorías y estados de conexión.
- Incorporación de capacidades `POWER_SWITCH` y `BRIGHTNESS`.
- Incorporación de comandos tipados `SET_POWER_STATE` y `SET_BRIGHTNESS`.
- Implementación del caso de uso `setDevicePowerState`.
- Validación de disponibilidad y capacidades antes de ejecutar órdenes.
- Actualización del estado conocido solamente ante comandos confirmados.
- Validación de correspondencia entre las respuestas del adaptador y los comandos emitidos.

### Dashboard interactivo

- Integración de dispositivos mediante `DeviceProvider`.
- Incorporación de `DeviceContext` y `useDevices`.
- Creación del componente reutilizable `DeviceCard`.
- Controles interactivos de encendido y apagado.
- Indicadores de estado de conexión.
- Protección contra órdenes repetidas durante operaciones pendientes.
- Actualización del contador de dispositivos activos.
- Separación de los metadatos visuales respecto del modelo de dominio.

### Repositorio de dispositivos

- Incorporación del contrato `DeviceRepository`.
- Implementación de `InMemoryDeviceRepository`.
- Consulta individual mediante `findById`.
- Consulta completa mediante `findAll`.
- Actualización mediante `save`.
- Protección del estado almacenado mediante copias independientes.
- Definición de cuatro dispositivos iniciales.

### Telemetría y métricas

- Implementación del cálculo dinámico de métricas del hogar.
- Filtrado de mediciones según su calidad.
- Cálculo de temperatura y humedad promedio.
- Conversión de potencia de W a kW.
- Corrección de las variaciones simuladas de temperatura, humedad y potencia.
- Aislamiento de las mediciones entregadas a los suscriptores para proteger el estado interno del simulador.
- Cálculo del contador de dispositivos encendidos a partir del modelo de dominio.

## Arquitectura

- Incorporación de `Device`, `DeviceCapability` y `DeviceCommand`.
- Incorporación del puerto `DeviceControl`.
- Incorporación del puerto `DeviceRepository`.
- Incorporación de `SimulatedDeviceControlAdapter`.
- Incorporación de `InMemoryDeviceRepository`.
- Separación entre ejecución de órdenes y actualización del estado conocido.
- Integración de los proveedores de telemetría y dispositivos en la composición principal de React.
- Separación entre datos de dominio y metadatos de presentación.
- Configuración de dependencias mediante proveedores y funciones de inyección.

## Testing y calidad

- Incorporación de Vitest.
- Incorporación de React Testing Library.
- Incorporación de DOM Testing Library.
- Incorporación de Jest DOM.
- Incorporación de jsdom.
- Configuración compartida de testing.
- Incorporación de pruebas para Application, Infrastructure y React.
- Total de 49 pruebas automatizadas aprobadas al cierre de la implementación.
- Build de producción aprobado.
- ESLint aprobado.
- Verificación funcional manual de los cuatro dispositivos simulados.

## Documentación

- Actualización de la documentación principal.
- Documentación de arquitectura Frontend v1.1.
- Documentación del subsistema de control de dispositivos.
- Documentación de testing.
- Registro de decisiones arquitectónicas.
- Conservación de la documentación original de V1 en `docs/archive/v1/`.

## Limitaciones conocidas

- No existe backend.
- No existe persistencia duradera.
- Los dispositivos utilizan datos iniciales simulados.
- Las órdenes reciben confirmaciones simuladas.
- No existe comunicación MQTT.
- No hay dispositivos físicos conectados.
- No existe autenticación ni autorización.
- La capacidad `BRIGHTNESS` está modelada, pero no tiene controles funcionales.
- No existe sincronización entre múltiples clientes.

---

# [V1 inicial] — Frontend inicial y telemetría simulada

**Estado:** Versión inicial del frontend.

Esta versión estableció las bases de la aplicación web y la arquitectura inicial de telemetría.

## Funcionalidades

- Creación del dashboard principal.
- Visualización de ambientes domésticos.
- Tarjetas informativas de dispositivos.
- Resumen general del hogar.
- Visualización de temperatura y humedad.
- Visualización de potencia eléctrica.

## Arquitectura

- Incorporación de React y TypeScript.
- Configuración de Vite.
- Organización modular por capas.
- Incorporación del modelo `Measurement`.
- Definición del contrato `TelemetrySource`.
- Implementación de `SimulatedTelemetryAdapter`.
- Incorporación de `TelemetryContext`.
- Implementación de `TelemetryProvider`.
- Incorporación del hook `useTelemetry`.
- Gestión compartida de las suscripciones de telemetría.
- Incorporación de estilos globales y variables CSS.

## Simulación

- Generación de mediciones ambientales.
- Generación de mediciones de potencia.
- Actualización periódica de datos.
- Distribución compartida de mediciones.
- Gestión del ciclo de vida de los suscriptores.

## Limitaciones

- No existía control interactivo de dispositivos.
- Las métricas generales no tenían cálculo dinámico completo.
- No existía backend.
- No existía persistencia.
- No existía integración física con sensores o actuadores.

---

## Versionado futuro

Las próximas versiones deberán documentar:

- Nuevas funcionalidades.
- Cambios en modelos y contratos.
- Modificaciones arquitectónicas.
- Mejoras de infraestructura.
- Incorporación de pruebas.
- Limitaciones conocidas.
- Cambios incompatibles cuando corresponda.

Las funcionalidades previstas no deben registrarse como implementadas hasta que estén desarrolladas y verificadas.

---

**Proyecto:** HomeLab Smart Home

**Versión documentada:** 1.1.0
