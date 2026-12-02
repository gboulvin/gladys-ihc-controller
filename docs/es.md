# IHC Controller

Controle su controlador IHC (Schneider Electric / LK) desde Gladys: luces, reguladores, relés, entradas y sensores. Todo permanece en su red local.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **IHC Controller** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Dirección del controlador**: dirección IP o nombre de host del controlador IHC (misma red que Gladys).
- **Usuario** y **Contraseña**: un usuario IHC autorizado a leer y controlar los recursos.
- **Recursos**: los recursos a exponer, como entradas `tipo:id:nombre` separadas por punto y coma, por ejemplo `light:12345:Salón; dimmer:12346:Escritorio; input:23456:Pulsador entrada`.
- **Intervalo de actualización**: frecuencia de lectura del controlador (10 segundos por defecto).

Los id de recursos son los números de las entradas y salidas de su proyecto IHC Visual (el árbol del instalador). El controlador IHC no tiene detección automática, así que cada recurso se lista a mano, como en la integración de Home Assistant.

| Tipo          | Dispositivo Gladys                    | Control |
| ------------- | ------------------------------------- | ------- |
| `light`       | Luz, encendido/apagado                | sí      |
| `dimmer`      | Luz, brillo 0-100 %                   | sí      |
| `relay`       | Interruptor, encendido/apagado        | sí      |
| `input`       | Pulsador o entrada, encendido/apagado | no      |
| `temperature` | Sensor de temperatura (°C)            | no      |
| `humidity`    | Sensor de humedad (%)                 | no      |

## Uso

Guarde la configuración y cree los dispositivos desde la pantalla de detección de la integración. Su estado sigue al del controlador. Un dispositivo conserva su identidad mientras no cambie el id de su recurso: renombrarlo en la configuración es seguro.

## Escenas y paneles

- **Disparadores**: _Entrada IHC modificada_ (filtro por entrada y nuevo estado) y _Conexión con el controlador IHC modificada_ (conectado o desconectado).
- **Acciones**: _Controlar una salida IHC_ (encender, apagar o alternar una luz, regulador o relé) y _Actualizar el controlador IHC_.
- **Widget** _Controlador IHC_: estado de la conexión, número de recursos, valores en vivo de los seis primeros recursos y un botón de actualizar.

## Notas

La integración se comunica con los servicios web SOAP del controlador por HTTP, como otros clientes IHC. Use un usuario IHC dedicado y mantenga el controlador en una red de confianza.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-ihc-controller/issues).
