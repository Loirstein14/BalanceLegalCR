import { CssBaseline, ThemeProvider } from "@mui/material";
import { appTheme } from "./themes/theme";
import { Layout } from "./components/Layout/Layout";
import { Outlet } from 'react-router-dom'

export default function App() { 
  return ( 
     //abre en claro y recuerda en el navegador el tema que escoja el usuario
     <ThemeProvider theme={appTheme} defaultMode="light"> 
        <CssBaseline enableColorScheme /> 
        <Layout> 
          <Outlet /> 
        </Layout> 
      </ThemeProvider>
  ); 
}
