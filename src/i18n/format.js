import { es, enUS } from 'date-fns/locale';
import i18n from './index';

//true si el idioma activo es inglés
const isEnglish = () => (i18n.resolvedLanguage || 'es').startsWith('en');

//etiqueta para formatear números
export const localeTag = () => (isEnglish() ? 'en-US' : 'es-CR');

//idioma de date-fns para nombres de días y meses
export const dateLocale = () => (isEnglish() ? enUS : es);

//monto en colones con dos decimales
export const money = (value) =>
  `₡${Number(value || 0).toLocaleString(localeTag(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

//número con separador de miles
export const number = (value, options) => Number(value || 0).toLocaleString(localeTag(), options);
