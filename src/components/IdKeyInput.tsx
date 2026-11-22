import React from 'react';
import '../styles/scss/IdKeyInput.scss';

type InputProps = {
    onChange: (event: unknown) => void;
    placeholder: string;
    value?: string;
};

const IdKeyInput: React.FC<InputProps> = ({ onChange, placeholder, value }) => {
  return (
    <input
      placeholder={placeholder}
      aria-label={placeholder}
      className="idKeyInput"
      value={value}
      onChange={onChange}
    />
  );
};

export default IdKeyInput;
