import { useState, type FormEvent } from 'react';

interface Props {
  onSubmit: (email: string, amount: number) => void;
  disabled: boolean;
}

export function SubmissionForm({ onSubmit, disabled }: Props) {
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!email || isNaN(parsedAmount) || parsedAmount <= 0) return;
    onSubmit(email, parsedAmount);
    setEmail('');
    setAmount('');
  };

  return (
    <form onSubmit={handleSubmit} className="submission-form">
      <div className="form-field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          required
          disabled={disabled}
        />
      </div>
      <div className="form-field">
        <label htmlFor="amount">Amount</label>
        <input
          id="amount"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          min="0.01"
          step="0.01"
          required
          disabled={disabled}
        />
      </div>
      <button type="submit" disabled={disabled}>
        {disabled ? 'Submitting...' : 'Submit'}
      </button>
    </form>
  );
}
