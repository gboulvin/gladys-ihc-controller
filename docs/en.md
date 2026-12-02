# IHC Controller

Control your IHC controller (Schneider Electric / LK) from Gladys: lights, dimmers, relays, inputs and sensors. Everything stays on your local network.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **IHC Controller** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Controller address**: IP address or host name of the IHC controller (same network as Gladys).
- **Username** and **Password**: an IHC user allowed to read and control resources.
- **Resources**: the resources to expose, as `type:id:name` entries separated by semicolons, for example `light:12345:Living room; dimmer:12346:Desk; input:23456:Hall button`.
- **Refresh interval**: how often the controller is read (10 seconds by default).

The resource ids are the numeric ids of the inputs and outputs in your IHC Visual project (the installer's project tree). The IHC controller has no discovery, so each resource is listed by hand, as in the Home Assistant integration.

| Type          | Gladys device                | Control |
| ------------- | ---------------------------- | ------- |
| `light`       | Light, on/off                | yes     |
| `dimmer`      | Light, brightness 0-100%     | yes     |
| `relay`       | Switch, on/off               | yes     |
| `input`       | Wall switch or input, on/off | no      |
| `temperature` | Temperature sensor (°C)      | no      |
| `humidity`    | Humidity sensor (%)          | no      |

## Usage

Save the configuration, then create the devices from the integration's discovery screen. Their state follows the controller. A device keeps its identity as long as its resource id does not change, so renaming it in the configuration is safe.

## Scenes and dashboards

- **Triggers**: _IHC input changed_ (filter by input and by new state) and _IHC controller link changed_ (connected or disconnected).
- **Actions**: _Control an IHC output_ (on, off or toggle a light, dimmer or relay) and _Refresh the IHC controller_.
- **Widget** _IHC controller_: link status, number of resources, live values of the first six resources and a refresh button.

## Notes

The integration talks to the controller's SOAP web services over HTTP, like other IHC clients. Use a dedicated IHC user, and keep the controller on a trusted network.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-ihc-controller/issues).
