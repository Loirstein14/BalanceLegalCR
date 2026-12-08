import React from 'react';
import Grid from '@mui/material/Grid';
import DescriptionIcon from '@mui/icons-material/Description';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { money } from '../../i18n/format';
import { CatalogCard } from '../Common/CatalogCard';

ListCardProducts.propTypes = {
  data: PropTypes.array,
};

//productos en tarjetas
export function ListCardProducts({ data }) {
  const { t } = useTranslation('product');
  //url de las imágenes que están en el API
  const BASE_URL = import.meta.env.VITE_BASE_URL + 'uploads';

  return (
    <Grid container sx={{ py: 2 }} spacing={3}>
      {data &&
        data.map((item) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={item.id}>
            <CatalogCard
              to={`/product/${item.id}`}
              image={item.image_path ? `${BASE_URL}/${item.image_path}` : null}
              icon={<DescriptionIcon />}
              overline={t(`categories.${item.category_id}`, { defaultValue: item.category })}
              title={item.name}
              //cantidad vendida en facturas en firme
              meta={Number(item.sold) > 0 ? t('catalog.sold', { count: Number(item.sold) }) : ''}
              price={money(item.price)}
            />
          </Grid>
        ))}
    </Grid>
  );
}
