import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AppRoute } from '../routes';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { changeCity } from '../store/action';
import { login } from '../store/api-actions';
import { selectAuthorizationStatus, selectAuthRequestPending } from '../store/selectors';

function LoginPage() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectAuthorizationStatus);
  const pending = useAppSelector(selectAuthRequestPending);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email')).trim();
    const password = String(data.get('password'));
    if (!password.trim()) {
      setError('Enter a password with at least one non-space character.');
      return;
    }
    setError('');
    const result = await dispatch(login({ email, password }));
    if (login.rejected.match(result)) {
      setError(result.payload || 'Could not sign in. Please try again.');
    }
  }

  if (status === 'authorized') {
    return <Navigate to={AppRoute.Main} replace />;
  }

  return (
    <div className='page page--gray page--login'>
      <header className='header'>
        <div className='container'>
          <div className='header__wrapper'>
            <div className='header__left'>
              <Link className='header__logo-link' to={AppRoute.Main}>
                <img className='header__logo' src='/img/logo.svg' alt='6 cities logo' width='81' height='41' />
              </Link>
            </div>
          </div>
        </div>
      </header>
      <main className='page__main page__main--login'>
        <div className='page__login-container container'>
          <section className='login'>
            <h1 className='login__title'>
              Sign in
            </h1>
            <form className='login__form form' onSubmit={(event) => void handleSubmit(event)}>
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
              <Link className='locations__item-link' to={AppRoute.Main} onClick={() => dispatch(changeCity('Amsterdam'))}>
                <span>
                  Amsterdam
                </span>
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
