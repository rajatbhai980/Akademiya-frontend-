import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

export default function GoogleButton({ onSuccess, onError }) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  if (!clientId) {
    return <p role="alert">Google sign-in is not configured for this environment.</p>;
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <GoogleLogin onSuccess={onSuccess} onError={onError} />
    </GoogleOAuthProvider>
  );
}
