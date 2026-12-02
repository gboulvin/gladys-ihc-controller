// -----------------------------------------------------------------------------
// Dashboard widget `ihc_status`: the controller link, the number of listed
// resources, the live state of the first ones, and a refresh button.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE_KEY, idsOf } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

export const IHC_STATUS_WIDGET = 'ihc_status';
const ACTIONS = { REFRESH: 'refresh' };
const MAX_LIVE_TILES = 6;

const CONNECTION = {
  true: {
    value: { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' },
    color: WIDGET_COLORS.SUCCESS,
  },
  false: {
    value: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Sin conexión' },
    color: WIDGET_COLORS.DANGER,
  },
  null: {
    value: {
      en: 'Not connected yet',
      fr: 'Pas encore connecté',
      de: 'Noch nicht verbunden',
      es: 'Aún sin conexión',
    },
    color: WIDGET_COLORS.NEUTRAL,
  },
};

export const WIDGETS = {
  [IHC_STATUS_WIDGET]: {
    async get(gladys, { controller }) {
      logger.debug(`onWidgetGet <- ${IHC_STATUS_WIDGET}`);
      const resources = controller.resources();
      const { value, color } = CONNECTION[String(controller.isConnected())];
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'status',
            items: [
              {
                label: { en: 'Controller', fr: 'Contrôleur', de: 'Controller', es: 'Controlador' },
                icon: 'wifi',
                value,
                color,
              },
              {
                label: {
                  en: 'Resources',
                  fr: 'Ressources',
                  de: 'Ressourcen',
                  es: 'Recursos',
                },
                icon: 'list',
                value: String(resources.length),
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          // Live tiles follow the published states in real time.
          ...resources.slice(0, MAX_LIVE_TILES).map((resource) => ({
            type: 'value',
            label: resource.name,
            device_feature: idsOf(gladys, resource).feature(FEATURE_KEY),
          })),
          {
            type: 'button',
            label: {
              en: 'Refresh now',
              fr: 'Rafraîchir',
              de: 'Jetzt aktualisieren',
              es: 'Actualizar ahora',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, controller }) {
      if (actionKey !== ACTIONS.REFRESH) throw new Error(`Unknown widget action: ${actionKey}`);
      const updated = await controller.refresh();
      return {
        en: `${updated} value(s) updated.`,
        fr: `${updated} valeur(s) mise(s) à jour.`,
        de: `${updated} Wert(e) aktualisiert.`,
        es: `${updated} valor(es) actualizado(s).`,
      };
    },
  },
};

/** Ask the core to re-pull the widgets now (fire-and-forget). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
