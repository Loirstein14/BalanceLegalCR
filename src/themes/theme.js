import { createTheme, alpha } from '@mui/material/styles';

//colores del local y del logo
const NAVY = '#1A3D6E'; //azul de la pared del local
const NAVY_DARK = '#0F2A50'; //azul más oscuro para el pie y textos fuertes
const LAVENDER = '#ABB0F4'; //lavanda de la balanza del logo
const LAVENDER_DARK = '#5B62C9'; //lavanda oscura para que se lea sobre blanco
const LAVENDER_SOFT = '#C3C7F8'; //lavanda clara para que se lea sobre fondo oscuro

export const appTheme = createTheme({
  //variables CSS y la clase dark o light en el html para cambiar de tema
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    //tema claro
    light: {
      palette: {
        primary: { main: NAVY, dark: NAVY_DARK, light: '#2E5A94' },
        //el secundario es la lavanda y su texto es azul para que se lea
        secondary: { main: LAVENDER, light: '#D5D8FA', dark: LAVENDER_DARK, contrastText: NAVY_DARK },
        //se deja con el nombre viejo porque ya se usa en el pie
        primaryLight: { main: LAVENDER, contrastText: NAVY },
        //color de los títulos
        heading: { main: NAVY_DARK },
        //barra de arriba y encabezado de tablas
        appBar: { main: NAVY },
        tableHead: { main: '#F3F5FA', contrastText: '#4A5568' },
        background: { default: '#F5F7FB', paper: '#FFFFFF' },
        text: { primary: '#1C2533', secondary: '#5B6576' },
        divider: '#E3E8F0',
      },
    },
    //tema oscuro con los mismos tonos de la marca
    dark: {
      palette: {
        primary: { main: '#8EA8E0', dark: '#0B1730', light: '#B4C6EE', contrastText: '#0B1526' },
        //en oscuro la variante dark es la lavanda clara porque va como texto
        secondary: { main: LAVENDER, light: '#D5D8FA', dark: LAVENDER_SOFT, contrastText: NAVY_DARK },
        primaryLight: { main: LAVENDER, contrastText: NAVY },
        heading: { main: '#E8ECF6' },
        appBar: { main: '#0F1B33' },
        tableHead: { main: '#1A2438', contrastText: '#A9B4CB' },
        background: { default: '#0B1220', paper: '#121A2B' },
        text: { primary: '#E6EAF2', secondary: '#A3ADC2' },
        divider: '#25304A',
      },
    },
  },
  shape: {
    borderRadius: 10,
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h3: { fontWeight: 700, letterSpacing: '-0.02em' },
    h4: { fontWeight: 700, letterSpacing: '-0.01em' },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 600 },
    subtitle2: { fontWeight: 600 },
    overline: { fontWeight: 700, letterSpacing: '0.08em' },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    //los títulos toman el color de cada tema
    MuiTypography: {
      styleOverrides: {
        h4: ({ theme }) => ({ color: theme.vars.palette.heading.main }),
        h5: ({ theme }) => ({ color: theme.vars.palette.heading.main }),
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({ backgroundColor: theme.vars.palette.appBar.main, color: '#FFFFFF' }),
      },
    },
    //botones planos y con esquinas suaves
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 8, paddingInline: 16 },
        containedSecondary: {
          '&:hover': { backgroundColor: '#9AA0EF' },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { borderRadius: 8 },
      },
    },
    //tarjetas y papeles con borde fino en vez de sombra fuerte
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
        rounded: { borderRadius: 12 },
        elevation1: { boxShadow: '0 1px 2px rgba(16, 24, 40, 0.06), 0 1px 3px rgba(16, 24, 40, 0.08)' },
        elevation3: { boxShadow: '0 4px 16px rgba(16, 24, 40, 0.08)' },
        outlined: ({ theme }) => ({ borderColor: theme.vars.palette.divider }),
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          border: `1px solid ${theme.vars.palette.divider}`,
          borderRadius: 14,
          transition: 'box-shadow .2s, transform .2s',
        }),
      },
    },
    MuiCardHeader: {
      styleOverrides: {
        title: { fontWeight: 600, fontSize: '1.05rem' },
      },
    },
    //encabezado de tablas con fondo suave y letra pequeña
    MuiTableHead: {
      styleOverrides: {
        root: ({ theme }) => ({
          '& .MuiTableCell-head': {
            backgroundColor: theme.vars.palette.tableHead.main,
            color: theme.vars.palette.tableHead.contrastText,
            fontWeight: 600,
            fontSize: '0.78rem',
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            borderBottom: `1px solid ${theme.vars.palette.divider}`,
          },
        }),
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({ borderBottom: `1px solid ${theme.vars.palette.divider}` }),
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&.MuiTableRow-hover:hover': { backgroundColor: alpha(LAVENDER, 0.1) },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, borderRadius: 8 },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 8,
          backgroundColor: theme.vars.palette.background.paper,
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: LAVENDER_DARK },
        }),
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: { height: 3, borderRadius: 3, backgroundColor: LAVENDER_DARK },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: ({ theme }) => ({
          textTransform: 'none',
          fontWeight: 600,
          '&.Mui-selected': { color: theme.vars.palette.primary.main },
        }),
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 14 },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: ({ theme }) => ({ fontWeight: 700, color: theme.vars.palette.heading.main }),
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: NAVY_DARK, fontSize: '0.75rem', borderRadius: 6 },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: ({ theme }) => ({
          borderRadius: 10,
          border: `1px solid ${theme.vars.palette.divider}`,
          boxShadow: '0 8px 24px rgba(16, 24, 40, 0.12)',
        }),
      },
    },
    MuiToolbar: {
      styleOverrides: {
        //la barra de título de las tablas
        root: ({ theme }) => ({ '& .MuiTypography-h6': { color: theme.vars.palette.heading.main, fontWeight: 700 } }),
      },
    },
  },
});
