import './spinner.css';

type SpinnerProps = { label?: string };

function Spinner({ label = 'Loading offers…' }: SpinnerProps) {
  return (
    <div className='spinner' role='status'>
      <span className='spinner__ring' aria-hidden='true' />
      <span>{label}</span>
    </div>
  );
}

export default Spinner;
