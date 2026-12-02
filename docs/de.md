# IHC Controller

Steuern Sie Ihren IHC-Controller (Schneider Electric / LK) aus Gladys: Lichter, Dimmer, Relais, Eingänge und Sensoren. Alles bleibt in Ihrem lokalen Netzwerk.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **IHC Controller** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und füllen Sie aus:

- **Adresse des Controllers**: IP-Adresse oder Hostname des IHC-Controllers (gleiches Netzwerk wie Gladys).
- **Benutzername** und **Passwort**: ein IHC-Benutzer, der Ressourcen lesen und steuern darf.
- **Ressourcen**: die bereitzustellenden Ressourcen als Einträge `Typ:ID:Name`, durch Semikolon getrennt, zum Beispiel `light:12345:Wohnzimmer; dimmer:12346:Schreibtisch; input:23456:Flurtaster`.
- **Aktualisierungsintervall**: wie oft der Controller gelesen wird (standardmäßig 10 Sekunden).

Die Ressourcen-IDs sind die numerischen IDs der Ein- und Ausgänge in Ihrem IHC-Visual-Projekt (Projektbaum des Installateurs). Der IHC-Controller bietet keine automatische Erkennung, daher wird jede Ressource von Hand aufgelistet, wie bei der Home-Assistant-Integration.

| Typ           | Gladys-Gerät                    | Steuerbar |
| ------------- | ------------------------------- | --------- |
| `light`       | Licht, an/aus                   | ja        |
| `dimmer`      | Licht, Helligkeit 0-100 %       | ja        |
| `relay`       | Schalter, an/aus                | ja        |
| `input`       | Wandtaster oder Eingang, an/aus | nein      |
| `temperature` | Temperatursensor (°C)           | nein      |
| `humidity`    | Feuchtigkeitssensor (%)         | nein      |

## Nutzung

Speichern Sie die Konfiguration und legen Sie die Geräte im Erkennungsbildschirm der Integration an. Ihr Zustand folgt dem Controller. Ein Gerät behält seine Identität, solange die Ressourcen-ID gleich bleibt; das Umbenennen in der Konfiguration ist unproblematisch.

## Szenen und Dashboards

- **Auslöser**: _IHC-Eingang geändert_ (Filter nach Eingang und neuem Zustand) und _Verbindung zum IHC-Controller geändert_ (verbunden oder getrennt).
- **Aktionen**: _IHC-Ausgang steuern_ (Licht, Dimmer oder Relais ein-, ausschalten oder umschalten) und _IHC-Controller aktualisieren_.
- **Widget** _IHC-Controller_: Verbindungsstatus, Anzahl der Ressourcen, Livewerte der ersten sechs Ressourcen und eine Aktualisieren-Taste.

## Hinweise

Die Integration spricht per HTTP mit den SOAP-Webdiensten des Controllers, wie andere IHC-Clients. Verwenden Sie einen eigenen IHC-Benutzer und betreiben Sie den Controller in einem vertrauenswürdigen Netzwerk.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-ihc-controller/issues).
