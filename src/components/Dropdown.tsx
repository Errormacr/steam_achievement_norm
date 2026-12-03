import React, { useState } from 'react';
import { useClickOutside } from '../hooks/useClickOutside';
import { useTranslation } from 'react-i18next';
import { ResetButton } from './ResetButton';

interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  options: DropdownOption[];
  selectedValue: string | null;
  onSelect: (value: string) => void;
  buttonText: string;
  onReset?: () => void;
}

interface DropdownListProps {
  options: DropdownOption[];
  selectedValue: string | null;
  handleSelect: (value: string) => void;
}

const DropdownList: React.FC<DropdownListProps> = ({ options, selectedValue, handleSelect }) => {
  const { t } = useTranslation();
  return (
    <ul className="dropdown-list">
      {options.map((option) => (
        <li key={option.value}>
          <button
            type="button"
            className={selectedValue === option.value ? 'active' : ''}
            onClick={() => handleSelect(option.value)}
          >
            {t(option.label)}
          </button>
        </li>
      ))}
    </ul>
  );
};

export const Dropdown: React.FC<DropdownProps> = ({ options, selectedValue, onSelect, buttonText, onReset }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useClickOutside(() => setIsOpen(false));
  const selectedOption = options.find(option => option.value === selectedValue);

  const handleSelect = (value: string) => {
    onSelect(value);
    setIsOpen(false);
  };

  return (
    <div ref={dropdownRef} className="dropdown-container">
      {onReset && selectedValue && <ResetButton onReset={onReset} />}
      <button
        type="button"
        className="dropdown-button"
        aria-expanded={isOpen}
        title={t(selectedOption?.label ?? buttonText)}
        onClick={() => setIsOpen(!isOpen)}
      >
        <span>{t(selectedOption?.label ?? buttonText)}</span>
      </button>
      {isOpen && (
        <DropdownList
          options={options}
          selectedValue={selectedValue}
          handleSelect={handleSelect}
        />
      )}
    </div>
  );
};
