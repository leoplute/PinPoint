// Notification.jsx
import React from 'react';

const STYLES_BY_TYPE = {
  success: 'bg-green-600 text-white',
  error: 'bg-red-600 text-white',
  info: 'bg-slate-900 text-white border border-slate-700',
};

const POSITIONS = {
  center: 'absolute top-6 left-1/2 -translate-x-1/2',
  topRight: 'fixed top-6 right-6',
};

const Notification = ({
  message,
  type = 'error',
  title,
  position = 'center',
  visible = true,
  fadeDurationMs = 700,
  onClose,
  onMouseEnter,
  onMouseLeave,
}) => {
  if (!message) return null;

  return (
    <div
      className={`${POSITIONS[position] ?? POSITIONS.center} z-40 max-w-sm transition-opacity ease-out ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ transitionDuration: `${fadeDurationMs}ms` }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className={`rounded-xl px-4 py-3 shadow-lg text-sm md:text-base ${STYLES_BY_TYPE[type] ?? STYLES_BY_TYPE.error}`}>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            {title ? <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-white/70">{title}</p> : null}
            <p className="font-medium leading-relaxed">{message}</p>
          </div>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 p-0 font-semibold leading-none transition hover:text-white/80 focus:outline-none"
              style={{
                appearance: "none",
                background: "transparent",
                border: "none",
                borderRadius: 0,
                boxShadow: "none",
                color: "#ffffff",
                fontSize: "16.5px",
                padding: 0,
              }}
              aria-label="Close notification"
            >
              x
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default Notification;
