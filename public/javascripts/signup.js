import React from 'react';
import { createRoot } from 'react-dom/client';

// get the error from the URL (like "User exists")
const urlParams = new URLSearchParams(window.location.search);
const message = urlParams.get('error');

// if there is an error, show it on the signup page
if (message) {
  // This React component shows the error
  const SignupComponent = () => {
    return (
      <>
      <p>{message}. Use different user name!</p>
      </>
    );
  };

  const signup = createRoot(document.getElementById('message'));
  signup.render(<SignupComponent />);
}