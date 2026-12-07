import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';
import ModalA11y from './components/common/ModalA11y';
import KeyboardActivation from './components/common/KeyboardActivation';
import ResponsiveTables from './components/common/ResponsiveTables';
import GuidedTourProvider from './components/common/guided-tour/GuidedTourProvider';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <GuidedTourProvider>
        <AppRoutes />
      </GuidedTourProvider>
      <ModalA11y />
      <KeyboardActivation />
      <ResponsiveTables />
    </BrowserRouter>
  );
};

export default App;