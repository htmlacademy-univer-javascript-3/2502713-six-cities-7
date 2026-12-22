import { memo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { SortType } from '../sorting';
import './sorting-options.css';

const ESCAPE_KEY = 'Escape';

type SortingOptionsProps = {
  value: SortType;
  onChange: (sortType: SortType) => void;
};

function SortingOptions({ value, onChange }: SortingOptionsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  function closeOptions() {
    setIsOpen(false);
    toggleRef.current?.focus();
  }

  function handleSortingBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsOpen(false);
    }
  }

  function handleSortingKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (isOpen && event.key === ESCAPE_KEY) {
      closeOptions();
    }
  }

  function handleToggleClick() {
    setIsOpen((wasOpen) => !wasOpen);
  }

  function handleOptionClick(option: SortType) {
    onChange(option);
    closeOptions();
  }

  return (
    <div
      className='places__sorting'
      onBlur={handleSortingBlur}
      onKeyDown={handleSortingKeyDown}
    >
      <span className='places__sorting-caption'>Sort by</span>{' '}
      <button
        className='button places__sorting-type'
        type='button'
        ref={toggleRef}
        aria-label={`Sort by ${value}`}
        aria-expanded={isOpen}
        onClick={handleToggleClick}
      >
        {value}
        <svg className='places__sorting-arrow' width='7' height='4' aria-hidden='true'><use xlinkHref='#icon-arrow-select' /></svg>
      </button>
      {isOpen && (
        <ul className='places__options places__options--custom places__options--opened'>
          {Object.values(SortType).map((option) => (
            <li key={option}>
              <button
                className={`button places__option${option === value ? ' places__option--active' : ''}`}
                type='button'
                aria-pressed={option === value}
                onClick={() => handleOptionClick(option)}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const MemoizedSortingOptions = memo(SortingOptions);
export default MemoizedSortingOptions;
