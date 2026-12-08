import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { useColorScheme } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';

//botón de luna o sol para cambiar entre tema claro y oscuro
export function ThemeToggle() {
  const { t } = useTranslation();
  //mode es light o dark y MUI lo guarda en localStorage
  const { mode, systemMode, setMode } = useColorScheme();
  //en el primer render todavía no se sabe el tema
  if (!mode) return null;
  const isDark = (mode === 'system' ? systemMode : mode) === 'dark';
  return (
    <Tooltip title={isDark ? t('theme.light') : t('theme.dark')}>
      <IconButton
        color="inherit"
        aria-label={isDark ? t('theme.light') : t('theme.dark')}
        onClick={() => setMode(isDark ? 'light' : 'dark')}
      >
        {/* en oscuro sale el sol para volver a claro y en claro la luna */}
        {isDark ? <LightModeIcon sx={{ color: 'secondary.main' }} /> : <DarkModeIcon />}
      </IconButton>
    </Tooltip>
  );
}
