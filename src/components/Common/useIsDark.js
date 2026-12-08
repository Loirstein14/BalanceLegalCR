import { useColorScheme } from '@mui/material/styles';

//true si el tema activo es el oscuro para los colores que no salen del tema
export function useIsDark() {
  const { mode, systemMode } = useColorScheme();
  return (mode === 'system' ? systemMode : mode) === 'dark';
}
