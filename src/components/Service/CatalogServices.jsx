import React from 'react';
import { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';
import MenuItem from '@mui/material/MenuItem';
import ServiceService from '../../services/ServiceService';
import { ListCardServices } from './ListCardServices';
import { useTranslation } from 'react-i18next';

//catálogo de servicios para todos los usuarios
export function CatalogServices() {
  const { t } = useTranslation('service');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  //filtro por nombre vacío al inicio
  const [name, setName] = useState('');
  //las modalidades son las categorías de los servicios
  const [modality, setModality] = useState('');

  useEffect(() => {
    ServiceService.getServices()
      .then((response) => {
        console.log(response);
        setData(response.data);
        setError(response.error);
        setLoaded(true);
      })
      .catch((error) => {
        console.log(error);
        setError(error);
        setLoaded(true);
      });
  }, []);

  if (!loaded) return <p>{t('common:loading')}</p>;
  if (error) return <p>{t('common:error', { message: error.message })}</p>;

  //solo los activos y que el nombre tenga lo que se escribió
  const filtered = data
    ? data.filter(
        (item) =>
          Number(item.is_active) === 1 &&
          item.name.toLowerCase().includes(name.trim().toLowerCase()) &&
          (modality === '' || item.modality === modality),
      )
    : [];

  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4" component="h1" sx={{ flexGrow: 1 }}>
          {t('catalog.title')}
        </Typography>
        <TextField
          size="small"
          label={t('catalog.search')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          sx={{ minWidth: 280 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            },
          }}
        />
        <TextField select size="small" label={t('catalog.modality')} value={modality} onChange={(e) => setModality(e.target.value)} sx={{ minWidth: 200 }}>
          <MenuItem value="">{t('catalog.allModalities')}</MenuItem>
          {['in_person', 'virtual', 'home'].map((key) => (
            <MenuItem key={key} value={key}>
              {t(`modalities.${key}`)}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      {filtered.length === 0 && (
        <Typography variant="body1" color="text.secondary" sx={{ mt: 3 }}>
          {t('catalog.empty')}
        </Typography>
      )}
      <ListCardServices data={filtered} />
    </>
  );
}
