import React from 'react';
import { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';
import MenuItem from '@mui/material/MenuItem';
import ProductService from '../../services/ProductService';
import CategoryService from '../../services/CategoryService';
import { useTranslation } from 'react-i18next';
import { ListCardProducts } from './ListCardProducts';

//catálogo de productos para todos los usuarios
export function CatalogProducts() {
  const { t } = useTranslation('product');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  //búsqueda vacía al inicio
  const [name, setName] = useState('');
  //categoría vacía es todas y abre con los más vendidos
  const [categoryId, setCategoryId] = useState('');
  const [order, setOrder] = useState('sold');
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    CategoryService.getCategories()
      .then((response) => setCategories(response.data))
      .catch((error) => console.log(error));
  }, []);

  useEffect(() => {
    ProductService.getProducts()
      .then((response) => {
        console.log(response);
        setData(response.data);
        setError(response.error);
        setLoaded(true);
      })
      .catch((error) => {
        console.log(error);
        if (error instanceof SyntaxError) {
          setError(error);
          setLoaded(false);
        }
      });
  }, []);

  if (!loaded) return <p>{t('common:loading')}</p>;
  if (error) return <p>{t('common:error', { message: error.message })}</p>;

  //cómo se compara cada orden
  const sorters = {
    sold: (a, b) => Number(b.sold) - Number(a.sold) || a.name.localeCompare(b.name),
    priceAsc: (a, b) => Number(a.price) - Number(b.price),
    priceDesc: (a, b) => Number(b.price) - Number(a.price),
    name: (a, b) => a.name.localeCompare(b.name),
  };

  //filtro por nombre y categoría y después se ordena
  const filtered = data
    ? data
        .filter(
          (item) =>
            item.name.toLowerCase().includes(name.trim().toLowerCase()) &&
            (categoryId === '' || item.category_id === categoryId),
        )
        .sort(sorters[order])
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
          sx={{ minWidth: 240, flexGrow: 1, maxWidth: 360 }}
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
        <TextField select size="small" label={t('catalog.category')} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} sx={{ minWidth: 200 }}>
          <MenuItem value="">{t('catalog.allCategories')}</MenuItem>
          {categories.map((item) => (
            <MenuItem key={item.id} value={item.id}>
              {t(`categories.${item.id}`, { defaultValue: item.name })}
            </MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label={t('catalog.order')} value={order} onChange={(e) => setOrder(e.target.value)} sx={{ minWidth: 200 }}>
          {Object.keys(sorters).map((key) => (
            <MenuItem key={key} value={key}>
              {t(`catalog.orders.${key}`)}
            </MenuItem>
          ))}
        </TextField>
      </Box>
      {filtered.length === 0 && (
        <Typography variant="body1" color="text.secondary" sx={{ mt: 3 }}>
          {t('catalog.empty')}
        </Typography>
      )}
      <ListCardProducts data={filtered} />
    </>
  );
}