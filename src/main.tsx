import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { RoomContext } from './context/RoomContext';
import { BookingProvider } from './context/BookingContext';
import { ChatProvider } from './context/ChatContext';
import { GoogleOAuthProvider } from '@react-oauth/google';
import './style/fonts.css';
import './style/index.css';

const DEFAULT_GOOGLE_CLIENT_ID =
  '115805151517-gj2nsd80q340pd3tc84m7qakt20u0der.apps.googleusercontent.com';
const envGoogleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
const GOOGLE_CLIENT_ID =
  envGoogleClientId && envGoogleClientId.endsWith('.apps.googleusercontent.com')
    ? envGoogleClientId
    : DEFAULT_GOOGLE_CLIENT_ID;

// On the public digital menu page (/restaurant/table/...) we skip loading the
// Google OAuth script entirely. It's not needed there and on mobile/LAN devices
// the accounts.google.com request times out and blocks the whole page load.
const isDigitalMenu = window.location.pathname.startsWith('/restaurant/table/');

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element not found');

// Tree WITHOUT Google OAuth — used for the public digital menu
const publicTree = (
  <StrictMode>
    <BookingProvider>
      <ChatProvider>
        <RoomContext>
          <App />
        </RoomContext>
      </ChatProvider>
    </BookingProvider>
  </StrictMode>
);

// Full tree WITH Google OAuth — used for all other pages
const fullTree = (
  <StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <BookingProvider>
        <ChatProvider>
          <RoomContext>
            <App />
          </RoomContext>
        </ChatProvider>
      </BookingProvider>
    </GoogleOAuthProvider>
  </StrictMode>
);

createRoot(rootEl).render(isDigitalMenu ? publicTree : fullTree);
