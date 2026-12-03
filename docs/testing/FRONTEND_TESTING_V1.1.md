# HomeLab — Testing Frontend v1.1

**Versión:** 1.1.0

**Framework de pruebas:** Vitest 5

**Entorno de componentes:** jsdom

**Estado:** 49 pruebas aprobadas

---

## 1. Propósito

HomeLab incorpora una estrategia de testing automatizado para verificar el comportamiento de las reglas de negocio, los adaptadores de infraestructura y los componentes de presentación.

El objetivo es detectar errores durante el desarrollo y asegurar que las modificaciones de una capa no produzcan regresiones en otras partes del sistema.

La estrategia de testing contempla:

- Pruebas unitarias.
- Pruebas de integración.
- Pruebas de componentes React.
- Validación de tipos mediante TypeScript.
- Análisis estático mediante ESLint.
- Compilación de producción.

## 2. Herramientas utilizadas

### Entorno de ejecución validado

| Herramienta | Versión validada |
|---|---|
| Node.js | 26.13.1 |
| npm | 11.20.0 |
| Vitest | 5.1.2 |
| Vite | 8.4.0 |

Estas versiones corresponden al entorno local utilizado para validar Frontend v1.1.


| Herramienta | Responsabilidad |
|---|---|
| Vitest | Ejecución de pruebas automatizadas |
| React Testing Library | Renderizado y prueba de componentes React |
| DOM Testing Library | Consultas e interacciones con el DOM |
| Jest DOM | Matchers adicionales para elementos HTML |
| jsdom | Entorno DOM simulado |
| TypeScript | Verificación estática de tipos |
| ESLint | Análisis estático del código |
| Vite | Compilación y entorno de desarrollo |

Las dependencias de testing se encuentran instaladas como dependencias de desarrollo.

## 3. Configuración del entorno

### 3.1 Vitest

La configuración se encuentra en `vite.config.ts`.

Vitest utiliza la configuración de Vite y carga un archivo de inicialización compartido mediante `setupFiles`.

Archivo: `src/test/setup.ts`.

Su responsabilidad es registrar los matchers de Jest DOM para utilizarlos con Vitest.

### 3.2 Entorno jsdom

Las pruebas que requieren un entorno de navegador simulado declaran el entorno `jsdom` mediante la directiva `@vitest-environment jsdom`.

De esta manera, los tests que solamente verifican funciones, reglas de negocio o adaptadores no necesitan ejecutar un entorno DOM.

### 3.3 Scripts disponibles

Los comandos se encuentran definidos en `package.json`.

| Comando | Función |
|---|---|
| `npm test` | Ejecutar todas las pruebas una vez |
| `npm run test:watch` | Ejecutar pruebas en modo observación |
| `npm run build` | Verificar TypeScript y compilar producción |
| `npm run lint` | Ejecutar ESLint |

## 4. Organización de las pruebas

Los archivos de pruebas se mantienen próximos a los módulos que verifican.

Esto facilita localizar los tests correspondientes a cada funcionalidad y mantener la relación entre implementación y validación.

Estructura actual:

- `src/application/use-cases/calculateDashboardMetrics.test.ts`
- `src/application/use-cases/setDevicePowerState.test.ts`
- `src/infrastructure/telemetry/SimulatedTelemetryAdapter.test.ts`
- `src/infrastructure/devices/SimulatedDeviceControlAdapter.test.ts`
- `src/infrastructure/devices/InMemoryDeviceRepository.test.ts`
- `src/app/providers/TelemetryProvider.test.tsx`
- `src/app/providers/DeviceProvider.test.tsx`
- `src/features/devices/DeviceCard.test.tsx`

## 5. Cobertura funcional implementada

La versión 1.1 contiene ocho suites y 49 pruebas automatizadas.

| Suite | Cantidad |
|---|---:|
| calculateDashboardMetrics | 8 |
| SimulatedTelemetryAdapter | 5 |
| TelemetryProvider | 5 |
| setDevicePowerState | 8 |
| SimulatedDeviceControlAdapter | 4 |
| InMemoryDeviceRepository | 7 |
| DeviceProvider | 5 |
| DeviceCard | 7 |
| **Total** | **49** |

Estos valores corresponden a la cantidad de pruebas implementadas y ejecutadas correctamente. No representan un porcentaje de cobertura de líneas o ramas de código.

## 6. Pruebas de Application

### 6.1 calculateDashboardMetrics

Ubicación: `src/application/use-cases/calculateDashboardMetrics.test.ts`.

Verifica:

- Filtrado de mediciones según su calidad.
- Exclusión de mediciones `SUSPECT` e `INVALID`.
- Cálculo de promedios.
- Manejo de valores decimales.
- Conversión de potencia eléctrica de W a kW.
- Ausencia total de mediciones.
- Ausencia de categorías de medición.
- Conservación de valores cero.

### 6.2 setDevicePowerState

Ubicación: `src/application/use-cases/setDevicePowerState.test.ts`.

Verifica:

- Envío de órdenes `ON`.
- Envío de órdenes `OFF`.
- Recuperación del dispositivo desde el repositorio.
- Rechazo de dispositivos inexistentes.
- Rechazo de dispositivos desconectados.
- Rechazo de dispositivos sin capacidad `POWER_SWITCH`.
- Rechazo de respuestas del adaptador que no corresponden al comando solicitado.
- Persistencia únicamente ante una respuesta `CONFIRMED`.
- Ausencia de persistencia cuando la orden no está confirmada.
- Propagación de errores del adaptador.

## 7. Pruebas de Infrastructure

### 7.1 SimulatedTelemetryAdapter

Ubicación: `src/infrastructure/telemetry/SimulatedTelemetryAdapter.test.ts`.

Verifica:

- Entrega de las mediciones iniciales.
- Distribución de actualizaciones a varios suscriptores.
- Uso de un único temporizador compartido.
- Desconexión independiente de suscriptores.
- Detención del generador cuando no quedan suscriptores.
- Reinicio del generador.
- Actualización de temperatura, humedad y potencia.
- Actualización de marcas temporales.
- Aislamiento de las mediciones internas frente a modificaciones realizadas por suscriptores.

Se utilizan temporizadores controlados de Vitest para verificar ciclos de actualización sin depender de esperas reales.

### 7.2 SimulatedDeviceControlAdapter

Ubicación: `src/infrastructure/devices/SimulatedDeviceControlAdapter.test.ts`.

Verifica:

- Confirmación de comandos.
- Conservación de los datos originales.
- Inmutabilidad del comando recibido.
- Conservación de comandos de regulación de intensidad.
- Generación de fechas válidas cuando no se inyecta un reloj.

### 7.3 InMemoryDeviceRepository

Ubicación: `src/infrastructure/devices/InMemoryDeviceRepository.test.ts`.

Verifica:

- Recuperación de dispositivos existentes.
- Consulta completa mediante `findAll()`.
- Resultado vacío cuando no hay dispositivos.
- Resultado `null` para identificadores inexistentes.
- Persistencia de estados actualizados.
- Incorporación de dispositivos nuevos.
- Protección del estado interno contra modificaciones externas.

## 8. Pruebas de React

### 8.1 TelemetryProvider

Ubicación: `src/app/providers/TelemetryProvider.test.tsx`.

Verifica:

- Suscripción al adaptador.
- Distribución de mediciones a varios consumidores.
- Actualización de mediciones existentes.
- Ausencia de duplicaciones.
- Cancelación de la suscripción al desmontarse.
- Protección del hook cuando se utiliza fuera del Provider.

La integración utiliza un adaptador simulado mediante mocks para controlar los eventos de telemetría.

### 8.2 DeviceProvider

Ubicación: `src/app/providers/DeviceProvider.test.tsx`.

Verifica:

- Carga de los dispositivos iniciales.
- Ejecución de órdenes de control.
- Actualización del estado después de una confirmación.
- Distribución de cambios a varios consumidores.
- Exposición de errores.
- Protección del hook cuando se utiliza fuera del Provider.

### 8.3 DeviceCard

Ubicación: `src/features/devices/DeviceCard.test.tsx`.

Verifica:

- Presentación del estado del dispositivo.
- Presentación del estado de conexión.
- Solicitud de apagado.
- Solicitud de encendido.
- Deshabilitación de controles cuando el equipo está desconectado.
- Ausencia de controles cuando no existe `POWER_SWITCH`.
- Prevención de órdenes repetidas durante una operación pendiente.
- Recuperación del control ante errores.

## 9. Estrategia de aislamiento

Las pruebas utilizan dobles de prueba y dependencias controladas cuando resulta necesario.

Se busca evitar que una suite dependa de:

- Una base de datos externa.
- Hardware físico.
- Servicios de red.
- El estado de otra prueba.
- Tiempos de espera reales innecesarios.

Los identificadores y las fechas pueden inyectarse desde los tests para obtener resultados deterministas.

Las pruebas de integración utilizan los proveedores y adaptadores simulados para comprobar las interacciones entre componentes.

## 10. Verificación de calidad

El proyecto utiliza tres controles principales antes de cerrar una etapa de desarrollo.

### Testing

Comando: `npm test`.

Resultado validado en v1.1: 49 pruebas aprobadas.

### Build

Comando: `npm run build`.

Ejecuta:

1. Verificación de TypeScript mediante `tsc -b`.
2. Compilación de producción mediante Vite.

### Lint

Comando: `npm run lint`.

Ejecuta ESLint sobre el proyecto.

Los tres controles deben finalizar correctamente antes de preparar un release.

## 11. Limitaciones actuales

La versión 1.1 no incorpora todavía:

- Medición formal de cobertura de líneas y ramas.
- Pruebas end-to-end con navegador real.
- Pruebas de integración con backend.
- Pruebas de comunicación MQTT.
- Pruebas con dispositivos físicos.
- Pruebas de carga.
- Pruebas multiusuario.
- Pruebas de persistencia en base de datos.

Estas capacidades se incorporarán a medida que evolucione la infraestructura.

## 12. Criterios de aceptación

Para considerar aprobada una etapa de desarrollo:

1. Las pruebas correspondientes deben ejecutarse correctamente.
2. TypeScript debe compilar sin errores.
3. Vite debe generar la versión de producción.
4. ESLint no debe informar errores.
5. Las funcionalidades visuales deben verificarse manualmente.
6. La documentación debe reflejar la implementación real.

## 13. Estado de testing en v1.1

Al cierre de la implementación de controles interactivos:

- 8 archivos de pruebas.
- 49 pruebas aprobadas.
- Build de producción correcto.
- ESLint correcto.
- Verificación manual del funcionamiento de los cuatro dispositivos simulados.

El resultado constituye la base de calidad automatizada del frontend v1.1.

---

**Estado:** Testing automatizado implementado y validado.
