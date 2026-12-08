import React from 'react';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import GavelIcon from '@mui/icons-material/Gavel';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { money } from '../../i18n/format';
import { CatalogCard } from '../Common/CatalogCard';

ListCardServices.propTypes = {
  data: PropTypes.array,
};

//servicios en tarjetas
export function ListCardServices({ data }) {
  const { t } = useTranslation('service');
  //url de las imágenes que están en el API
  const BASE_URL = import.meta.env.VITE_BASE_URL + 'uploads';

  return (
    <Grid container sx={{ py: 2 }} spacing={3}>
      {data &&
        data.map((item) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={item.id}>
            <CatalogCard
              to={`/service/${item.id}`}
              image={item.image_path ? `${BASE_URL}/${item.image_path}` : null}
              icon={<GavelIcon />}
              overline={t(`modalities.${item.modality}`, { defaultValue: item.modality_name })}
              title={item.name}
              meta={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <AccessTimeIcon fontSize="small" />
                  {t('common:hours', { count: item.duration_minutes / 60 })}
                </Box>
              }
              price={money(item.price)}
            />
          </Grid>
        ))}
    </Grid>
  );
}
