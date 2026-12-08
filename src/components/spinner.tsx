import './spinner.css';

function Spinner({ label = 'Loading offers…' }: { label?: string }) {
  return (
    <div className='spinner' role='status'>
      <span className='spinner__ring' aria-hidden='true' />
      <span>{label}</span>
    </div>
  );
}

export default Spinner;
