import FormLabel from '@mui/material/FormLabel';
import FormGroup from '@mui/material/FormGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';

SelectWeekdays.propTypes = {
  field: PropTypes.object,
};
//días de la semana del 1 al 7
const days = [1, 2, 3, 4, 5, 6, 7];
//checkboxes de los días de la semana
export function SelectWeekdays({ field }) {
  const { t } = useTranslation();
  const toggle = (day) => {
    if (field.value.includes(day)) {
      return field.value.filter((item) => item !== day);
    }
    return [...field.value, day].sort();
  };
  return (
    <>
      <FormLabel>{t('range.weekdays')}</FormLabel>
      <FormGroup row>
        {days.map((day) => (
          <FormControlLabel
            key={day}
            label={t(`weekdaysShort.${day}`)}
            control={<Checkbox checked={field.value.includes(day)} onChange={() => field.onChange(toggle(day))} />}
          />
        ))}
      </FormGroup>
    </>
  );
}
