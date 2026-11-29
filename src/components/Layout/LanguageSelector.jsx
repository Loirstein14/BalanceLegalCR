import React from 'react';
import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemText from '@mui/material/ListItemText';
import TranslateIcon from '@mui/icons-material/Translate';
import CheckIcon from '@mui/icons-material/Check';
import ListItemIcon from '@mui/material/ListItemIcon';
import { useTranslation } from 'react-i18next';

//idiomas que tiene la aplicación
const languages = [
  { code: 'es', name: 'Español' },
  { code: 'en', name: 'English' },
];

//botón del encabezado para cambiar el idioma
export function LanguageSelector() {
  const { t, i18n } = useTranslation();
  const [anchorEl, setAnchorEl] = React.useState(null);
  const current = i18n.resolvedLanguage;

  //changeLanguage cambia los textos y el detector lo guarda en localStorage
  const choose = (code) => {
    i18n.changeLanguage(code);
    setAnchorEl(null);
  };

  return (
    <>
      <Button
        color="inherit"
        startIcon={<TranslateIcon />}
        aria-label={t('language.label')}
        aria-controls="menu-language"
        aria-haspopup="true"
        onClick={(event) => setAnchorEl(event.currentTarget)}
      >
        {current.toUpperCase()}
      </Button>
      <Menu
        id="menu-language"
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {languages.map((lang) => (
          <MenuItem key={lang.code} selected={lang.code === current} onClick={() => choose(lang.code)}>
            <ListItemIcon>{lang.code === current && <CheckIcon fontSize="small" />}</ListItemIcon>
            <ListItemText>{lang.name}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
