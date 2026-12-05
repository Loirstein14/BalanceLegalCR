import * as yup from 'yup';

//fecha de hoy menos 18 años para validar la mayoría de edad
const adultLimit = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() - 18);
  return date.toISOString().substring(0, 10);
};

//mismas reglas que valida el API para registro y mantenimiento
export const userFields = (t, withPassword) => ({
  first_name: yup.string().trim().required(t('validation.firstNameRequired')).max(60, t('validation.max', { max: 60 })),
  last_name: yup.string().trim().required(t('validation.lastNameRequired')).max(80, t('validation.max', { max: 80 })),
  id_number: yup
    .string()
    .trim()
    .required(t('validation.idNumberRequired'))
    .matches(/^[A-Za-z0-9-]{9,20}$/, t('validation.idNumberFormat')),
  email: yup.string().trim().required(t('validation.emailRequired')).email(t('validation.emailFormat')),
  phone: yup
    .string()
    .trim()
    .matches(/^[0-9 +-]{8,20}$/, { message: t('validation.phoneFormat'), excludeEmptyString: true }),
  address: yup
    .string()
    .trim()
    .required(t('validation.addressRequired'))
    .min(5, t('validation.addressMin'))
    .max(255, t('validation.max', { max: 255 })),
  //el input date devuelve texto yyyy-mm-dd y se compara como texto
  birth_date: yup
    .string()
    .required(t('validation.birthDateRequired'))
    .test('adult', t('validation.underage'), (value) => !value || value <= adultLimit()),
  ...(withPassword
    ? {
        password: yup
          .string()
          .required(t('validation.passwordRequired'))
          .min(8, t('validation.passwordMin'))
          .matches(/[A-Za-z]/, t('validation.passwordLetters'))
          .matches(/\d/, t('validation.passwordLetters')),
        confirm: yup
          .string()
          .required(t('validation.confirmRequired'))
          .oneOf([yup.ref('password')], t('validation.confirmMatch')),
      }
    : {}),
});

//valores vacíos del formulario
export const emptyUser = {
  first_name: '',
  last_name: '',
  id_number: '',
  email: '',
  phone: '',
  address: '',
  birth_date: '',
  password: '',
  confirm: '',
};
