import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

export default function GoogleButton() {
  const handleSuccess = async (response) => {
    const res = await fetch('http://localhost:8000/api/auth/google/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: response.credential }),
    });
    const data = await res.json();
    localStorage.setItem('access', data.access); // see note below on storage
  };

  return (
    <GoogleOAuthProvider clientId="827715258282-3292rb49sjami0kkguo9vlnd76pgkl5o.apps.googleusercontent.com">
      <GoogleLogin onSuccess={handleSuccess} onError={() => console.log('Login failed')} />
    </GoogleOAuthProvider>
  );
}