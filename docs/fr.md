# IHC Controller

Pilotez votre contrôleur IHC (Schneider Electric / LK) depuis Gladys : lumières, variateurs, relais, entrées et capteurs. Tout reste sur votre réseau local.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **IHC Controller** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse du contrôleur** : adresse IP ou nom d'hôte du contrôleur IHC (même réseau que Gladys).
- **Nom d'utilisateur** et **Mot de passe** : un utilisateur IHC autorisé à lire et commander les ressources.
- **Ressources** : les ressources à exposer, sous la forme `type:id:nom` séparées par des points-virgules, par exemple `light:12345:Salon; dimmer:12346:Bureau; input:23456:Bouton entrée`.
- **Intervalle de rafraîchissement** : fréquence de lecture du contrôleur (10 secondes par défaut).

Les identifiants de ressources sont les numéros des entrées et sorties de votre projet IHC Visual (l'arborescence de l'installateur). Le contrôleur IHC n'a pas de découverte : chaque ressource est donc listée à la main, comme dans l'intégration Home Assistant.

| Type          | Appareil Gladys              | Commande |
| ------------- | ---------------------------- | -------- |
| `light`       | Lumière, marche/arrêt        | oui      |
| `dimmer`      | Lumière, luminosité 0-100 %  | oui      |
| `relay`       | Interrupteur, marche/arrêt   | oui      |
| `input`       | Interrupteur mural ou entrée | non      |
| `temperature` | Capteur de température (°C)  | non      |
| `humidity`    | Capteur d'humidité (%)       | non      |

## Utilisation

Enregistrez la configuration, puis créez les appareils depuis l'écran de découverte de l'intégration. Leur état suit celui du contrôleur. Un appareil garde son identité tant que l'identifiant de sa ressource ne change pas : le renommer dans la configuration est sans risque.

## Scènes et tableaux de bord

- **Déclencheurs** : _Entrée IHC modifiée_ (filtre par entrée et par nouvel état) et _Liaison au contrôleur IHC modifiée_ (connecté ou déconnecté).
- **Actions** : _Commander une sortie IHC_ (allumer, éteindre ou inverser une lumière, un variateur ou un relais) et _Rafraîchir le contrôleur IHC_.
- **Widget** _Contrôleur IHC_ : état de la liaison, nombre de ressources, valeurs en direct des six premières ressources et bouton de rafraîchissement.

## Remarques

L'intégration dialogue avec les services web SOAP du contrôleur en HTTP, comme les autres clients IHC. Utilisez un utilisateur IHC dédié et gardez le contrôleur sur un réseau de confiance.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-ihc-controller/issues).
