import React from 'react';
import { createRoot } from 'react-dom/client';

// get the message from the URL (like "Incorrect credentials")
const urlParams = new URLSearchParams(window.location.search);
const message = urlParams.get('message');

// if there is a message, show it on the login page
if (message) {
  // This React component shows the message
  const LoginComponent = () => {
    return (
      <>
      <p>{message}</p>
      </>
    );
  };

  const login = createRoot(document.getElementById('message'));
  login.render(<LoginComponent />);
}