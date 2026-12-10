// eslint-disable-next-line no-unused-vars
import React from 'react';
import PropTypes from 'prop-types';
import { Box, Container } from '@mui/material';
import Header from './Header';
import { Footer } from './Footer';
import { Toaster } from 'react-hot-toast';

Layout.propTypes = { children: PropTypes.node.isRequired };

//el contenido crece y empuja el pie hasta abajo
export function Layout({ children }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header />
      <Container maxWidth="xl" sx={{ flexGrow: 1, pt: 2, pb: 6 }}>
        <Toaster position="bottom-right" toastOptions={{ style: { borderRadius: 10, fontSize: '0.9rem' } }} />
        {children}
      </Container>
      <Footer />
    </Box>
  );
}
