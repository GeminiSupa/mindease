"use client";

import { useState } from "react";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { value: string };

/** A password field with a Show/Hide button, so people can check what they typed on a phone. */
export function PasswordInput(props: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="password-field">
      <input
        {...props}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        type={visible ? "text" : "password"}
      />
      <button
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="password-toggle"
        onClick={() => setVisible((current) => !current)}
        type="button"
      >
        {visible ? "Hide" : "Show"}
      </button>
    </span>
  );
}
