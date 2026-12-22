import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CITIES } from '../cities';
import Header from '../components/header';
import { AppRoute } from '../routes';
import { AuthorizationStatus } from '../types/auth';
import { useMountedRef } from '../use-mounted-ref';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { changeCity } from '../store/action';
import { login } from '../store/api-actions';
import { selectAuthorizationStatus, selectAuthRequestPending } from '../store/selectors';

const PasswordPattern = { Letter: /\p{L}/u, Digit: /\d/ } as const;

function LoginPage() {
  const dispatch = useAppDispatch();
  const mountedRef = useMountedRef();
  const status = useAppSelector(selectAuthorizationStatus);
  const pending = useAppSelector(selectAuthRequestPending);
  const [error, setError] = useState('');
  const [city] = useState(() => CITIES[Math.floor(Math.random() * CITIES.length)]);

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim();
    const password = String(data.get('password'));
    if (!PasswordPattern.Letter.test(password) || !PasswordPattern.Digit.test(password)) {
      setError('Password must contain at least one letter and one digit.');
      return;
    }
    setError('');
    const result = await dispatch(login({ email, password }));
    if (mountedRef.current && login.rejected.match(result)) {
      setError(result.payload || 'Could not sign in. Please try again.');
    }
  }

  function handleCityLinkClick() {
    dispatch(changeCity(city));
  }

  if (status === AuthorizationStatus.Authorized) {
    return <Navigate to={AppRoute.Main} replace />;
  }

  return (
    <div className='page page--gray page--login'>
      <Header />
      <main className='page__main page__main--login'>
        <div className='page__login-container container'>
          <section className='login'>
            <h1 className='login__title'>
              Sign in
            </h1>
            <form className='login__form form' onSubmit={(event) => void handleFormSubmit(event)}>
              <div className='login__input-wrapper form__input-wrapper'>
                <label className='visually-hidden' htmlFor='login-email'>
                  E-mail
                </label>
                <input className='login__input form__input' id='login-email' type='email' name='email' autoComplete='username' placeholder='Email' required />
              </div>
              <div className='login__input-wrapper form__input-wrapper'>
                <label className='visually-hidden' htmlFor='login-password'>
                  Password
                </label>
                <input className='login__input form__input' id='login-password' type='password' name='password' autoComplete='current-password' placeholder='Password' required />
              </div>
              {error && <p role='alert'>{error}</p>}
              <button className='login__submit form__submit button' type='submit' disabled={pending}>
                Sign in
              </button>
            </form>
          </section>
          <section className='locations locations--login locations--current'>
            <div className='locations__item'>
              <Link className='locations__item-link' to={AppRoute.Main} onClick={handleCityLinkClick}>
                <span>{city}</span>
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
