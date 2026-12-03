# HomeLab — Subsistema de control de dispositivos v1.1

**Versión:** 1.1.0

**Estado:** Implementado con infraestructura simulada

---

## 1. Propósito

El subsistema de control permite ejecutar órdenes sobre dispositivos domésticos desde la interfaz de HomeLab.

Su diseño separa:

- La representación de los dispositivos.
- Las capacidades disponibles.
- Las órdenes solicitadas.
- Las reglas de negocio.
- La ejecución técnica de las órdenes.
- La persistencia del estado conocido.
- La presentación y distribución del estado en React.

El objetivo es permitir que el mecanismo de simulación actual pueda reemplazarse por una infraestructura real sin trasladar detalles de comunicación al dashboard.

## 2. Modelo de dominio

### 2.1 Device

Ubicación: `src/domain/devices/Device.ts`

Representa un dispositivo doméstico.

Propiedades:

| Campo | Responsabilidad |
|---|---|
| `id` | Identificación del dispositivo |
| `homeId` | Hogar al que pertenece |
| `spaceId` | Ambiente donde se encuentra |
| `name` | Nombre visible |
| `category` | Clasificación funcional |
| `connectionStatus` | Estado de conexión conocido |
| `capabilities` | Capacidades disponibles |

Categorías implementadas:

- `LIGHT`
- `SMART_PLUG`
- `AIR_CONDITIONER`
- `FAN`
- `BLIND`
- `OTHER`

Estados de conexión:

- `ONLINE`
- `OFFLINE`
- `UNKNOWN`

El estado de conexión es independiente del estado de encendido.

### 2.2 DeviceCapability

Ubicación: `src/domain/devices/DeviceCapability.ts`

Define las capacidades de un dispositivo.

En v1.1 existen dos tipos:

**POWER_SWITCH:** representa la capacidad de encender y apagar. Sus estados son `ON` y `OFF`.

**BRIGHTNESS:** representa la regulación de intensidad mediante `value`, `minValue` y `maxValue`.

La capacidad BRIGHTNESS está definida en el dominio, pero todavía no tiene un caso de uso ni controles funcionales implementados.

### 2.3 DeviceCommand

Ubicación: `src/domain/devices/DeviceCommand.ts`

Representa una orden dirigida a un dispositivo.

Cada comando incluye:

- Identificador.
- Identificador del dispositivo.
- Tipo de operación.
- Valor solicitado.
- Estado de ejecución.
- Fecha de emisión.
- Fecha de finalización opcional.

Tipos contemplados:

- `SET_POWER_STATE`
- `SET_BRIGHTNESS`

Estados posibles:

- `PENDING`
- `SENT`
- `CONFIRMED`
- `FAILED`
- `TIMED_OUT`

El estado de una orden no debe confundirse con el estado del dispositivo.

## 3. Contratos de Application

### 3.1 DeviceControl

Ubicación: `src/application/ports/DeviceControl.ts`

Define la operación:

`execute(command): Promise<DeviceCommand>`

La aplicación conoce el contrato, pero no necesita conocer el protocolo ni la implementación utilizada para ejecutar la orden.

### 3.2 DeviceRepository

Ubicación: `src/application/ports/DeviceRepository.ts`

Define las operaciones de acceso a dispositivos:

- `findAll()`: recuperar los dispositivos registrados.
- `findById(deviceId)`: recuperar un dispositivo por identificador.
- `save(device)`: guardar el estado actualizado.

El contrato permite sustituir el almacenamiento en memoria por una implementación con persistencia real.

## 4. Caso de uso: setDevicePowerState

Ubicación: `src/application/use-cases/setDevicePowerState.ts`

Es el caso de uso responsable de solicitar un cambio de estado de encendido.

Entrada:

- `deviceId`
- `targetState`

Dependencias:

- `DeviceRepository`
- `DeviceControl`
- `createCommandId`
- `getCurrentTimestamp`

### 4.1 Validaciones

Antes de ejecutar la orden, el caso de uso:

1. Recupera el dispositivo por identificador.
2. Comprueba que exista.
3. Comprueba que su conexión sea `ONLINE`.
4. Comprueba que disponga de `POWER_SWITCH`.

Errores definidos:

- `DEVICE_NOT_FOUND`
- `DEVICE_OFFLINE`
- `POWER_SWITCH_NOT_SUPPORTED`
- `COMMAND_RESPONSE_MISMATCH`

### 4.2 Construcción de la orden

Si las validaciones son correctas, se crea un comando:

```ts
{
  id: "command-id",
  deviceId: "living-light",
  type: "SET_POWER_STATE",
  value: "ON",
  status: "PENDING",
  issuedAt: "timestamp"
}
```

El identificador y la fecha se reciben mediante dependencias para permitir pruebas deterministas.

### 4.3 Ejecución y confirmación

El caso de uso entrega el comando a `DeviceControl`.

Antes de considerar el resultado, compara el identificador del comando, el dispositivo, el tipo de operación y el valor solicitado con los datos de la respuesta.

Si alguno no coincide, genera `COMMAND_RESPONSE_MISMATCH` y no modifica el repositorio.

- Si el estado es `CONFIRMED`, actualiza la capacidad `POWER_SWITCH` y guarda el dispositivo.
- Si devuelve otro estado, el dispositivo no se modifica.
- Si el adaptador arroja un error, el error se propaga y no se guarda un nuevo estado.

La actualización crea una nueva representación del dispositivo sin modificar el objeto original.

## 5. Infraestructura de control

### 5.1 SimulatedDeviceControlAdapter

Ubicación: `src/infrastructure/devices/SimulatedDeviceControlAdapter.ts`

Implementa `DeviceControl`.

Simula la ejecución de una orden y devuelve el comando con estado `CONFIRMED` y fecha de finalización.

Permite inyectar una función de reloj para facilitar las pruebas.

La confirmación es simulada. No representa una verificación física del actuador.

### 5.2 InMemoryDeviceRepository

Ubicación: `src/infrastructure/devices/InMemoryDeviceRepository.ts`

Implementa `DeviceRepository`.

Almacena dispositivos mediante una estructura `Map`, utilizando su identificador como clave.

Características:

- Carga inicial.
- Consulta individual.
- Consulta completa.
- Incorporación de dispositivos.
- Actualización de dispositivos.
- Copias independientes al guardar y recuperar información.

El repositorio vive en memoria y no proporciona persistencia después de recargar la página.

### 5.3 Dispositivos iniciales

Ubicación: `src/infrastructure/devices/initialDevices.ts`

Define cuatro dispositivos:

| Identificador | Categoría | Estado inicial |
|---|---|---|
| `living-light` | LIGHT | ON |
| `living-ac` | AIR_CONDITIONER | ON |
| `kitchen-light` | LIGHT | OFF |
| `bedroom-plug` | SMART_PLUG | ON |

Todos comienzan con conexión `ONLINE`.

Las dos lámparas incluyen capacidad `BRIGHTNESS`, aunque todavía no se implementó su control.

## 6. Integración con React

### 6.1 DeviceContext

Ubicación: `src/app/providers/DeviceContext.ts`

Define la información y las operaciones compartidas:

- `devices`
- `isLoading`
- `error`
- `setPowerState(deviceId, targetState)`

### 6.2 DeviceProvider

Ubicación: `src/app/providers/DeviceProvider.tsx`

Responsabilidades:

1. Crear una instancia compartida del repositorio.
2. Crear una instancia del adaptador simulado.
3. Cargar los dispositivos iniciales.
4. Exponer los dispositivos mediante React Context.
5. Ejecutar el caso de uso de control.
6. Recuperar los dispositivos actualizados después de una confirmación.
7. Actualizar el estado compartido.
8. Exponer errores a los consumidores.

Las dependencias técnicas se construyen en este punto de composición y se entregan al caso de uso.

### 6.3 useDevices

Ubicación: `src/app/providers/useDevices.ts`

Encapsula el acceso a `DeviceContext`.

Permite consultar dispositivos y solicitar operaciones de control desde los componentes descendientes del proveedor.

Genera un error explícito si se utiliza fuera de `DeviceProvider`.

## 7. Presentación

### 7.1 DeviceCard

Ubicación: `src/features/devices/DeviceCard.tsx`

Componente visual reutilizable.

Responsabilidades:

- Mostrar nombre y ambiente.
- Mostrar categoría.
- Mostrar estado de encendido.
- Mostrar estado de conexión.
- Presentar el botón de control.
- Evitar pulsaciones repetidas mientras existe una operación pendiente.
- Deshabilitar el control cuando el dispositivo está desconectado.
- No mostrar controles de encendido cuando falta `POWER_SWITCH`.

No accede directamente al repositorio ni al adaptador.

### 7.2 DashboardPage

Ubicación: `src/features/dashboard/DashboardPage.tsx`

Consume `useDevices()` y genera una tarjeta por dispositivo registrado.

Calcula el total de dispositivos encendidos a partir de las capacidades `POWER_SWITCH` que se encuentran en estado `ON`.

El contador representa dispositivos encendidos respecto del total registrado, no una métrica de conectividad física.

Los iconos y etiquetas visuales se mantienen separados del dominio mediante `dashboard.data.ts`.

## 8. Flujo completo de control

```text
Usuario
   |
   v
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
   +---------------------------+
   |                           |
   v                           v
DeviceRepository          DeviceControl
   |                           |
   v                           v
Consulta del estado       Adaptador simulado
   |                           |
   +---------------------------+
               |
               v
       Resultado del comando
               |
               v
          CONFIRMED
               |
               v
       Repository.save()
               |
               v
      DeviceProvider actualiza
          React Context
               |
               v
       Dashboard actualizado
```

## 9. Manejo de errores

Los errores del caso de uso y del adaptador se propagan hacia `DeviceProvider`.

El proveedor conserva el mensaje en su propiedad `error`.

`DashboardPage` presenta el error mediante un elemento accesible con `role="alert"`.

`DeviceCard` captura el rechazo para evitar promesas no gestionadas y restablece el estado de procesamiento del botón.

El estado del dispositivo no se modifica ante una operación no confirmada.

## 10. Testing

El subsistema cuenta con pruebas para:

- Ejecución de comandos de encendido y apagado.
- Validación de dispositivos inexistentes.
- Validación de dispositivos desconectados.
- Validación de capacidades.
- Persistencia solamente ante confirmación.
- Propagación de errores.
- Comportamiento del adaptador simulado.
- Operaciones del repositorio.
- Distribución del estado mediante React Context.
- Interacciones del componente `DeviceCard`.

Las pruebas se encuentran junto a los módulos correspondientes.

## 11. Límites de la versión 1.1

El control implementado todavía no incluye:

- Comunicación con actuadores físicos.
- MQTT.
- API remota.
- Confirmación física independiente del adaptador.
- Persistencia en base de datos.
- Gestión de reintentos.
- Cola de comandos.
- Control de concurrencia entre múltiples clientes.
- Autenticación y autorización.
- Control funcional de intensidad de iluminación.

La simulación utiliza un repositorio en memoria y un adaptador que confirma automáticamente las órdenes.

## 12. Evolución prevista

### Backend

Se incorporará una API para centralizar la ejecución de órdenes y la persistencia del estado.

### Comunicación física

Los dispositivos ESP32 y STM32 podrán comunicarse con el backend mediante una infraestructura IoT, contemplando MQTT como alternativa de transporte.

### Confirmación real

La arquitectura futura deberá distinguir entre:

- Orden recibida por el backend.
- Orden publicada hacia el dispositivo.
- Orden ejecutada por el actuador.
- Estado físico confirmado mediante telemetría o respuesta del dispositivo.

El dashboard deberá reflejar el estado confirmado y no asumir que una orden enviada fue ejecutada físicamente.

---

**Estado:** Implementado en Frontend v1.1 mediante simulación.
