import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import axios from 'axios';
import esCommon from './locales/es/common.json';
import esHome from './locales/es/home.json';
import esProduct from './locales/es/product.json';
import esService from './locales/es/service.json';
import esBranch from './locales/es/branch.json';
import esSchedule from './locales/es/schedule.json';
import esBlock from './locales/es/block.json';
import esAppointment from './locales/es/appointment.json';
import esInvoice from './locales/es/invoice.json';
import esUser from './locales/es/user.json';
import esAgenda from './locales/es/agenda.json';
import esDashboard from './locales/es/dashboard.json';
import esReport from './locales/es/report.json';
import enCommon from './locales/en/common.json';
import enHome from './locales/en/home.json';
import enProduct from './locales/en/product.json';
import enService from './locales/en/service.json';
import enBranch from './locales/en/branch.json';
import enSchedule from './locales/en/schedule.json';
import enBlock from './locales/en/block.json';
import enAppointment from './locales/en/appointment.json';
import enInvoice from './locales/en/invoice.json';
import enUser from './locales/en/user.json';
import enAgenda from './locales/en/agenda.json';
import enDashboard from './locales/en/dashboard.json';
import enReport from './locales/en/report.json';

//textos de cada idioma separados por módulo
const resources = {
  es: {
    common: esCommon,
    home: esHome,
    product: esProduct,
    service: esService,
    branch: esBranch,
    schedule: esSchedule,
    block: esBlock,
    appointment: esAppointment,
    invoice: esInvoice,
    user: esUser,
    agenda: esAgenda,
    dashboard: esDashboard,
    report: esReport,
  },
  en: {
    common: enCommon,
    home: enHome,
    product: enProduct,
    service: enService,
    branch: enBranch,
    schedule: enSchedule,
    block: enBlock,
    appointment: enAppointment,
    invoice: enInvoice,
    user: enUser,
    agenda: enAgenda,
    dashboard: enDashboard,
    report: enReport,
  },
};

i18n
  //busca el idioma guardado o el del navegador
  .use(LanguageDetector)
  //conecta i18next con React
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: ['es', 'en'],
    //si falta un texto en inglés se usa el español
    fallbackLng: 'es',
    //en-US y es-CR se toman como en y es
    load: 'languageOnly',
    ns: Object.keys(resources.es),
    defaultNS: 'common',
    //React ya escapa el html
    interpolation: { escapeValue: false },
    detection: {
      //primero lo que escogió el usuario y si no el idioma del navegador
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'balancelegal_lang',
      caches: ['localStorage'],
    },
  });

//cada cambio de idioma se avisa a la página y al API
const applyLanguage = (lng) => {
  const lang = lng && lng.startsWith('en') ? 'en' : 'es';
  document.documentElement.lang = lang;
  axios.defaults.headers.common['Accept-Language'] = lang;
};
applyLanguage(i18n.resolvedLanguage);
i18n.on('languageChanged', applyLanguage);

export default i18n;
