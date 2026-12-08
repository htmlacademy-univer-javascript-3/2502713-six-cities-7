import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import App from './app';
import { store } from './store';
import { checkAuthorization, fetchOffers } from './store/api-actions';

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
store.dispatch(checkAuthorization());
store.dispatch(fetchOffers());

root.render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>
);
