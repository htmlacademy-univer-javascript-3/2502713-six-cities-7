import './spinner.css';

function Spinner() {
  return (
    <div className='spinner' role='status'>
      <span className='spinner__ring' aria-hidden='true' />
      <span>Loading offers…</span>
    </div>
  );
}

export default Spinner;
