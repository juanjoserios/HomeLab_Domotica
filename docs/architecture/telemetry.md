
# Subsistema de telemetría — HomeLab

## 1. Propósito

El subsistema de telemetría recibe, distribuye y expone mediciones provenientes de dispositivos y sensores del hogar.

Su diseño permite cambiar la fuente de datos sin modificar los componentes que consumen las mediciones.

En V1 se utiliza una fuente simulada. En futuras versiones se incorporarán fuentes conectadas al backend y dispositivos físicos.

## 2. Arquitectura del subsistema

Componentes actuales:

| Componente | Ubicación | Responsabilidad |
|---|---|---|
| Measurement | `src/domain/telemetry/Measurement.ts` | Modelo de una medición |
| TelemetrySource | `src/application/ports/TelemetrySource.ts` | Contrato de recepción |
| SimulatedTelemetryAdapter | `src/infrastructure/telemetry/SimulatedTelemetryAdapter.ts` | Generación simulada |
| TelemetryContext | `src/app/providers/TelemetryContext.ts` | Contexto compartido |
| TelemetryProvider | `src/app/providers/TelemetryProvider.tsx` | Suscripción y distribución |
| useTelemetry | `src/app/providers/useTelemetry.ts` | Acceso desde React |

## 3. Modelo Measurement

Una medición representa un dato capturado por un dispositivo o sensor en un momento determinado.

Propiedades:

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | string | Identificador de la medición |
| `homeId` | string | Hogar al que pertenece |
| `deviceId` | string | Dispositivo de origen |
| `capabilityId` | string | Capacidad que produjo el dato |
| `spaceIdAtMeasurement` | string | Ambiente asociado al momento de medición |
| `type` | MeasurementType | Tipo de medición |
| `value` | number | Valor medido |
| `unit` | string | Unidad |
| `measuredAt` | string | Momento de medición |
| `receivedAt` | string | Momento de recepción |
| `source` | MeasurementSource | Origen del dato |
| `quality` | MeasurementQuality | Calidad asignada |

### Tipos de medición

- `TEMPERATURE`
- `HUMIDITY`
- `POWER`
- `ILLUMINANCE`
- `MOTION`
- `AIR_QUALITY`
- `PRESENCE`

### Fuentes

- `SIMULATED`
- `PHYSICAL`

### Calidad

- `VALID`
- `SUSPECT`
- `INVALID`

La distinción entre `measuredAt` y `receivedAt` permite identificar demoras de transmisión y conservar el momento real de captura.

`spaceIdAtMeasurement` conserva el ambiente asociado a la medición, incluso si posteriormente cambia la ubicación lógica del dispositivo.

## 4. Contrato TelemetrySource

El contrato define una operación:

`subscribe(listener): unsubscribe`

El suscriptor recibe mediciones mediante una función callback.

La operación devuelve una función para cancelar esa suscripción.

El contrato no establece cómo se obtienen los datos, cómo se almacenan ni qué protocolo se utiliza.

Esto permite distintas implementaciones sin modificar los consumidores.

## 5. SimulatedTelemetryAdapter

Es la implementación actual de `TelemetrySource`.

Características:

- Genera nueve mediciones iniciales.
- Representa temperatura y humedad de cuatro ambientes.
- Representa la potencia eléctrica general del hogar.
- Emite los valores iniciales al suscribirse.
- Actualiza los valores cada cinco segundos.
- Genera variaciones controladas y pequeñas.
- Marca las mediciones como `SIMULATED` y `VALID`.

### Gestión del ciclo de vida

El adaptador mantiene un conjunto compartido de suscriptores.

Comportamiento:

1. El primer suscriptor inicia el generador.
2. Cada nuevo suscriptor recibe las mediciones actuales.
3. Las actualizaciones se distribuyen a los suscriptores activos.
4. Cada suscriptor puede cancelar su propia suscripción.
5. El generador se detiene cuando se desconecta el último suscriptor.

Esto evita temporizadores independientes y permite compartir una única fuente de datos.

## 6. Distribución en React

`TelemetryProvider` establece la conexión con la fuente de telemetría.

Mantiene el conjunto actual de mediciones en el estado de React.

Cuando recibe una medición:

- Busca si ya existe una medición con el mismo identificador.
- La incorpora si es nueva.
- La reemplaza si ya existe.

`useTelemetry` permite acceder a las mediciones desde los componentes descendientes del proveedor.

El proveedor se incorpora en `App.tsx`, por lo que el dashboard puede consumir telemetría sin conocer la implementación del adaptador.

## 7. Flujo de datos actual

```text
SimulatedTelemetryAdapter
          |
          | Measurement
          v
    TelemetrySource
          |
          | subscribe()
          v
   TelemetryProvider
          |
          | React Context
          v
      useTelemetry
          |
          v
    DashboardPage
          |
          v
  Visualización por ambiente
```

## 8. Evolución prevista

### Adaptador API

En V2 se incorporará una implementación que obtenga mediciones desde el backend.

Podrá combinar:

- REST para la carga inicial.
- WebSockets para actualizaciones en tiempo real.

El adaptador será responsable de transformar los datos recibidos al modelo interno de HomeLab.

### Integración física

En V4, los dispositivos físicos enviarán mediciones al backend.

Una arquitectura posible será:

```text
ESP32 / STM32
      |
      | MQTT
      v
   Backend
      |
      | Validación y procesamiento
      v
 Persistencia
      |
      | WebSockets
      v
  API / Clientes
```

La comunicación y validación de dispositivos físicos serán responsabilidad del backend, no de los componentes React.

## 9. Consideraciones pendientes

Antes de utilizar telemetría real deberán incorporarse:

- Validación de datos recibidos.
- Control de mediciones fuera de rango.
- Detección de datos obsoletos.
- Manejo de desconexiones.
- Persistencia histórica.
- Control de acceso por hogar.
- Gestión de errores y reconexiones.
- Sincronización temporal.
- Observabilidad del flujo de mediciones.

## 10. Estado

**Implementado en V1:** modelo, contrato, adaptador simulado, proveedor React y consumo desde el dashboard.

**Pendiente:** API real, persistencia, validación avanzada, comunicación física y telemetría histórica.
